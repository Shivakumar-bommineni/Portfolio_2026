// Records every successful change (create / update / delete) made by a signed-in user.
// Only the action and the record id are stored: never request bodies, passwords or tokens.
const { auditLog } = require('./requireRole');

const VERB = { POST: 'CREATE', PUT: 'UPDATE', DELETE: 'DELETE' };
const NAME = {
  notes: 'NOTE', interview: 'INTERVIEW_QUESTION', resume: 'RESUME', portfolio: 'PORTFOLIO',
  learning: 'LEARNING_ITEM', todos: 'TODO', bookmarks: 'BOOKMARK', projects: 'PROJECT', messages: 'MESSAGE',
  jobs: 'JOB_APPLICATION', 'resume-versions': 'RESUME_VERSION', snippets: 'CODE_SNIPPET',
};
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

const activityLog = (req, res, next) => {
  if (!VERB[req.method]) return next();
  res.on('finish', () => {
    // Login/logout and admin actions write their own entries
    if (!req.user || req.activityLogged || res.statusCode >= 400) return;
    const path = req.originalUrl.split('?')[0];
    const key = path.split('/')[2];
    if (!NAME[key]) return;
    const id = path.match(UUID)?.[0] || null;
    auditLog(req, `${VERB[req.method]}_${NAME[key]}`, id, NAME[key].toLowerCase());
  });
  next();
};

module.exports = { activityLog };
