require('dotenv').config();

const required = ['CYBS_MERCHANT_ID', 'CYBS_MERCHANT_KEY_ID', 'CYBS_MERCHANT_SECRET_KEY'];

function cyberSourceConfig() {
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) throw new Error(`Missing CyberSource configuration: ${missing.join(', ')}`);

  return {
    authenticationType: process.env.CYBS_AUTHENTICATION_TYPE || 'jwt',
    jwtKeyType: 'SHARED_SECRET',
    merchantID: process.env.CYBS_MERCHANT_ID,
    merchantKeyId: process.env.CYBS_MERCHANT_KEY_ID,
    merchantsecretKey: process.env.CYBS_MERCHANT_SECRET_KEY,
    runEnvironment: process.env.CYBS_RUN_ENVIRONMENT || 'apitest.cybersource.com',
    // Explicitly disable SDK request/response logging: logs must never contain a
    // transient token or payment provider response.
    logConfiguration: { enableLog: false }
  };
}

module.exports = {
  port: Number(process.env.PORT || 3000),
  databasePath: process.env.DATABASE_PATH || './data/cards.sqlite',
  targetOrigins: (process.env.CHECKOUT_TARGET_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean),
  cyberSourceConfig
};
