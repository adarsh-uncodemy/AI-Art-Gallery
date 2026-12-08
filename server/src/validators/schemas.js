const { z } = require('zod');

const CATEGORIES = ['Illustration', 'Concept art', 'Portrait', 'Landscape', 'Abstract', 'Fantasy', 'Sci-fi', 'Pixel art', 'Other'];
const STYLES = ['Digital art', 'Watercolor', 'Oil painting', 'Anime', 'Pixel art', '3D render', 'Sketch', 'Cinematic'];
const RATIOS = ['1:1', '3:2', '2:3'];
const REPORT_REASONS = ['inappropriate', 'copyright', 'spam', 'other'];

const str = (min, max) => z.string().trim().min(min).max(max);
const email = z.string().trim().toLowerCase().email().max(120);

// Multipart forms send booleans and tag lists as strings, so normalise them first.
const bool = z.preprocess((v) => (v === true || v === 'true' || v === 'on' ? true : v === false || v === 'false' ? false : v), z.boolean());
const tags = z.preprocess((v) => {
  if (v == null || v === '') return [];
  const list = Array.isArray(v) ? v : String(v).split(',');
  return list.map((t) => String(t).trim().toLowerCase()).filter(Boolean);
}, z.array(z.string().max(24)).max(8));

const register = z.object({ name: str(2, 50), email, password: z.string().min(8).max(100) });
const login = z.object({ email, password: str(1, 100) });
const profile = z.object({ name: str(2, 50).optional(), bio: z.string().trim().max(300).optional() });
const deleteAccount = z.object({ password: str(1, 100) });

const generation = z.object({
  prompt: str(3, 500),
  negativePrompt: z.string().trim().max(300).optional().default(''),
  style: z.enum(STYLES).default('Digital art'),
  aspectRatio: z.enum(RATIOS).default('1:1'),
});

const artworkMeta = z.object({
  title: str(2, 80),
  description: z.string().trim().max(1000).default(''),
  tags: tags.default([]),
  category: z.enum(CATEGORIES).default('Other'),
  showPrompt: bool.default(false),
});
const artworkUpdate = artworkMeta.partial().extend({ visibility: z.enum(['public', 'private']).optional() });
const artworkUpload = artworkMeta.extend({
  isAiGenerated: bool.default(false),
  visibility: z.enum(['public', 'private']).default('public'),
});

const comment = z.object({ text: str(1, 500) });
const report = z.object({ reason: z.enum(REPORT_REASONS), details: z.string().trim().max(500).default('') });
const like = z.object({ liked: bool.optional() });
const resolveReport = z.object({ action: z.enum(['hide', 'remove', 'dismiss']), reason: z.string().trim().max(300).default('') });
const userStatus = z.object({ status: z.enum(['active', 'suspended']) });

const paging = { page: z.coerce.number().int().min(1).max(1000).default(1) };
const listArtworks = z.object({
  q: z.string().trim().max(60).optional(),
  category: z.enum(CATEGORIES).optional(),
  style: z.enum(STYLES).optional(),
  tag: z.string().trim().toLowerCase().max(24).optional(),
  sort: z.enum(['newest', 'popular']).default('newest'), // allow-list for sorting
  ...paging,
  limit: z.coerce.number().int().min(1).max(24).default(12),
});
const listSimple = z.object({ ...paging, limit: z.coerce.number().int().min(1).max(50).default(12), status: z.string().max(20).optional() });

module.exports = {
  CATEGORIES, STYLES, RATIOS,
  register, login, profile, deleteAccount, generation, artworkUpdate, artworkUpload, artworkMeta,
  comment, report, like, resolveReport, userStatus, listArtworks, listSimple,
};
