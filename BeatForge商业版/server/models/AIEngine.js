// ─── AI Beat生成引擎 ───
// 当前使用算法生成，后续可对接 MusicGen / Replicate / 自建模型
const fs = require('fs');
const path = require('path');

class AIBeatEngine {
  constructor() {
    this.outputDir = path.join(__dirname, '..', 'data', 'beats');
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  // 生成Beat
  async generate({ genre = 'trap', mood = 'neutral', bpm = 140, duration = 30 }) {
    console.log(`[AI] 生成中: ${genre} / ${mood} / ${bpm}BPM`);
    
    // 生成唯一文件名
    const beatId = require('uuid').v4();
    const fileName = `${beatId}.wav`;
    const filePath = path.join(this.outputDir, fileName);
    const previewPath = path.join(this.outputDir, `preview_${beatId}.wav`);

    // 生成音频数据（算法合成，模拟AI输出）
    const audioData = this._synthesize(genre, mood, bpm, duration);
    const previewData = audioData.slice(0, Math.floor(audioData.length * 0.3)); // 30% = ~9秒预览
    
    this._writeWav(filePath, audioData, 44100);
    this._writeWav(previewPath, previewData, 44100);

    // 生成标题
    const title = this._generateTitle(genre, mood);

    console.log(`[AI] 生成完成: ${title}`);

    return {
      id: beatId,
      title,
      genre,
      mood,
      bpm,
      duration,
      fullUrl: `/api/beats/audio/${beatId}.wav`,
      previewUrl: `/api/beats/audio/preview_${beatId}.wav`,
      filePath,
      previewPath,
    };
  }

  // 算法合成（后续替换为真实AI）
  _synthesize(genre, mood, bpm, duration) {
    const sampleRate = 44100;
    const totalSamples = Math.floor(sampleRate * duration);
    const interval = sampleRate * 60 / bpm / 4; // 16分音符的采样数
    const numSteps = Math.floor(duration * bpm / 15); // 总拍数
    
    const buffer = new Float32Array(totalSamples);
    
    // 风格参数
    const params = this._getGenreParams(genre);
    const moodFactor = this._getMoodFactor(mood);
    
    // 生成各个音轨
    for (let step = 0; step < numSteps; step++) {
      const t = step * interval / sampleRate;
      const beatInBar = step % 16;
      
      // Kick
      if (params.kick[beatInBar % params.kick.length]) {
        for (let i = 0; i < interval * 0.3; i++) {
          const idx = Math.floor(step * interval + i);
          if (idx >= totalSamples) break;
          const env = Math.exp(-i / (sampleRate * 0.06));
          const freq = 120 - i / sampleRate * 300;
          buffer[idx] += Math.sin(2 * Math.PI * Math.max(freq, 40) * i / sampleRate) * env * 0.5 * moodFactor.volume;
        }
      }
      
      // Snare
      if (params.snare[beatInBar % params.snare.length]) {
        for (let i = 0; i < interval * 0.4; i++) {
          const idx = Math.floor(step * interval + i);
          if (idx >= totalSamples) break;
          const env = Math.exp(-i / (sampleRate * 0.04));
          const noise = Math.random() * 2 - 1;
          buffer[idx] += noise * env * 0.3 * moodFactor.volume;
        }
      }
      
      // Hi-hat
      if (params.hihat[beatInBar % params.hihat.length]) {
        for (let i = 0; i < interval * 0.15; i++) {
          const idx = Math.floor(step * interval + i);
          if (idx >= totalSamples) break;
          const env = Math.exp(-i / (sampleRate * 0.02));
          const noise = Math.random() * 2 - 1;
          buffer[idx] += noise * env * 0.12 * moodFactor.volume;
        }
      }
      
      // Bass (mood-based melody)
      if (params.bass[beatInBar % params.bass.length]) {
        const bassFreq = params.bass[beatInBar % params.bass.length] * moodFactor.pitch;
        for (let i = 0; i < interval * 0.5; i++) {
          const idx = Math.floor(step * interval + i);
          if (idx >= totalSamples) break;
          const env = Math.exp(-i / (sampleRate * 0.15));
          buffer[idx] += Math.sin(2 * Math.PI * bassFreq * i / sampleRate) * env * 0.2 * moodFactor.volume;
        }
      }
    }
    
    // 归一化
    let max = 0;
    for (let i = 0; i < totalSamples; i++) max = Math.max(max, Math.abs(buffer[i]));
    if (max > 0) {
      const gain = Math.min(1, 0.7 / max);
      for (let i = 0; i < totalSamples; i++) buffer[i] *= gain;
    }
    
    return buffer;
  }

  _getGenreParams(genre) {
    const patterns = {
      trap: {
        kick: [1,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
        snare: [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
        hihat: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
        bass: [55,0,55,0, 55,0,55,0, 55,0,0,0, 55,0,55,0],
      },
      lofi: {
        kick: [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
        snare: [0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
        hihat: [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
        bass: [65,0,0,0, 65,0,0,0, 65,0,0,0, 65,0,0,0],
      },
      drill: {
        kick: [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
        snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
        hihat: [1,1,0,0, 1,1,0,0, 1,1,0,0, 1,1,0,0],
        bass: [50,0,0,0, 50,0,0,0, 50,0,0,0, 50,0,0,0],
      },
      'rnb': {
        kick: [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
        snare: [0,0,1,0, 0,0,0,0, 0,0,1,0, 0,0,0,0],
        hihat: [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
        bass: [82,0,82,0, 82,0,82,0, 82,0,82,0, 82,0,82,0],
      },
      'boom-bap': {
        kick: [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
        snare: [0,0,0,1, 0,0,0,0, 0,0,0,1, 0,0,0,0],
        hihat: [1,1,1,1, 0,0,0,0, 1,1,1,1, 0,0,0,0],
        bass: [60,0,0,0, 60,0,0,0, 60,0,0,0, 60,0,0,0],
      },
      house: {
        kick: [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
        snare: [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
        hihat: [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
        bass: [110,0,0,0, 110,0,0,0, 110,0,0,0, 110,0,0,0],
      },
    };
    return patterns[genre] || patterns.trap;
  }

  _getMoodFactor(mood) {
    const moods = {
      happy: { volume: 1.1, pitch: 1.1, label: '快乐' },
      dark: { volume: 0.85, pitch: 0.9, label: '暗黑' },
      chill: { volume: 0.6, pitch: 0.95, label: '放松' },
      energetic: { volume: 1.2, pitch: 1.05, label: '充满能量' },
      sad: { volume: 0.7, pitch: 0.85, label: '悲伤' },
      aggressive: { volume: 1.3, pitch: 0.95, label: '侵略性' },
      neutral: { volume: 1.0, pitch: 1.0, label: '中性' },
    };
    return moods[mood] || moods.neutral;
  }

  _generateTitle(genre, mood) {
    const prefixes = {
      trap: ['Midnight', 'Crown', 'Shadow', 'Gold', 'Ice'],
      lofi: ['Chill', 'Rainy', 'Dreamy', 'Soft', 'Mellow'],
      drill: ['Block', 'Streets', 'Hustle', 'Grind', 'Rise'],
      rnb: ['Velvet', 'Smooth', 'Moonlight', 'Gentle', 'Silk'],
      'boom-bap': ['Classic', 'Old School', 'Bronx', 'Raw', 'Crate'],
      house: ['Night', 'Club', 'Neon', 'Groove', 'Deep'],
    };
    const moodNames = {
      happy: 'Joy', dark: 'Shadow', chill: 'Breeze',
      energetic: 'Fury', sad: 'Tears', aggressive: 'War', neutral: 'Flow'
    };
    const p = prefixes[genre] || ['New'];
    const prefix = p[Math.floor(Math.random() * p.length)];
    const moodName = moodNames[mood] || 'Vibe';
    return `${prefix} ${moodName}`;
  }

  // WAV写入
  _writeWav(filePath, samples, sampleRate) {
    const numSamples = samples.length;
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);
    
    const write = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };
    write(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    write(8, 'WAVE');
    write(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);  // PCM
    view.setUint16(22, 1, true);  // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    write(36, 'data');
    view.setUint32(40, numSamples * 2, true);
    
    for (let i = 0; i < numSamples; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
    
    fs.writeFileSync(filePath, Buffer.from(buffer));
  }
}

module.exports = new AIBeatEngine();
