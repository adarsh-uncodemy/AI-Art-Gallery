const mongoose = require('mongoose');

const generationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  artworkId: { type: mongoose.Schema.Types.ObjectId, ref: 'Artwork' },
  prompt: { type: String, required: true },
  negativePrompt: { type: String, default: '' },
  style: { type: String, default: '' },
  aspectRatio: { type: String, default: '1:1' },
  provider: { type: String, default: '' },
  model: { type: String, default: '' },
  status: { type: String, enum: ['queued', 'processing', 'succeeded', 'failed'], default: 'queued' },
  assetUrl: { type: String, default: '' },
  width: Number,
  height: Number,
  errorCode: { type: String, default: '' }, // safe code only, never provider details
  completedAt: Date,
}, { timestamps: true });

generationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Generation', generationSchema);
