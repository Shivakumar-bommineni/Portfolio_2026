// Wraps async Express 4 handlers so rejected promises reach the error middleware
// instead of becoming unhandled rejections that crash the process.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const wrapAll = (handlers) =>
  Object.fromEntries(
    Object.entries(handlers).map(([k, v]) => [k, typeof v === 'function' ? asyncHandler(v) : v])
  );

module.exports = { asyncHandler, wrapAll };
