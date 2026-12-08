// Demo data. Run: npm run seed   (clears the collections first; for development only)
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const env = require('./config/env');
const connectDb = require('./config/db');
const User = require('./models/User');
const Artwork = require('./models/Artwork');
const Like = require('./models/Like');
const Comment = require('./models/Comment');
const Report = require('./models/Report');
const Generation = require('./models/Generation');
const ModerationLog = require('./models/ModerationLog');
const { generateImage } = require('./services/aiProvider');
const { saveImage } = require('./services/imageStorage');

const DEMO = [
  ['Neon fox in the rain', 'Sci-fi', 'Cinematic', ['fox', 'neon']],
  ['Watercolor mountain sunrise', 'Landscape', 'Watercolor', ['mountain', 'sunrise']],
  ['Pixel castle at night', 'Pixel art', 'Pixel art', ['castle', 'retro']],
  ['Portrait of a clockmaker', 'Portrait', 'Oil painting', ['portrait']],
  ['Floating islands with waterfalls', 'Fantasy', 'Digital art', ['islands', 'fantasy']],
  ['Abstract violet waves', 'Abstract', 'Sketch', ['abstract', 'waves']],
];

(async () => {
  if (env.isProd) throw new Error('Refusing to seed in production');
  await connectDb();
  await Promise.all([User, Artwork, Like, Comment, Report, Generation, ModerationLog].map((m) => m.deleteMany({})));
  const hash = await bcrypt.hash('Password@123', 12);
  const admin = await User.create({ name: 'Site Admin', email: 'admin@example.com', passwordHash: await bcrypt.hash('Admin@12345', 12), role: 'admin' });
  const [asha, ravi] = await User.create([
    { name: 'Asha Verma', email: 'asha@example.com', passwordHash: hash, bio: 'Design student who loves fantasy scenes.' },
    { name: 'Ravi Nair', email: 'ravi@example.com', passwordHash: hash, bio: 'Exploring AI art for my college portfolio.' },
  ]);
  for (let i = 0; i < DEMO.length; i++) {
    const [title, category, style, tags] = DEMO[i];
    const owner = i % 2 ? ravi : asha;
    const img = await generateImage({ prompt: title, style, aspectRatio: i % 3 === 0 ? '3:2' : '1:1' });
    const saved = await saveImage(img.buffer, img.mime, 'seed');
    const art = await Artwork.create({
      ownerId: owner._id, title, description: `${title}, created for the student gallery.`, imageUrl: saved.url,
      imagePublicId: saved.publicId, prompt: title, showPrompt: i % 2 === 0, tags, category, style,
      visibility: 'public', isAiGenerated: true,
    });
    if (i < 3) {
      await Like.create({ userId: (i % 2 ? asha : ravi)._id, artworkId: art._id });
      await Artwork.updateOne({ _id: art._id }, { $inc: { likeCount: 1 } });
    }
  }
  console.log('Seeded. Logins: admin@example.com / Admin@12345, asha@example.com / Password@123, ravi@example.com / Password@123');
  console.log('Admin id:', String(admin._id));
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
