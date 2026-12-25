const { visitorIp } = require('../utils/visitorIp');

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Access denied: insufficient permissions' });
  }
  next();
};

const auditLog = async (req, action, targetId = null, targetType = null, details = null, actor = req.user) => {
  req.activityLogged = true; // the generic activity logger skips this request
  try {
    const { query } = require('../config/database');
    await query(
      `INSERT INTO audit_logs (actor_id, actor_role, action, target_id, target_type, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        actor?.userId || null,
        actor?.role || null,
        action,
        targetId,
        targetType,
        JSON.stringify({ device: String(req.headers['user-agent'] || '').slice(0, 255), ...details }),
        visitorIp(req),
      ]
    );
  } catch (err) {
    console.error('audit log error:', err.message);
  }
};

module.exports = { requireRole, auditLog };
