const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['artwork', 'user', 'report'], required: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
  action: { type: String, required: true },
  reason: { type: String, default: '' },
}, { timestamps: { createdAt: true, updatedAt: false } });

logSchema.index({ createdAt: -1 });

module.exports = mongoose.model('ModerationLog', logSchema);
