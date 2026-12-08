const mongoose = require('mongoose');

const artworkSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  generationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Generation' },
  title: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, default: '', maxlength: 1000 },
  imageUrl: { type: String, required: true },
  imagePublicId: { type: String, default: '' },
  prompt: { type: String, default: '' },
  showPrompt: { type: Boolean, default: false },
  tags: { type: [String], default: [] },
  category: { type: String, default: 'Other' },
  style: { type: String, default: '' },
  visibility: { type: String, enum: ['public', 'private'], default: 'private' },
  status: { type: String, enum: ['active', 'hidden'], default: 'active' },
  isAiGenerated: { type: Boolean, default: false },
  likeCount: { type: Number, default: 0, min: 0 },
  commentCount: { type: Number, default: 0, min: 0 },
}, { timestamps: true });

artworkSchema.index({ ownerId: 1, createdAt: -1 });
artworkSchema.index({ visibility: 1, status: 1, createdAt: -1 });
artworkSchema.index({ visibility: 1, status: 1, likeCount: -1 });
artworkSchema.index({ tags: 1 });
artworkSchema.index({ category: 1 });

module.exports = mongoose.model('Artwork', artworkSchema);
