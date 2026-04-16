const jwt = require('jsonwebtoken');

function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    next();
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'orbis-secret');
    req.user = decoded;
  } catch (error) {
    req.user = null;
  }

  next();
}

module.exports = optionalAuth;
