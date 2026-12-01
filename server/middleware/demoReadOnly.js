const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

module.exports = (req, res, next) => {
  if (req.user?.isDemo && !READ_METHODS.has(req.method)) {
    return res.status(403).json({ message: 'The demo account is read-only' });
  }
  next();
};
