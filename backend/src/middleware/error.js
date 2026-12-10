export function errorHandler(err, req, res, next) {
  if (err.name === 'ZodError') return res.status(400).json({ message: err.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ') });
  if (err.code === 11000) return res.status(409).json({ message: 'That email is already registered' });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : 'Something went wrong' });
}
