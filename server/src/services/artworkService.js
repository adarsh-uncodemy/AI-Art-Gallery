const Artwork = require('../models/Artwork');
const Like = require('../models/Like');
const Comment = require('../models/Comment');
const Report = require('../models/Report');
const ApiError = require('../utils/ApiError');
const { idOf } = require('../utils/helpers');
const { removeImage } = require('./imageStorage');

const OWNER_FIELDS = 'name avatarUrl bio createdAt';

const isOwner = (art, user) => !!user && idOf(art.ownerId) === String(user._id);
const isAdmin = (user) => !!user && user.role === 'admin';

// Public + active artworks are visible to everyone. Private or hidden ones only to the owner and admins.
function canView(art, user) {
  return (art.visibility === 'public' && art.status === 'active') || isOwner(art, user) || isAdmin(user);
}

async function getVisible(id, user, { populate = false } = {}) {
  let query = Artwork.findById(id);
  if (populate) query = query.populate('ownerId', OWNER_FIELDS);
  const art = await query;
  if (!art || !canView(art, user)) throw new ApiError(404, 'NOT_FOUND', 'Artwork not found');
  return art;
}

function assertOwner(art, user) {
  if (!isOwner(art, user)) throw new ApiError(403, 'FORBIDDEN', 'Only the creator can do this');
}

async function likedSet(user, items) {
  if (!user || !items.length) return new Set();
  const likes = await Like.find({ userId: user._id, artworkId: { $in: items.map((a) => a._id) } }).select('artworkId');
  return new Set(likes.map((l) => String(l.artworkId)));
}

// Delete an artwork together with everything that belongs to it.
async function purgeArtwork(art) {
  await removeImage(art.imagePublicId);
  await Promise.all([
    Like.deleteMany({ artworkId: art._id }),
    Comment.deleteMany({ artworkId: art._id }),
    Report.deleteMany({ artworkId: art._id }),
  ]);
  await art.deleteOne();
}

module.exports = { OWNER_FIELDS, isOwner, isAdmin, canView, getVisible, assertOwner, likedSet, purgeArtwork };
