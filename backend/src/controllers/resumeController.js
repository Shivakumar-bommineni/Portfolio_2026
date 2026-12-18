const { pool } = require('../config/database');
const { invalidateKnowledge } = require('../services/knowledgeService');

// Public: the owner's (super_admin) latest saved resume — powers the portfolio's Download Resume button.
const getPublic = async (req, res) => {
  const { rows } = await pool.query(
    `SELECT rd.data, rd.updated_at FROM resume_data rd
       JOIN users u ON u.id = rd.user_id
      WHERE u.role = 'super_admin' AND u.is_active = TRUE
      ORDER BY rd.updated_at DESC LIMIT 1`
  );
  res.set('Cache-Control', 'public, max-age=60');
  res.json({ success: true, data: rows[0]?.data || null, updatedAt: rows[0]?.updated_at || null });
};

const get = async (req, res) => {
  const { rows } = await pool.query(
    `SELECT data, updated_at FROM resume_data WHERE user_id = $1`,
    [req.user.userId]
  );
  res.json({ success: true, data: rows[0]?.data || null, updatedAt: rows[0]?.updated_at || null });
};

const save = async (req, res) => {
  const { data } = req.body;
  if (!data || typeof data !== 'object') {
    return res.status(400).json({ success: false, message: 'Data must be an object' });
  }

  const { rows } = await pool.query(
    `INSERT INTO resume_data (user_id, data)
     VALUES ($1, $2)
     ON CONFLICT (user_id)
     DO UPDATE SET data = $2, updated_at = NOW()
     RETURNING updated_at`,
    [req.user.userId, JSON.stringify(data)]
  );
  invalidateKnowledge(); // chatbot picks up the change on its next question
  res.json({ success: true, updatedAt: rows[0].updated_at });
};

module.exports = require('../utils/asyncHandler').wrapAll({ get, getPublic, save });
