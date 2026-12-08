// Provider adapter. Controllers call generateImage(); only this file knows vendor details.
// Contract: generateImage({ prompt, negativePrompt, style, aspectRatio }) -> { buffer, mime, width, height, model }
const crypto = require('crypto');
const env = require('../config/env');

const SIZES = { '1:1': [1024, 1024], '3:2': [1536, 1024], '2:3': [1024, 1536] };

const fail = (code, message) => Object.assign(new Error(message), { code });

// Demo provider: draws a deterministic gradient SVG from the prompt. No key, no cost, clearly not real AI.
async function mock({ prompt, style, aspectRatio }) {
  const [w, h] = SIZES[aspectRatio] || SIZES['1:1'];
  const hash = crypto.createHash('sha256').update(prompt + style).digest();
  const hue = (i) => (hash[i] * 360) / 255;
  const safe = prompt.slice(0, 48).replace(/[<>&"']/g, ' ');
  const circles = Array.from({ length: 6 }, (_, i) => {
    const cx = (hash[i + 3] / 255) * w, cy = (hash[i + 9] / 255) * h, r = 120 + (hash[i + 15] / 255) * 260;
    return `<circle cx="${cx | 0}" cy="${cy | 0}" r="${r | 0}" fill="hsl(${hue(i + 3) | 0} 80% 60%)" opacity="0.35"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue(0) | 0} 70% 25%)"/><stop offset="1" stop-color="hsl(${hue(1) | 0} 75% 45%)"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/>${circles}
<text x="40" y="${h - 60}" font-family="sans-serif" font-size="34" fill="#fff" opacity="0.9">${safe}</text>
<text x="40" y="${h - 24}" font-family="sans-serif" font-size="20" fill="#fff" opacity="0.6">Demo image (mock provider) - ${style}</text></svg>`;
  return { buffer: Buffer.from(svg), mime: 'image/svg+xml', width: w, height: h, model: 'mock-svg' };
}

// OpenAI-style images endpoint. Verify current model names, pricing, limits and terms before using.
async function openai({ prompt, negativePrompt, style, aspectRatio }) {
  if (!env.AI_API_KEY) throw fail('AI_NOT_CONFIGURED', 'AI provider key is missing. Add AI_API_KEY to server/.env.');
  const [w, h] = SIZES[aspectRatio] || SIZES['1:1'];
  const text = `${prompt}. Style: ${style}.${negativePrompt ? ` Avoid: ${negativePrompt}.` : ''}`;
  let res;
  try {
    res = await fetch(env.AI_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.AI_API_KEY}` },
      body: JSON.stringify({ model: env.AI_MODEL, prompt: text, size: `${w}x${h}`, n: 1 }),
      signal: AbortSignal.timeout(env.AI_TIMEOUT_MS),
    });
  } catch (e) {
    throw fail(e.name === 'TimeoutError' ? 'PROVIDER_TIMEOUT' : 'PROVIDER_UNAVAILABLE', 'The AI service did not respond');
  }
  if (res.status === 429) throw fail('PROVIDER_RATE_LIMIT', 'The AI service is busy');
  if (!res.ok) {
    console.error('AI provider returned status', res.status); // status only, no body or key
    throw fail('PROVIDER_ERROR', 'The AI service could not create the image');
  }
  const json = await res.json();
  const item = json.data && json.data[0];
  let buffer;
  if (item && item.b64_json) buffer = Buffer.from(item.b64_json, 'base64');
  else if (item && item.url) buffer = Buffer.from(await (await fetch(item.url)).arrayBuffer());
  else throw fail('PROVIDER_ERROR', 'The AI service returned no image');
  return { buffer, mime: 'image/png', width: w, height: h, model: env.AI_MODEL };
}

const providers = { mock, openai };

async function generateImage(options) {
  const fn = providers[env.AI_PROVIDER];
  if (!fn) throw fail('AI_NOT_CONFIGURED', 'Unknown AI_PROVIDER in server settings');
  return fn(options);
}

const providerStatus = () => ({
  provider: env.AI_PROVIDER,
  configured: env.AI_PROVIDER === 'mock' || (!!providers[env.AI_PROVIDER] && !!env.AI_API_KEY),
  demo: env.AI_PROVIDER === 'mock',
  dailyLimit: env.DAILY_GENERATION_LIMIT,
});

module.exports = { generateImage, providerStatus };
