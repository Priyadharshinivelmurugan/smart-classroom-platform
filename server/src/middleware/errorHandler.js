export const notFoundHandler = (req, res, _next) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

export const errorHandler = (err, _req, res, _next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `An account or record with this ${field} already exists.`;
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors)[0]?.message || 'Validation failed.';
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid resource identifier.';
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    status = 400;
    message = 'Uploaded file exceeds the maximum allowed size.';
  }

  if (status >= 500) {
    console.error('[Server Error]', err);
  }

  res.status(status).json({ message });
};

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
