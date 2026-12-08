const User = require('../models/User');
const Artwork = require('../models/Artwork');
const Generation = require('../models/Generation');
const Report = require('../models/Report');
const ModerationLog = require('../models/ModerationLog');
const ApiError = require('../utils/ApiError');
const { asyncHandler, ok } = require('../utils/helpers');
const { userSelf } = require('../utils/serializers');
const { purgeArtwork } = require('../services/artworkService');

exports.overview = asyncHandler(async (req, res) => {
  const [users, artworks, generations, openReports, logs] = await Promise.all([
    User.countDocuments(), Artwork.countDocuments({ visibility: 'public' }), Generation.countDocuments(),
    Report.countDocuments({ status: 'open' }),
    ModerationLog.find().sort({ createdAt: -1 }).limit(10).populate('adminId', 'name'),
  ]);
  ok(res, {
    metrics: { users, publicArtworks: artworks, generations, openReports },
    recentActions: logs.map((l) => ({
      id: l._id, action: l.action, targetType: l.targetType, reason: l.reason,
      admin: l.adminId ? l.adminId.name : 'deleted', createdAt: l.createdAt,
    })),
  });
});

exports.listReports = asyncHandler(async (req, res) => {
  const { page, limit, status } = req.query;
  const filter = ['open', 'actioned', 'dismissed'].includes(status) ? { status } : {};
  const [items, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
      .populate('reporterId', 'name').populate('artworkId', 'title imageUrl status ownerId'),
    Report.countDocuments(filter),
  ]);
  ok(res, {
    total,
    items: items.map((r) => ({
      id: r._id, reason: r.reason, details: r.details, status: r.status, action: r.action, createdAt: r.createdAt,
      reporter: r.reporterId ? r.reporterId.name : 'deleted user',
      artwork: r.artworkId ? { id: r.artworkId._id, title: r.artworkId.title, imageUrl: r.artworkId.imageUrl, status: r.artworkId.status } : null,
    })),
  });
});

exports.resolveReport = asyncHandler(async (req, res) => {
  const { action, reason } = req.body;
  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'NOT_FOUND', 'Report not found');
  if (report.status !== 'open') throw new ApiError(409, 'ALREADY_RESOLVED', 'This report is already resolved');

  const art = await Artwork.findById(report.artworkId);
  if (art && action === 'hide') { art.status = 'hidden'; await art.save(); }
  if (art && action === 'remove') await purgeArtwork(art); // this also deletes its reports

  const stillThere = await Report.findById(report._id);
  const adminId = req.user._id;
  const targetId = art ? art._id : report.artworkId;
  if (stillThere) {
    // Close every open report on the same artwork in one go.
    await Report.updateMany({ artworkId: report.artworkId, status: 'open' }, {
      status: action === 'dismiss' ? 'dismissed' : 'actioned', action, reviewedBy: adminId, reviewedAt: new Date(),
    });
  }
  await ModerationLog.create({ adminId, targetType: 'artwork', targetId, action, reason });
  ok(res, {}, action === 'dismiss' ? 'Report dismissed' : action === 'hide' ? 'Artwork hidden' : 'Artwork removed');
});

exports.listUsers = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const [items, total] = await Promise.all([
    User.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit), User.countDocuments(),
  ]);
  ok(res, { items: items.map(userSelf), total });
});

exports.setUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'NOT_FOUND', 'User not found');
  if (user.role === 'admin') throw new ApiError(403, 'FORBIDDEN', 'Admin accounts cannot be suspended here');
  user.status = req.body.status;
  await user.save();
  await ModerationLog.create({ adminId: req.user._id, targetType: 'user', targetId: user._id, action: req.body.status === 'suspended' ? 'suspend' : 'restore' });
  ok(res, { user: userSelf(user) }, `User ${user.status}`);
});
