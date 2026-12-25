const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config();

const { server } = require('./app');
const { setup } = require('./database/setupDb');
const { seed } = require('./database/seedSuperAdmin');
const { pool } = require('./config/database');
const { startReminders } = require('./services/reminderService');

const PORT = parseInt(process.env.PORT || '5000', 10);
const NODE_ENV = process.env.NODE_ENV || 'development';

async function pruneStaleDatabaseRecords() {
  try {
    const resSessions = await pool.query(
      `DELETE FROM user_sessions WHERE is_revoked = TRUE AND revoked_at < NOW() - INTERVAL '30 days'`
    );
    const resOtps = await pool.query(
      `DELETE FROM otps WHERE expires_at < NOW() - INTERVAL '1 day'`
    );
    const resTokens = await pool.query(
      `DELETE FROM refresh_tokens WHERE expires_at < NOW()`
    );
    await pool.query(`DELETE FROM audit_logs WHERE created_at < NOW() - INTERVAL '90 days'`);
    if (resSessions.rowCount > 0 || resOtps.rowCount > 0 || resTokens.rowCount > 0) {
      console.log(`🧹 DB Cleanup: purged ${resSessions.rowCount} stale sessions, ${resOtps.rowCount} expired OTPs, ${resTokens.rowCount} expired tokens.`);
    }
  } catch (err) {
    console.warn('⚠️ Stale record cleanup notice:', err.message);
  }
}

process.on('unhandledRejection', (reason) => {
  console.error('⚠️ Unhandled promise rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('💥 Uncaught exception:', err);
});

async function bootstrap() {
  console.log('───────────────────────────────────────────────────');
  console.log(`🚀 Starting ShivaKumar_B Workspace Backend in [${NODE_ENV}] mode`);
  console.log('───────────────────────────────────────────────────');

  // 1. Automated Database Setup (Tables & Indexes)
  try {
    console.log('📦 Running automated database schema migrations...');
    await setup(false);
  } catch (err) {
    console.error('❌ Failed to run database setup:', err.message);
    console.error('   Please verify database connection credentials.');
    process.exit(1);
  }

  // 2. Automated Seed Super Admin
  try {
    console.log('🌱 Checking / Seeding default admin user...');
    await seed(false);
  } catch (err) {
    console.warn('⚠️ Seeding skipped or encountered non-critical notice:', err.message);
  }

  // 3. Automated Database Maintenance (Stale records purge)
  await pruneStaleDatabaseRecords();
  setInterval(pruneStaleDatabaseRecords, 24 * 60 * 60 * 1000); // Daily maintenance

  // 4. Start Server & Real-time WebSockets
  server.listen(PORT, '0.0.0.0', () => {
    console.log('───────────────────────────────────────────────────');
    console.log(`✅ Server + Socket.IO Live on port: ${PORT}`);
    console.log(`🌐 Health check endpoint: http://localhost:${PORT}/health`);
    console.log(`🔐 MDM Session Enforcement: Active (one device at a time)`);
    console.log(`🔔 Notifications Engine: Active (Socket.IO)`);
    console.log('───────────────────────────────────────────────────');
  });

  // 5. Daily reminder
  startReminders();

  // Graceful shutdown
  const shutdown = (signal) => {
    console.log(`\n🛑 Received ${signal}. Shutting down gracefully...`);
    server.close(() => {
      console.log('🔒 HTTP & Socket.IO server closed.');
      pool.end(() => {
        console.log('💾 Database pool closed.');
        process.exit(0);
      });
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('💥 Fatal error during bootstrap:', err);
  process.exit(1);
});

