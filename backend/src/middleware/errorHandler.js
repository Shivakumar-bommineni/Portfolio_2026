// Problems with the request itself, in words the person at the screen can use
const KNOWN = {
  'entity.too.large': [413, 'This is too long to save. Please shorten it or split it into parts.'],
  'entity.parse.failed': [400, 'The request could not be read.'],
  22001: [400, 'One of the fields is too long. Please shorten it.'], // Postgres: value too long for the column
};

const errorHandler = (err, req, res, next) => {
  console.error(err.stack);
  if (res.headersSent) return next(err);
  const [status, message] = KNOWN[err.type] || KNOWN[err.code] || [
    err.status || 500,
    process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  ];
  return res.status(status).json({ success: false, message });
};

module.exports = { errorHandler };
