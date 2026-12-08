const app = require('./app');
const env = require('./config/env');
const connectDb = require('./config/db');
const { providerStatus } = require('./services/aiProvider');

async function start() {
  await connectDb();
  const ai = providerStatus();
  if (!ai.configured) console.warn(`WARNING: AI provider "${ai.provider}" is not configured. Gallery and login work; generation shows a setup message.`);
  if (ai.demo) console.warn('AI_PROVIDER=mock: generated images are demo placeholders.');
  const server = app.listen(env.PORT, () => console.log(`API listening on ${env.PUBLIC_URL}`));
  const stop = () => server.close(() => process.exit(0));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

start().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
