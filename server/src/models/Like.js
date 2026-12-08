const mongoose = require('mongoose');

const likeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  artworkId: { type: mongoose.Schema.Types.ObjectId, ref: 'Artwork', required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });

likeSchema.index({ userId: 1, artworkId: 1 }, { unique: true });
likeSchema.index({ artworkId: 1 });

module.exports = mongoose.model('Like', likeSchema);
