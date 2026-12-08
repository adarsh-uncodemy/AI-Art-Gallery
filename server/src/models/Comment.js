const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  artworkId: { type: mongoose.Schema.Types.ObjectId, ref: 'Artwork', required: true },
  text: { type: String, required: true, maxlength: 500 },
  status: { type: String, enum: ['visible', 'removed'], default: 'visible' },
}, { timestamps: true });

commentSchema.index({ artworkId: 1, createdAt: -1 });

module.exports = mongoose.model('Comment', commentSchema);
