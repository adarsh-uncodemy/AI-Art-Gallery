const Like = require('../models/Like');
const Comment = require('../models/Comment');
const Report = require('../models/Report');
const Artwork = require('../models/Artwork');
const ApiError = require('../utils/ApiError');
const { asyncHandler, ok } = require('../utils/helpers');
const { userPublic } = require('../utils/serializers');
const { getVisible } = require('../services/artworkService');

// Pass { liked: true|false } for an idempotent request; with no body it toggles.
exports.like = asyncHandler(async (req, res) => {
  const art = await getVisible(req.params.id, req.user);
  const existing = await Like.findOne({ userId: req.user._id, artworkId: art._id });
  const want = typeof req.body.liked === 'boolean' ? req.body.liked : !existing;
  if (want && !existing) {
    try {
      await Like.create({ userId: req.user._id, artworkId: art._id });
      await Artwork.updateOne({ _id: art._id }, { $inc: { likeCount: 1 } });
    } catch (e) {
      if (e.code !== 11000) throw e; // a parallel request already liked it: nothing more to do
    }
  } else if (!want && existing) {
    await existing.deleteOne();
    await Artwork.updateOne({ _id: art._id, likeCount: { $gt: 0 } }, { $inc: { likeCount: -1 } });
  }
  const fresh = await Artwork.findById(art._id).select('likeCount');
  ok(res, { liked: want, likeCount: fresh.likeCount });
});

const commentDTO = (c, user) => ({
  id: c._id, text: c.text, createdAt: c.createdAt, user: user ? userPublic(user) : undefined,
});

exports.listComments = asyncHandler(async (req, res) => {
  const art = await getVisible(req.params.id, req.user);
  const items = await Comment.find({ artworkId: art._id, status: 'visible' })
    .sort({ createdAt: -1 }).limit(100).populate('userId', 'name avatarUrl bio createdAt');
  ok(res, { items: items.map((c) => commentDTO(c, c.userId)) });
});

exports.createComment = asyncHandler(async (req, res) => {
  const art = await getVisible(req.params.id, req.user);
  const comment = await Comment.create({ userId: req.user._id, artworkId: art._id, text: req.body.text });
  await Artwork.updateOne({ _id: art._id }, { $inc: { commentCount: 1 } });
  ok(res, { comment: commentDTO(comment, req.user) }, 'Comment posted', 201);
});

exports.report = asyncHandler(async (req, res) => {
  const art = await getVisible(req.params.id, req.user);
  const dup = await Report.findOne({ reporterId: req.user._id, artworkId: art._id, status: 'open' });
  if (dup) throw new ApiError(409, 'ALREADY_REPORTED', 'You already reported this artwork');
  await Report.create({ reporterId: req.user._id, artworkId: art._id, reason: req.body.reason, details: req.body.details });
  ok(res, {}, 'Report sent. A moderator will review it.', 201);
});
