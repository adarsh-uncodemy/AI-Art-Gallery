require('dotenv').config();
const path = require('path');

const DEV_SECRET = 'dev_only_secret_change_me';
const port = Number(process.env.PORT) || 5000;

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: port,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai_art_gallery',
  JWT_SECRET: process.env.JWT_SECRET || DEV_SECRET,
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  PUBLIC_URL: process.env.PUBLIC_URL || `http://localhost:${port}`,
  COOKIE_SAMESITE: process.env.COOKIE_SAMESITE || 'lax',
  AI_PROVIDER: process.env.AI_PROVIDER || 'mock',
  AI_API_KEY: process.env.AI_API_KEY || '',
  AI_API_URL: process.env.AI_API_URL || 'https://api.openai.com/v1/images/generations',
  AI_MODEL: process.env.AI_MODEL || 'gpt-image-1',
  AI_TIMEOUT_MS: Number(process.env.AI_TIMEOUT_MS) || 60000,
  DAILY_GENERATION_LIMIT: Number(process.env.DAILY_GENERATION_LIMIT) || 10,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  UPLOAD_DIR: process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads'),
};
env.isProd = env.NODE_ENV === 'production';
env.isTest = env.NODE_ENV === 'test';

if (env.isProd && env.JWT_SECRET === DEV_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}
module.exports = env;
