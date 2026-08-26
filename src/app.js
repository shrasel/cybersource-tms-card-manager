const express = require('express');
const { createCardsRouter } = require('./routes/cards.routes');
const { rejectCardData } = require('./middleware/rejectCardData');

function createApp({ authenticate, dependencies } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));
  app.use(rejectCardData);
  // authenticate is deliberately injected: never accept studentId from request input.
  if (authenticate) app.use(authenticate);
  app.use('/api', createCardsRouter(dependencies));
  app.use((error, req, res, next) => {
    const status = error.status || 502;
    // Do not log request bodies or CyberSource response bodies: either could contain a transient token.
    console.error('Card-management request failed:', error.message);
    res.status(status).json({ error: status === 502 ? 'Payment provider request failed.' : error.message });
  });
  return app;
}

module.exports = { createApp };
