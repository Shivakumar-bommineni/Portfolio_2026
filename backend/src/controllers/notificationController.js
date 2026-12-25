const { pool } = require('../config/database');
const { isMailConfigured } = require('../services/mailService');
const { isZone } = require('../utils/localTime');
const { createAndSendNotification } = require('../services/notificationService');
const { searchOf, sinceOf } = require('../utils/listQuery');

// GET /api/notifications
async function getNotifications(req, res) {
  try {
    const userId = req.user.id || req.user.userId;
    const { isRead, forRole, performedBy, type } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.pageSize) || 20, 1), 100);
    const offset = (page - 1) * pageSize;

    let conditions = ['user_id = $1'];
    let values = [userId];

    if (isRead !== undefined && isRead !== null && isRead !== '') {
      values.push(isRead === 'true' || isRead === true);
      conditions.push(`is_read = $${values.length}`);
    }
    if (forRole) {
      values.push(forRole);
      conditions.push(`for_role = $${values.length}`);
    }
    if (performedBy) {
      values.push(performedBy);
      conditions.push(`performed_by = $${values.length}`);
    }
    if (type) {
      values.push(type);
      conditions.push(`type = $${values.length}`);
    }

    const search = searchOf(req.query);
    if (search) {
      values.push(search);
      conditions.push(`(title ILIKE $${values.length} OR message ILIKE $${values.length})`);
    }
    const since = sinceOf(req.query);
    if (since !== null) {
      values.push(since);
      conditions.push(`created_at >= NOW() - $${values.length}::int * INTERVAL '1 day'`);
    }

    const whereClause = conditions.join(' AND ');
    const dataQuery = `
      SELECT * FROM notifications 
      WHERE ${whereClause}
      ORDER BY created_at DESC 
      LIMIT $${values.length + 1} OFFSET $${values.length + 2}
    `;
    const countQuery = `SELECT COUNT(*)::int AS total FROM notifications WHERE ${whereClause}`;

    const [dataResult, countResult] = await Promise.all([
      pool.query(dataQuery, [...values, Number(pageSize), offset]),
      pool.query(countQuery, values),
    ]);

    res.json({
      success: true,
      data: dataResult.rows,
      total: countResult.rows[0].total,
      page: Number(page),
      pageSize: Number(pageSize),
      canFilter: true,
    });
  } catch (error) {
    console.error('getNotifications error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve notifications' });
  }
}

// GET /api/notifications/unread-count
async function getUnreadCount(req, res) {
  try {
    const userId = req.user.id || req.user.userId;
    const { forRole } = req.query;

    let query = 'SELECT COUNT(*)::int AS unread FROM notifications WHERE user_id = $1 AND is_read = false';
    const params = [userId];

    if (forRole) {
      query += ' AND for_role = $2';
      params.push(forRole);
    }

    const { rows } = await pool.query(query, params);
    res.json({ success: true, unreadCount: rows[0].unread });
  } catch (error) {
    console.error('getUnreadCount error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch unread count' });
  }
}

// PUT /api/notifications/:id/read
async function markRead(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id || req.user.userId;

    await pool.query(
      'UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    res.status(200).json({ success: true, message: 'Marked as read' });
  } catch (error) {
    console.error('markRead error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark notification as read' });
  }
}

// PUT /api/notifications/read-all
async function markAllRead(req, res) {
  try {
    const userId = req.user.id || req.user.userId;
    await pool.query(
      'UPDATE notifications SET is_read = true WHERE user_id = $1 AND is_read = false',
      [userId]
    );
    res.status(200).json({ success: true, message: 'All marked as read' });
  } catch (error) {
    console.error('markAllRead error:', error);
    res.status(500).json({ success: false, message: 'Failed to mark all as read' });
  }
}

// DELETE /api/notifications/:id
async function dismiss(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id || req.user.userId;

    await pool.query('DELETE FROM notifications WHERE id = $1 AND user_id = $2', [id, userId]);
    res.status(200).json({ success: true, message: 'Notification dismissed' });
  } catch (error) {
    console.error('dismiss error:', error);
    res.status(500).json({ success: false, message: 'Failed to dismiss notification' });
  }
}

const SETTINGS = 'message_alerts, security_alerts, daily_reminder, reminder_email, reminder_hour';
const shownSettings = (row = {}) => ({
  message_alerts: row.message_alerts !== false,
  security_alerts: row.security_alerts !== false,
  daily_reminder: row.daily_reminder !== false,
  reminder_email: row.reminder_email === true,
  reminder_hour: row.reminder_hour ?? 8,
  email_ready: isMailConfigured(),
});

// GET /api/notifications/settings
async function getSettings(req, res) {
  try {
    const { rows } = await pool.query(`SELECT ${SETTINGS} FROM user_notification_settings WHERE user_id = $1`, [req.user.userId]);
    res.json({ success: true, data: shownSettings(rows[0]) });
  } catch (error) {
    console.error('getSettings error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch settings' });
  }
}

// PUT /api/notifications/settings: what is not sent stays as it is
async function updateSettings(req, res) {
  try {
    const { message_alerts, security_alerts, daily_reminder, reminder_email, reminder_hour, time_zone } = req.body || {};
    if ([message_alerts, security_alerts, daily_reminder, reminder_email].some((v) => v !== undefined && typeof v !== 'boolean')) {
      return res.status(400).json({ success: false, message: 'Settings must be on or off' });
    }
    if (reminder_hour !== undefined && !(Number.isInteger(reminder_hour) && reminder_hour >= 0 && reminder_hour <= 23)) {
      return res.status(400).json({ success: false, message: 'Choose an hour from 0 to 23' });
    }
    await pool.query('INSERT INTO user_notification_settings (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [req.user.userId]);
    const { rows } = await pool.query(
      `UPDATE user_notification_settings SET message_alerts = COALESCE($2, message_alerts), security_alerts = COALESCE($3, security_alerts),
         daily_reminder = COALESCE($4, daily_reminder), reminder_email = COALESCE($5, reminder_email), reminder_hour = COALESCE($6, reminder_hour),
         time_zone = COALESCE($7, time_zone), updated_at = NOW()
       WHERE user_id = $1 RETURNING ${SETTINGS}`,
      [req.user.userId, message_alerts, security_alerts, daily_reminder, reminder_email, reminder_hour, isZone(time_zone) ? time_zone : null]
    );
    res.json({ success: true, data: shownSettings(rows[0]) });
  } catch (error) {
    console.error('updateSettings error:', error);
    res.status(500).json({ success: false, message: 'Failed to update settings' });
  }
}

// POST /api/notifications/test (helper endpoint to trigger a notification for testing)
async function sendTestNotification(req, res) {
  try {
    const userId = req.user.id || req.user.userId;
    const {
      title = 'Security Alert: New Device Login',
      message = 'A new session was authenticated from an unrecognized device.',
      type = 'Security',
      metadata = { deviceId: 'win-edge-01', location: 'Hyderabad, IN' },
    } = req.body || {};

    const notification = await createAndSendNotification({
      userId,
      title,
      message,
      type,
      forRole: req.user.role || 'user',
      performedBy: 'system',
      sourceType: 'auth.security',
      metadata,
      always: true,
    });

    res.status(201).json({ success: true, data: notification });
  } catch (error) {
    console.error('sendTestNotification error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  getNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
  dismiss,
  getSettings,
  updateSettings,
  sendTestNotification,
};

