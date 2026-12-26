require('dotenv').config();
const { pool } = require('../config/database');

const setup = async (closePool = false) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        phone VARCHAR(20) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(100) NOT NULL,
        email VARCHAR(255) UNIQUE,
        role VARCHAR(20) DEFAULT 'user' NOT NULL,
        is_phone_verified BOOLEAN DEFAULT FALSE,
        is_active BOOLEAN DEFAULT TRUE,
        failed_login_attempts INTEGER DEFAULT 0,
        locked_until TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user' NOT NULL;`);
    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS last_backup_at TIMESTAMP WITH TIME ZONE;`);
    // Two-step login (services/twoStepService.js): the secrets are encrypted, the recovery codes are hashes
    await client.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS two_step_enabled BOOLEAN DEFAULT FALSE NOT NULL,
        ADD COLUMN IF NOT EXISTS two_step_secret TEXT,
        ADD COLUMN IF NOT EXISTS two_step_pending TEXT,
        ADD COLUMN IF NOT EXISTS two_step_last_step BIGINT,
        ADD COLUMN IF NOT EXISTS two_step_recovery TEXT[] DEFAULT '{}' NOT NULL;
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS otps (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        phone VARCHAR(20) NOT NULL,
        otp_hash VARCHAR(255) NOT NULL,
        purpose VARCHAR(50) NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        is_used BOOLEAN DEFAULT FALSE,
        attempts INTEGER DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        token_hash VARCHAR(255) NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
        actor_role VARCHAR(20),
        action VARCHAR(100) NOT NULL,
        target_id UUID,
        target_type VARCHAR(50),
        details JSONB,
        ip_address VARCHAR(50),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    await client.query(`CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_otps_phone ON otps(phone);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_otps_expires ON otps(expires_at);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id);`);

    // ── MDM & Active User Sessions (one device at a time) ────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        device_id VARCHAR(255) NOT NULL,
        device_info VARCHAR(255),
        location VARCHAR(255),
        ip_address VARCHAR(50),
        refresh_token_hash VARCHAR(255),
        is_active BOOLEAN DEFAULT TRUE,
        is_revoked BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        revoked_at TIMESTAMP WITH TIME ZONE
      );
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id, is_active, is_revoked);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_user_sessions_device ON user_sessions(device_id);`);
    // One active session per user: end older ones first, then let the database enforce it
    await client.query(`
      UPDATE user_sessions SET is_active = FALSE, is_revoked = TRUE, revoked_at = NOW()
      WHERE is_active AND NOT is_revoked AND id NOT IN (
        SELECT DISTINCT ON (user_id) id FROM user_sessions
        WHERE is_active AND NOT is_revoked
        ORDER BY user_id, last_active DESC
      );
    `);
    await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_session ON user_sessions(user_id) WHERE is_active AND NOT is_revoked;`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS notes (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        content TEXT DEFAULT '',
        tags TEXT[] DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS interview_questions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        question TEXT NOT NULL,
        answer TEXT DEFAULT '',
        category VARCHAR(100) DEFAULT 'General',
        difficulty VARCHAR(20) DEFAULT 'medium',
        is_mastered BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    await client.query(`CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_iq_user ON interview_questions(user_id);`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS portfolio_config (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE,
        config JSONB NOT NULL DEFAULT '{}',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS resume_data (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE,
        data JSONB NOT NULL DEFAULT '{}',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // ── Learning Tracker ─────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS learning_resources (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(50) DEFAULT 'course',
        url TEXT DEFAULT '',
        total_units INTEGER DEFAULT 0,
        completed_units INTEGER DEFAULT 0,
        status VARCHAR(20) DEFAULT 'active',
        notes TEXT DEFAULT '',
        tags TEXT[] DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_learning_user ON learning_resources(user_id);`);

    // ── Todo Board ────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS todos (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        description TEXT DEFAULT '',
        priority VARCHAR(10) DEFAULT 'medium',
        status VARCHAR(20) DEFAULT 'todo',
        due_date DATE,
        tags TEXT[] DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_todos_user ON todos(user_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_todos_status ON todos(status);`);

    // ── Bookmark Manager ─────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS bookmarks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        url TEXT NOT NULL,
        title VARCHAR(500) DEFAULT '',
        description TEXT DEFAULT '',
        favicon TEXT DEFAULT '',
        tags TEXT[] DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON bookmarks(user_id);`);

    // ── Project / Freelance Tracker ──────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        client VARCHAR(255) DEFAULT '',
        description TEXT DEFAULT '',
        status VARCHAR(30) DEFAULT 'active',
        start_date DATE,
        end_date DATE,
        rate NUMERIC(10,2) DEFAULT 0,
        rate_type VARCHAR(20) DEFAULT 'fixed',
        payment_status VARCHAR(30) DEFAULT 'pending',
        total_amount NUMERIC(10,2) DEFAULT 0,
        tech_stack TEXT[] DEFAULT '{}',
        invoice_data JSONB DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id);`);

    // ── Notifications System ─────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'Info',
        for_role VARCHAR(50),
        performed_by VARCHAR(100),
        source_type VARCHAR(100),
        metadata_json JSONB DEFAULT '{}',
        is_read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_notifications_user_isread ON notifications(user_id, is_read);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC);`);

    // Device Push Tokens for FCM
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_push_tokens (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        push_token TEXT NOT NULL UNIQUE,
        device_type VARCHAR(20) DEFAULT 'WEB',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_user_push_tokens_user ON user_push_tokens(user_id);`);

    // User Notification Preferences
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_notification_settings (
        user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        training_assigned BOOLEAN DEFAULT TRUE,
        training_completed BOOLEAN DEFAULT TRUE,
        deadline_reminders BOOLEAN DEFAULT TRUE,
        weekly_summary BOOLEAN DEFAULT FALSE,
        compliance_alerts BOOLEAN DEFAULT TRUE,
        system_updates BOOLEAN DEFAULT FALSE,
        security_alerts BOOLEAN DEFAULT TRUE,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    await client.query(`ALTER TABLE user_notification_settings ADD COLUMN IF NOT EXISTS message_alerts BOOLEAN DEFAULT TRUE;`);

    // Messages from the public contact form
    await client.query(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(100) NOT NULL,
        email VARCHAR(254) NOT NULL,
        message TEXT NOT NULL,
        ip_address VARCHAR(50),
        is_read BOOLEAN DEFAULT FALSE,
        email_status VARCHAR(10) DEFAULT 'pending',
        email_error VARCHAR(300),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON contact_messages(created_at DESC);`);

    // Daily Prep: ticked tasks per plan day, ratings per question, and what was done on each date
    await client.query(`
      CREATE TABLE IF NOT EXISTS prep_days (
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        plan_day INTEGER NOT NULL,
        tasks TEXT[] NOT NULL DEFAULT '{}',
        started_on DATE,
        completed_on DATE,
        PRIMARY KEY (user_id, plan_day)
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS prep_reviews (
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        question_key VARCHAR(80) NOT NULL,
        rating VARCHAR(10) NOT NULL,
        interval_days INTEGER NOT NULL,
        base_days INTEGER NOT NULL DEFAULT 0,
        times INTEGER NOT NULL DEFAULT 1,
        due_on DATE NOT NULL,
        last_on DATE NOT NULL,
        PRIMARY KEY (user_id, question_key)
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS prep_activity (
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        day DATE NOT NULL,
        items TEXT[] NOT NULL DEFAULT '{}',
        PRIMARY KEY (user_id, day)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS prep_mocks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        taken_on DATE NOT NULL,
        focus VARCHAR(60) NOT NULL DEFAULT '',
        total INTEGER NOT NULL,
        score INTEGER NOT NULL,
        minutes INTEGER NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_prep_mocks_user ON prep_mocks(user_id);
    `);

    // ── Job search ───────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS resume_versions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_resume_versions_user ON resume_versions(user_id);
      CREATE TABLE IF NOT EXISTS job_applications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        company VARCHAR(150) NOT NULL,
        role VARCHAR(150) NOT NULL,
        location VARCHAR(150) NOT NULL DEFAULT '',
        salary VARCHAR(100) NOT NULL DEFAULT '',
        link TEXT NOT NULL DEFAULT '',
        stage VARCHAR(20) NOT NULL DEFAULT 'applied',
        applied_on DATE,
        follow_up_on DATE,
        interview_at TIMESTAMP WITH TIME ZONE,
        resume_version_id UUID REFERENCES resume_versions(id) ON DELETE SET NULL,
        resume_name VARCHAR(100) NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_jobs_user ON job_applications(user_id);
      CREATE TABLE IF NOT EXISTS snippets (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(200) NOT NULL,
        language VARCHAR(20) NOT NULL DEFAULT 'text',
        code TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        tags TEXT[] NOT NULL DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_snippets_user ON snippets(user_id);
    `);

    // Daily reminder
    await client.query(`
      ALTER TABLE user_notification_settings ADD COLUMN IF NOT EXISTS daily_reminder BOOLEAN DEFAULT TRUE;
      ALTER TABLE user_notification_settings ADD COLUMN IF NOT EXISTS reminder_email BOOLEAN DEFAULT FALSE;
      ALTER TABLE user_notification_settings ADD COLUMN IF NOT EXISTS reminder_hour SMALLINT DEFAULT 8;
      ALTER TABLE user_notification_settings ADD COLUMN IF NOT EXISTS time_zone VARCHAR(60);
      ALTER TABLE user_notification_settings ADD COLUMN IF NOT EXISTS reminder_sent_on DATE;
    `);

    // Visits of the public portfolio: daily totals, and marks that tell a new visitor from a returning one on the same day
    await client.query(`
      CREATE TABLE IF NOT EXISTS site_visits (
        day DATE NOT NULL,
        kind VARCHAR(10) NOT NULL,
        source VARCHAR(80) NOT NULL,
        device VARCHAR(10) NOT NULL,
        total INTEGER NOT NULL DEFAULT 0,
        people INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (day, kind, source, device)
      );
      CREATE TABLE IF NOT EXISTS site_visit_marks (
        day DATE NOT NULL,
        kind VARCHAR(10) NOT NULL,
        mark CHAR(64) NOT NULL,
        PRIMARY KEY (day, kind, mark)
      );
    `);

    // Find Jobs: openings read from public career pages, and what the owner hid or wrote for applications
    await client.query(`
      CREATE TABLE IF NOT EXISTS job_feed (
        id VARCHAR(200) PRIMARY KEY,
        source VARCHAR(20) NOT NULL,
        company VARCHAR(150) NOT NULL,
        title VARCHAR(250) NOT NULL,
        location VARCHAR(250) NOT NULL DEFAULT '',
        url TEXT NOT NULL,
        posted TIMESTAMP WITH TIME ZONE,
        description TEXT NOT NULL DEFAULT ''
      );
      CREATE TABLE IF NOT EXISTS job_feed_state (
        id SMALLINT PRIMARY KEY,
        fetched_at TIMESTAMP WITH TIME ZONE NOT NULL,
        failed TEXT[] NOT NULL DEFAULT '{}'
      );
      CREATE TABLE IF NOT EXISTS job_hidden (
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        job_id VARCHAR(200) NOT NULL,
        hidden_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        PRIMARY KEY (user_id, job_id)
      );
      CREATE TABLE IF NOT EXISTS job_answers (
        user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        data JSONB NOT NULL DEFAULT '{}'
      );
    `);

    await client.query('COMMIT');
    console.log('✅ Database tables created/updated successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Database migration error:', err.message);
    throw err;
  } finally {
    client.release();
    if (closePool) {
      await pool.end();
    }
  }
};

if (require.main === module) {
  setup(true).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { setup };
