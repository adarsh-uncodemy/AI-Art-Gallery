const Artwork = require('../models/Artwork');
const ModerationLog = require('../models/ModerationLog');
const ApiError = require('../utils/ApiError');
const { asyncHandler, ok, escapeRegex } = require('../utils/helpers');
const { artworkDTO } = require('../utils/serializers');
const { saveImage } = require('../services/imageStorage');
const S = require('../services/artworkService');

exports.list = asyncHandler(async (req, res) => {
  const { q, category, style, tag, sort, page, limit } = req.query;
  const filter = { visibility: 'public', status: 'active' };
  if (category) filter.category = category;
  if (style) filter.style = style;
  if (tag) filter.tags = tag;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i'); // user text is escaped before becoming a regex
    filter.$or = [{ title: rx }, { tags: rx }, { description: rx }];
  }
  const order = sort === 'popular' ? { likeCount: -1, createdAt: -1 } : { createdAt: -1 };
  const [items, total] = await Promise.all([
    Artwork.find(filter).sort(order).skip((page - 1) * limit).limit(limit).populate('ownerId', S.OWNER_FIELDS),
    Artwork.countDocuments(filter),
  ]);
  const liked = await S.likedSet(req.user, items);
  ok(res, {
    items: items.map((a) => artworkDTO(a, req.user, liked.has(String(a._id)))),
    page, limit, total, pages: Math.ceil(total / limit),
  });
});

exports.get = asyncHandler(async (req, res) => {
  const art = await S.getVisible(req.params.id, req.user, { populate: true });
  const liked = await S.likedSet(req.user, [art]);
  ok(res, { artwork: artworkDTO(art, req.user, liked.has(String(art._id))) });
});

exports.upload = asyncHandler(async (req, res) => {
  const saved = await saveImage(req.file.buffer, req.file.mimetype, 'uploads');
  const art = await Artwork.create({
    ...req.body, ownerId: req.user._id, imageUrl: saved.url, imagePublicId: saved.publicId,
  });
  ok(res, { artwork: artworkDTO(art, req.user) }, 'Artwork uploaded', 201);
});

// Turns a saved generation (private draft) into a public artwork.
exports.publish = asyncHandler(async (req, res) => {
  const art = await S.getVisible(req.params.id, req.user);
  S.assertOwner(art, req.user);
  if (art.status === 'hidden') throw new ApiError(403, 'HIDDEN_BY_ADMIN', 'This artwork was hidden by a moderator');
  Object.assign(art, req.body, { visibility: 'public' });
  await art.save();
  ok(res, { artwork: artworkDTO(art, req.user) }, 'Published');
});

exports.update = asyncHandler(async (req, res) => {
  const art = await S.getVisible(req.params.id, req.user);
  S.assertOwner(art, req.user);
  if (art.status === 'hidden' && req.body.visibility === 'public') {
    throw new ApiError(403, 'HIDDEN_BY_ADMIN', 'This artwork was hidden by a moderator');
  }
  Object.assign(art, req.body);
  await art.save();
  ok(res, { artwork: artworkDTO(art, req.user) }, 'Artwork updated');
});

exports.remove = asyncHandler(async (req, res) => {
  const art = await S.getVisible(req.params.id, req.user);
  if (!S.isOwner(art, req.user) && !S.isAdmin(req.user)) throw new ApiError(403, 'FORBIDDEN', 'You cannot delete this artwork');
  if (S.isAdmin(req.user) && !S.isOwner(art, req.user)) {
    await ModerationLog.create({ adminId: req.user._id, targetType: 'artwork', targetId: art._id, action: 'remove', reason: 'Removed by admin' });
  }
  await S.purgeArtwork(art);
  ok(res, {}, 'Artwork deleted');
});
