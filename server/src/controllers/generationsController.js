const Generation = require('../models/Generation');
const Artwork = require('../models/Artwork');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');
const { asyncHandler, ok } = require('../utils/helpers');
const { generationDTO, artworkDTO } = require('../utils/serializers');
const { generateImage, providerStatus } = require('../services/aiProvider');
const { saveImage } = require('../services/imageStorage');

const startOfToday = () => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d; };
const usedToday = (userId) => Generation.countDocuments({ userId, createdAt: { $gte: startOfToday() } });

// Maps internal provider error codes to safe client messages.
const PROVIDER_ERRORS = {
  AI_NOT_CONFIGURED: [503, 'AI generation is not set up yet. Ask the site owner to add the AI key.'],
  PROVIDER_RATE_LIMIT: [429, 'The AI service is busy. Try again in a minute.'],
  PROVIDER_TIMEOUT: [504, 'The AI service took too long. Please retry.'],
  PROVIDER_UNAVAILABLE: [502, 'The AI service is unavailable. Please retry later.'],
};

exports.config = asyncHandler(async (req, res) => {
  ok(res, { ...providerStatus(), usedToday: await usedToday(req.user._id) });
});

exports.create = asyncHandler(async (req, res) => {
  const { prompt, negativePrompt, style, aspectRatio } = req.body;
  if ((await usedToday(req.user._id)) >= env.DAILY_GENERATION_LIMIT) {
    throw new ApiError(429, 'QUOTA_EXCEEDED', `Daily limit of ${env.DAILY_GENERATION_LIMIT} images reached. Try again tomorrow.`);
  }
  const gen = await Generation.create({
    userId: req.user._id, prompt, negativePrompt, style, aspectRatio,
    provider: env.AI_PROVIDER, status: 'processing',
  });
  try {
    const img = await generateImage({ prompt, negativePrompt, style, aspectRatio });
    const saved = await saveImage(img.buffer, img.mime, 'generations');
    // Every successful generation is kept as a private draft artwork, so it appears in history.
    const art = await Artwork.create({
      ownerId: req.user._id, generationId: gen._id, title: prompt.slice(0, 60), imageUrl: saved.url,
      imagePublicId: saved.publicId, prompt, style, isAiGenerated: true, visibility: 'private',
    });
    Object.assign(gen, {
      status: 'succeeded', model: img.model, assetUrl: saved.url, width: img.width, height: img.height,
      artworkId: art._id, completedAt: new Date(),
    });
    await gen.save();
    ok(res, { generation: generationDTO(gen), artwork: artworkDTO(art, req.user) }, 'Image created', 201);
  } catch (err) {
    gen.status = 'failed';
    gen.errorCode = PROVIDER_ERRORS[err.code] ? err.code : 'GENERATION_FAILED';
    gen.completedAt = new Date();
    await gen.save();
    const [status, message] = PROVIDER_ERRORS[err.code] || [502, 'The image could not be created. Please retry.'];
    throw new ApiError(status, gen.errorCode, message);
  }
});

exports.list = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const filter = { userId: req.user._id };
  const [items, total] = await Promise.all([
    Generation.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('artworkId', 'title visibility imageUrl'),
    Generation.countDocuments(filter),
  ]);
  ok(res, { items: items.map(generationDTO), page, limit, total });
});

exports.get = asyncHandler(async (req, res) => {
  const gen = await Generation.findById(req.params.id).populate('artworkId', 'title visibility imageUrl');
  const allowed = gen && (String(gen.userId) === String(req.user._id) || req.user.role === 'admin');
  if (!allowed) throw new ApiError(404, 'NOT_FOUND', 'Generation not found');
  ok(res, { generation: generationDTO(gen) });
});
