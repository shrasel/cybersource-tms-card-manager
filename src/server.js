const { createApp } = require('./app');
const { initDatabase } = require('./models');
const { port } = require('./config');

async function start() {
  await initDatabase();
  // Replace with the existing authentication middleware in the host application.
  const app = createApp();
  app.listen(port, () => console.log(`Card-management API listening on port ${port}`));
}

start().catch((error) => { console.error(error.message); process.exit(1); });
