// ─── 配置 ───
module.exports = {
  port: process.env.PORT || 3000,
  jwtSecret: process.env.JWT_SECRET || 'beatforge_jwt_secret_key_2026',
  jwtExpiresIn: '7d',
  
  // 支付配置（后续对接真实微信支付）
  payment: {
    wechat: {
      appId: process.env.WECHAT_APP_ID || '',
      mchId: process.env.WECHAT_MCH_ID || '',
      key: process.env.WECHAT_KEY || '',
    },
    alipay: {
      appId: process.env.ALIPAY_APP_ID || '',
      privateKey: process.env.ALIPAY_PRIVATE_KEY || '',
    }
  },

  // AI Beats生成API（后续对接）
  ai: {
    provider: 'web-audio',  // 'web-audio' | 'musicgen' | 'replicate'
    apiKey: process.env.AI_API_KEY || '',
    apiUrl: process.env.AI_API_URL || '',
  },

  // 价格
  prices: {
    beatDownload: 9.9,
    membershipMonthly: 29.9,
    membershipYearly: 199,
  },

  // 下载目录
  beatsDir: process.env.BEATS_DIR || './data/beats',
};
