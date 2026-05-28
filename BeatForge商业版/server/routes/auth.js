// ─── 认证路由 ───
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config');

// 注册
router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: '请填写完整信息' });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: '密码至少4位' });
  }
  const result = await User.create({ username, email, password });
  if (result.error) return res.status(400).json({ error: result.error });
  
  const token = jwt.sign({ userId: result.user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
  res.json({ success: true, user: result.user, token });
});

// 登录
router.post('/login', async (req, res) => {
  const { identifier, password } = req.body;
  if (!identifier || !password) {
    return res.status(400).json({ error: '请填写账号和密码' });
  }
  const result = await User.authenticate(identifier, password);
  if (result.error) return res.status(400).json({ error: result.error });
  
  const token = jwt.sign({ userId: result.user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
  res.json({ success: true, user: result.user, token });
});

// 获取当前用户
router.get('/me', require('../middleware/auth').auth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
