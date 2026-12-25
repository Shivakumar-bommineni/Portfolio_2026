const { makeBackup, restoreBackup, backupStatus, BadBackup } = require('../services/backupService');
const { invalidateKnowledge } = require('../services/knowledgeService');
const { auditLog } = require('../middleware/requireRole');

const status = async (req, res) => {
  res.json({ success: true, ...(await backupStatus(req.user.userId)) });
};

const download = async (req, res) => {
  const backup = await makeBackup(req.user.userId);
  await auditLog(req, 'BACKUP_DOWNLOADED', null, 'backup');
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, backup });
};

const restore = async (req, res) => {
  try {
    const report = await restoreBackup(req.user.userId, req.body?.backup);
    invalidateKnowledge(); // the chatbot reads the restored portfolio and resume
    await auditLog(req, 'BACKUP_RESTORED', null, 'backup', { report });
    res.json({ success: true, report });
  } catch (err) {
    if (!(err instanceof BadBackup)) throw err;
    res.status(400).json({ success: false, message: err.message });
  }
};

module.exports = require('../utils/asyncHandler').wrapAll({ status, download, restore });
