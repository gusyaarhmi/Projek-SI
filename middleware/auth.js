// middleware/auth.js
function ensureAuthenticated(req, res, next) {
  if (req.session.user) return next();
  res.redirect('/login');
}

function isAdmin(req, res, next) {
  if (req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  res.status(403).send('Forbidden: Hanya admin yang boleh mengakses.');
}

module.exports = { ensureAuthenticated, isAdmin };
