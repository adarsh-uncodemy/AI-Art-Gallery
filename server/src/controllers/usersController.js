const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Artwork = require('../models/Artwork');
const Generation = require('../models/Generation');
const Like = require('../models/Like');
const Comment = require('../models/Comment');
const Report = require('../models/Report');
const ApiError = require('../utils/ApiError');
const { asyncHandler, ok } = require('../utils/helpers');
const { userSelf, userPublic, artworkDTO } = require('../utils/serializers');
const { saveImage, removeImage } = require('../services/imageStorage');
const { OWNER_FIELDS, likedSet, purgeArtwork } = require('../services/artworkService');

exports.updateMe = asyncHandler(async (req, res) => {
  const user = req.user;
  if (req.body.name !== undefined) user.name = req.body.name;
  if (req.body.bio !== undefined) user.bio = req.body.bio;
  if (req.file) {
    const saved = await saveImage(req.file.buffer, req.file.mimetype, 'avatars');
    await removeImage(user.avatarPublicId);
    user.avatarUrl = saved.url;
    user.avatarPublicId = saved.publicId;
  }
  await user.save();
  ok(res, { user: userSelf(user) }, 'Profile updated');
});

// Own artworks, including private drafts.
exports.myArtworks = asyncHandler(async (req, res) => {
  const items = await Artwork.find({ ownerId: req.user._id }).sort({ createdAt: -1 }).limit(60).populate('ownerId', OWNER_FIELDS);
  const liked = await likedSet(req.user, items);
  ok(res, { items: items.map((a) => artworkDTO(a, req.user, liked.has(String(a._id)))) });
});

exports.myLikes = asyncHandler(async (req, res) => {
  const likes = await Like.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(60);
  const items = await Artwork.find({ _id: { $in: likes.map((l) => l.artworkId) }, visibility: 'public', status: 'active' })
    .populate('ownerId', OWNER_FIELDS);
  ok(res, { items: items.map((a) => artworkDTO(a, req.user, true)) });
});

// Public creator profile: name, bio, avatar and public artworks only. Never email or private history.
exports.publicProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.status !== 'active') throw new ApiError(404, 'NOT_FOUND', 'Creator not found');
  const items = await Artwork.find({ ownerId: user._id, visibility: 'public', status: 'active' })
    .sort({ createdAt: -1 }).limit(48).populate('ownerId', OWNER_FIELDS);
  const liked = await likedSet(req.user, items);
  ok(res, { user: userPublic(user), items: items.map((a) => artworkDTO(a, req.user, liked.has(String(a._id)))) });
});

// Account deletion: removes the user's data and stored images.
exports.deleteMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await bcrypt.compare(req.body.password, user.passwordHash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Password is incorrect');
  }
  if (user.role === 'admin') throw new ApiError(403, 'FORBIDDEN', 'Admin accounts cannot be self-deleted');

  const artworks = await Artwork.find({ ownerId: user._id });
  for (const art of artworks) await purgeArtwork(art);

  // Undo this user's likes and comments on other people's artworks.
  const likes = await Like.find({ userId: user._id });
  const comments = await Comment.find({ userId: user._id });
  await Artwork.bulkWrite([
    ...likes.map((l) => ({ updateOne: { filter: { _id: l.artworkId }, update: { $inc: { likeCount: -1 } } } })),
    ...comments.map((c) => ({ updateOne: { filter: { _id: c.artworkId }, update: { $inc: { commentCount: -1 } } } })),
  ]);
  await Promise.all([
    Like.deleteMany({ userId: user._id }), Comment.deleteMany({ userId: user._id }),
    Report.deleteMany({ reporterId: user._id }), Generation.deleteMany({ userId: user._id }),
  ]);
  await removeImage(user.avatarPublicId);
  await user.deleteOne();
  res.clearCookie('token', { path: '/' });
  ok(res, {}, 'Account deleted');
});
