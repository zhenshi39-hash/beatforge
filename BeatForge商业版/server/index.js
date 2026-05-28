// ─── 服务器入口 ───
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const config = require('./config');

const app = express();

// 中间件
app.use(cors());
app.use(express.json());

// 静态文件
app.use(express.static(path.join(__dirname, '..', 'public')));

// 确保数据目录
['data', 'data/beats'].forEach(dir => {
  const p = path.join(__dirname, '..', dir);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

// API路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/beats', require('./routes/beats'));
app.use('/api/payment', require('./routes/payment'));

// 前端路由（SPA支持）
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// 启动
app.listen(config.port, () => {
  console.log(`\n╔══════════════════════════════════╗`);
  console.log(`║   BeatForge 商业版 v1.0          ║`);
  console.log(`║   运行端口: ${config.port}              ║`);
  console.log(`║   本地访问: http://localhost:${config.port}  ║`);
  console.log(`╚══════════════════════════════════╝\n`);
});
