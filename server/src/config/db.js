const mongoose = require('mongoose');
const env = require('./env');

let memoryServer = null;

async function connectDb() {
  mongoose.set('strictQuery', true);
  const uri = env.MONGODB_URI;

  // Prefer real MongoDB. If it fails (common on student machines without a local service),
  // fall back to an in-memory server so the whole app still runs for demos.
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    console.log('MongoDB connected');
    return;
  } catch (err) {
    if (env.isProd) throw err; // production must have a real database
    console.warn('Local MongoDB unavailable (' + err.message + '). Starting in-memory MongoDB for demo...');
  }

  // Lazy-load so production installs do not need the package if unused
  const { MongoMemoryServer } = require('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  const memUri = memoryServer.getUri();
  await mongoose.connect(memUri);
  console.log('In-memory MongoDB ready (data is lost when the process stops). Run "npm run seed" for demo users.');
}

async function disconnectDb() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = connectDb;
module.exports.disconnectDb = disconnectDb;
