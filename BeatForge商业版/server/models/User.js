// ─── 用户模型 ───
const { DB } = require('./db');
const bcrypt = require('bcryptjs');

const users = new DB('users');

const User = {
  // 注册
  async create({ username, email, password }) {
    const existing = users.findOne({ $or: [{ username }, { email }] }) ||
                     users.find(u => u.username === username || u.email === email);
    // Actually use find
    const all = users.read();
    const dup = all.find(u => u.username === username || u.email === email);
    if (dup) {
      return { error: dup.username === username ? '用户名已存在' : '邮箱已注册' };
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: require('uuid').v4(),
      username,
      email,
      password: hashedPassword,
      membership: 'free',
      membershipExpiry: null,
      credits: 0,
      downloadedBeats: [],
      createdAt: new Date().toISOString(),
    };
    users.insert(user);
    const { password: _, ...safe } = user;
    return { user: safe };
  },

  // 登录
  async authenticate(identifier, password) {
    const all = users.read();
    const user = all.find(u => u.username === identifier || u.email === identifier);
    if (!user) return { error: '用户不存在' };
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return { error: '密码错误' };
    const { password: _, ...safe } = user;
    return { user: safe };
  },

  // 获取用户
  getById(id) {
    const user = users.findById(id);
    if (!user) return null;
    const { password: _, ...safe } = user;
    return safe;
  },

  // 更新
  update(id, data) {
    return users.update(id, data);
  },

  // 添加下载记录
  addDownload(userId, beatId) {
    const user = users.findById(userId);
    if (!user) return null;
    const downloaded = user.downloadedBeats || [];
    if (!downloaded.includes(beatId)) downloaded.push(beatId);
    return users.update(userId, { downloadedBeats: downloaded });
  },

  // 检查会员状态
  checkMembership(userId) {
    const user = users.findById(userId);
    if (!user) return false;
    if (user.membership === 'free') return false;
    if (user.membershipExpiry && new Date(user.membershipExpiry) < new Date()) {
      users.update(userId, { membership: 'free', membershipExpiry: null });
      return false;
    }
    return true;
  },

  // 所有用户
  all() {
    return users.read().map(u => {
      const { password: _, ...safe } = u;
      return safe;
    });
  }
};

module.exports = User;
