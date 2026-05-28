// ─── 支付路由 ───
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Beat = require('../models/Beat');
const Order = require('../models/Order');
const config = require('../config');
const { auth } = require('../middleware/auth');

// ─── 创建购买Beat订单 ───
router.post('/buy-beat', auth, async (req, res) => {
  try {
    const { beatId, paymentMethod = 'wechat' } = req.body;
    const beat = Beat.getById(beatId);
    if (!beat) return res.status(404).json({ error: 'Beat不存在' });
    
    // 创建订单
    const order = Order.create({
      userId: req.user.id,
      type: 'beat_download',
      itemId: beatId,
      amount: config.prices.beatDownload,
      paymentMethod,
    });
    
    // 模拟生成支付二维码（后续对接真实微信支付）
    order.qrCodeUrl = `/api/payment/mock-qrcode?orderId=${order.id}&amount=${order.amount}`;
    
    res.json({ success: true, order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '创建订单失败' });
  }
});

// ─── 创建会员订阅订单 ───
router.post('/subscribe', auth, async (req, res) => {
  try {
    const { type = 'monthly', paymentMethod = 'wechat' } = req.body;
    if (!['monthly', 'yearly'].includes(type)) {
      return res.status(400).json({ error: '无效的会员类型' });
    }
    
    const amount = type === 'monthly' ? config.prices.membershipMonthly : config.prices.membershipYearly;
    
    const order = Order.create({
      userId: req.user.id,
      type: `membership_${type}`,
      itemId: type,
      amount,
      paymentMethod,
    });
    
    order.qrCodeUrl = `/api/payment/mock-qrcode?orderId=${order.id}&amount=${order.amount}`;
    
    res.json({ success: true, order });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '创建订单失败' });
  }
});

// ─── 模拟支付二维码 ───
router.get('/mock-qrcode', (req, res) => {
  const { orderId, amount } = req.query;
  // 生成一个模拟支付页面的HTML（手机上打开后模拟支付）
  res.send(`
    <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>支付测试</title>
    <style>body{font-family:sans-serif;background:#0f0f1a;color:#fff;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center;padding:20px}
    .card{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);border-radius:16px;padding:40px;max-width:360px}
    h2{color:#667eea}.price{font-size:36px;font-weight:800;margin:16px 0}
    .btn{padding:14px 32px;border:none;border-radius:10px;font-size:16px;font-weight:600;cursor:pointer;background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;width:100%;margin-top:16px}
    .btn:hover{box-shadow:0 8px 24px rgba(102,126,234,0.3)}
    .note{color:#666;font-size:13px;margin-top:16px}</style></head>
    <body>
    <div class="card">
      <h2>💳 支付测试</h2>
      <div class="price">¥${parseFloat(amount).toFixed(1)}</div>
      <p style="color:#888">订单号: ${orderId}</p>
      <button class="btn" onclick="pay()">✅ 模拟支付成功</button>
      <p class="note">测试阶段：点击按钮模拟支付<br>对接真实微信支付后自动跳转</p>
    </div>
    <script>
    async function pay() {
      const btn = document.querySelector('.btn');
      btn.textContent = '处理中...'; btn.disabled = true;
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/payment/mock-callback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': token ? 'Bearer ' + token : '' },
          body: JSON.stringify({ orderId: '${orderId}' })
        });
        const data = await res.json();
        if (data.success) {
          btn.textContent = '✅ 支付成功！'; btn.style.background = 'linear-gradient(135deg,#51cf66,#2b8a3e)';
          setTimeout(() => { window.location.href = data.redirect || '/dashboard'; }, 1500);
        } else {
          btn.textContent = '❌ 支付失败'; btn.disabled = false;
        }
      } catch(e) { btn.textContent = '❌ 网络错误'; btn.disabled = false; }
    }
    </script>
    </body></html>
  `);
});

// ─── 模拟支付回调 ───
router.post('/mock-callback', auth, async (req, res) => {
  try {
    const { orderId } = req.body;
    const order = Order.getById(orderId);
    if (!order) return res.status(404).json({ error: '订单不存在' });
    if (order.status === 'paid') return res.json({ success: true, message: '已支付' });
    
    // 标记支付成功
    Order.pay(orderId, `mock_${Date.now()}`);
    
    // 处理不同订单类型
    if (order.type === 'beat_download') {
      // 购买Beat - 记录到用户下载列表
      User.addDownload(req.user.id, order.itemId);
    } else if (order.type.startsWith('membership_')) {
      // 订阅会员
      const months = order.type === 'membership_monthly' ? 1 : 12;
      const expiry = new Date();
      expiry.setMonth(expiry.getMonth() + months);
      User.update(req.user.id, {
        membership: order.itemId === 'yearly' ? 'yearly' : 'monthly',
        membershipExpiry: expiry.toISOString(),
      });
    }
    
    res.json({ 
      success: true, 
      redirect: order.type.startsWith('membership_') ? '/dashboard?tab=membership' : '/dashboard?tab=beats'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '回调处理失败' });
  }
});

// ─── 用户订单列表 ───
router.get('/orders', auth, (req, res) => {
  const orders = Order.getUserOrders(req.user.id);
  res.json({ orders });
});

// ─── 用户会员信息 ───
router.get('/membership', auth, (req, res) => {
  const user = User.getById(req.user.id);
  const isActive = User.checkMembership(req.user.id);
  res.json({
    membership: user.membership,
    expiry: user.membershipExpiry,
    isActive,
    downloadedBeats: (user.downloadedBeats || []).length,
  });
});

module.exports = router;
