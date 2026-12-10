function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, _req, res, _next) {
  console.error(err);
  if (err.code === '23505') return res.status(409).json({ message: 'A record with this value already exists' });
  if (err.code === '23503') return res.status(400).json({ message: 'Related record does not exist or is still in use' });
  if (err.code === '23502' || err.code === '22P02') return res.status(400).json({ message: 'Invalid or missing input data' });
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
}

module.exports = { notFound, errorHandler };
