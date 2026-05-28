// ─── Beat路由 ───
const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const Beat = require('../models/Beat');
const AIEngine = require('../models/AIEngine');
const User = require('../models/User');
const Order = require('../models/Order');
const config = require('../config');
const { auth, optionalAuth } = require('../middleware/auth');

// ─── AI生成Beat ───
router.post('/generate', optionalAuth, async (req, res) => {
  try {
    const { genre = 'trap', mood = 'neutral', bpm = 140 } = req.body;
    
    // AI生成
    const result = await AIEngine.generate({ genre, mood, bpm, duration: 30 });
    
    // 存入数据库
    const beat = Beat.create({
      title: result.title,
      genre,
      mood,
      bpm,
      duration: 30,
      previewUrl: result.previewUrl,
      fullUrl: result.fullUrl,
      createdBy: req.user ? req.user.id : 'anonymous',
    });
    
    res.json({
      success: true,
      beat: {
        ...beat,
        previewUrl: result.previewUrl,
        fullUrl: result.fullUrl,
      }
    });
  } catch (err) {
    console.error('[Generate Error]', err);
    res.status(500).json({ error: '生成失败，请重试' });
  }
});

// ─── 获取音频文件 ───
router.get('/audio/:filename', (req, res) => {
  const filePath = path.join(__dirname, '..', 'data', 'beats', req.params.filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: '文件不存在' });
  }
  res.sendFile(filePath);
});

// ─── 下载Beat（需付费或会员） ───
router.get('/:id/download', auth, async (req, res) => {
  try {
    const beat = Beat.getById(req.params.id);
    if (!beat) return res.status(404).json({ error: 'Beat不存在' });
    
    // 获取用户信息
    const user = User.getById(req.user.id);
    
    // 检查是否已购买
    const orders = Order.getUserOrders(req.user.id);
    const alreadyPaid = orders.some(o => o.itemId === beat.id && o.status === 'paid');
    
    // 检查会员
    const isMember = User.checkMembership(req.user.id);
    
    if (!alreadyPaid && !isMember) {
      return res.status(402).json({
        error: '需要付费',
        requiresPayment: true,
        price: beat.price,
        beatId: beat.id,
      });
    }
    
    // 允许下载
    Beat.addDownload(beat.id);
    User.addDownload(req.user.id, beat.id);
    
    // 找到实际文件
    const beatsDir = path.join(__dirname, '..', 'data', 'beats');
    const fullPath = path.join(beatsDir, path.basename(beat.fullUrl));
    
    if (fs.existsSync(fullPath)) {
      return res.download(fullPath, `${beat.title}.wav`);
    }
    
    // 如果文件不存在，重新生成
    const result = await AIEngine.generate({ 
      genre: beat.genre, mood: beat.mood, bpm: beat.bpm, duration: 30 
    });
    return res.download(result.filePath, `${beat.title}.wav`);
  } catch (err) {
    console.error('[Download Error]', err);
    res.status(500).json({ error: '下载失败' });
  }
});

// ─── 获取Beats列表 ───
router.get('/', (req, res) => {
  const { genre, mood, page, limit } = req.query;
  const result = Beat.list({ genre, mood, page: parseInt(page) || 1, limit: parseInt(limit) || 20 });
  res.json(result);
});

// ─── 获取单个Beat ───
router.get('/:id', (req, res) => {
  const beat = Beat.getById(req.params.id);
  if (!beat) return res.status(404).json({ error: 'Beat不存在' });
  res.json({ beat });
});

// ─── 增加播放次数 ───
router.post('/:id/play', (req, res) => {
  Beat.addPlay(req.params.id);
  res.json({ success: true });
});

module.exports = router;
