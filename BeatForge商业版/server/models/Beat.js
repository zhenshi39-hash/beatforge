// ─── Beat模型 ───
const { DB } = require('./db');
const { v4: uuidv4 } = require('uuid');

const beats = new DB('beats');

const Beat = {
  // 创建AI生成的Beat
  create({ title, genre, mood, bpm, duration, previewUrl, fullUrl, createdBy = 'ai' }) {
    const beat = {
      id: uuidv4(),
      title: title || `${genre} ${mood} Beat`,
      genre,
      mood,
      bpm: bpm || 140,
      duration: duration || 30,
      previewUrl: previewUrl || '',
      fullUrl: fullUrl || '',
      price: 9.9,
      downloads: 0,
      plays: 0,
      createdBy,
      createdAt: new Date().toISOString(),
    };
    beats.insert(beat);
    return beat;
  },

  // 获取所有（分页）
  list({ genre, mood, page = 1, limit = 20 } = {}) {
    let all = beats.read();
    if (genre) all = all.filter(b => b.genre === genre);
    if (mood) all = all.filter(b => b.mood === mood);
    all.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const total = all.length;
    const start = (page - 1) * limit;
    return {
      beats: all.slice(start, start + limit),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  },

  // 获取单个
  getById(id) {
    return beats.findById(id);
  },

  // 增加下载次数
  addDownload(id) {
    const beat = beats.findById(id);
    if (!beat) return null;
    return beats.update(id, { downloads: (beat.downloads || 0) + 1 });
  },

  // 增加播放次数
  addPlay(id) {
    const beat = beats.findById(id);
    if (!beat) return null;
    return beats.update(id, { plays: (beat.plays || 0) + 1 });
  },

  // 删除
  remove(id) {
    return beats.remove(id);
  }
};

module.exports = Beat;
