// ─── JSON文件数据库 ───
const fs = require('fs');
const path = require('path');
const DATA_DIR = path.join(__dirname, '..', 'data');

// 确保数据目录存在
function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}
ensureDir(DATA_DIR);

class DB {
  constructor(name) {
    this.file = path.join(DATA_DIR, `${name}.json`);
    if (!fs.existsSync(this.file)) fs.writeFileSync(this.file, '[]', 'utf8');
  }

  read() {
    try {
      return JSON.parse(fs.readFileSync(this.file, 'utf8'));
    } catch { return []; }
  }

  write(data) {
    fs.writeFileSync(this.file, JSON.stringify(data, null, 2), 'utf8');
  }

  // 查找全部
  find(query = {}) {
    const all = this.read();
    if (!query || Object.keys(query).length === 0) return all;
    return all.filter(item => 
      Object.entries(query).every(([key, val]) => item[key] === val)
    );
  }

  // 查找单个
  findOne(query) {
    return this.find(query)[0] || null;
  }

  // 根据ID查找
  findById(id) {
    return this.findOne({ id });
  }

  // 插入
  insert(doc) {
    const all = this.read();
    all.push(doc);
    this.write(all);
    return doc;
  }

  // 更新
  update(id, updates) {
    const all = this.read();
    const idx = all.findIndex(item => item.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...updates, updatedAt: new Date().toISOString() };
    this.write(all);
    return all[idx];
  }

  // 删除
  remove(id) {
    const all = this.read();
    const idx = all.findIndex(item => item.id === id);
    if (idx === -1) return false;
    all.splice(idx, 1);
    this.write(all);
    return true;
  }
}

module.exports = { DB };
