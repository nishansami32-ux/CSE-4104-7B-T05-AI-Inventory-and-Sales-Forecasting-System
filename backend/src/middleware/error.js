export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, _next) {
  if (err?.name === 'ZodError') {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  if (err?.code === '23505') {
    return res.status(409).json({ error: 'That record already exists (duplicate value)' });
  }
  if (err?.code === '23503') {
    return res.status(400).json({ error: 'Linked record not found or still in use' });
  }
  if (err?.code === '22P02') {
    return res.status(400).json({ error: 'Invalid identifier format' });
  }

  const status = err.status || 500;
  if (status >= 500) console.error('[api]', err);
  res.status(status).json({
    error: err.message || 'Something went wrong',
    ...(err.details ? { details: err.details } : {}),
  });
}
