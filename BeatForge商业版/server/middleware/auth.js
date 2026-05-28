// ─── JWT认证中间件 ───
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: '未登录，请先登录' });
  }
  
  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    const user = User.getById(decoded.userId);
    if (!user) return res.status(401).json({ error: '用户不存在' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token已过期，请重新登录' });
  }
}

// 可选认证（不强制登录）
function optionalAuth(req, res, next) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.split(' ')[1];
    try {
      const decoded = jwt.verify(token, config.jwtSecret);
      req.user = User.getById(decoded.userId);
    } catch {}
  }
  next();
}

module.exports = { auth, optionalAuth };
