// Image storage: Cloudinary when configured, otherwise local disk (server/uploads) for easy development.
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const env = require('../config/env');

const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' };
const useCloud = () => !!(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);

let cloud;
function cloudinary() {
  if (!cloud) {
    cloud = require('cloudinary').v2;
    cloud.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET, secure: true,
    });
  }
  return cloud;
}

async function saveImage(buffer, mime, folder = 'artworks') {
  if (useCloud() && mime !== 'image/svg+xml') {
    const result = await new Promise((resolve, reject) => {
      cloudinary().uploader.upload_stream({ folder: `ai-art-gallery/${folder}`, resource_type: 'image' },
        (err, r) => (err ? reject(err) : resolve(r))).end(buffer);
    });
    return { url: result.secure_url, publicId: result.public_id };
  }
  await fs.mkdir(env.UPLOAD_DIR, { recursive: true });
  const name = `${crypto.randomUUID()}.${EXT[mime] || 'bin'}`;
  await fs.writeFile(path.join(env.UPLOAD_DIR, name), buffer);
  return { url: `${env.PUBLIC_URL}/uploads/${name}`, publicId: `local:${name}` };
}

async function removeImage(publicId) {
  if (!publicId) return;
  try {
    if (publicId.startsWith('local:')) await fs.unlink(path.join(env.UPLOAD_DIR, path.basename(publicId.slice(6))));
    else if (useCloud()) await cloudinary().uploader.destroy(publicId);
  } catch {
    console.error('Asset cleanup failed for', publicId);
  }
}

module.exports = { saveImage, removeImage };
