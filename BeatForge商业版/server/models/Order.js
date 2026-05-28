// ─── 订单模型 ───
const { DB } = require('./db');
const { v4: uuidv4 } = require('uuid');

const orders = new DB('orders');

const Order = {
  // 创建订单
  create({ userId, type, itemId, amount, paymentMethod }) {
    const order = {
      id: uuidv4(),
      userId,
      type,        // 'beat_download' | 'membership_monthly' | 'membership_yearly'
      itemId,
      amount,
      paymentMethod,  // 'wechat' | 'alipay'
      status: 'pending',
      qrCodeUrl: '',  // 支付二维码
      createdAt: new Date().toISOString(),
      paidAt: null,
    };
    orders.insert(order);
    return order;
  },

  // 支付成功
  pay(orderId, transactionId = '') {
    const order = orders.findById(orderId);
    if (!order) return null;
    return orders.update(orderId, {
      status: 'paid',
      transactionId,
      paidAt: new Date().toISOString(),
    });
  },

  // 用户订单列表
  getUserOrders(userId) {
    return orders.read().filter(o => o.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  // 获取单个
  getById(id) {
    return orders.findById(id);
  },

  // 所有订单
  all() {
    return orders.read().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
};

module.exports = Order;
