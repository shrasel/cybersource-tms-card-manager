// Mount your existing JWT/session authentication before this middleware.  It must
// populate req.user.studentId from a server-verified identity claim.
function requireStudent(req, res, next) {
  if (!req.user || !req.user.studentId) {
    return res.status(401).json({ error: 'Authenticated student identity is required.' });
  }
  return next();
}

module.exports = { requireStudent };
