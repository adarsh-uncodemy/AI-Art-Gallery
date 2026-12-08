# AI Art Generator + Student Art Gallery

A complete MERN-stack student project: write a text prompt → generate artwork with a replaceable AI provider → save it → publish to a public student gallery → like, comment and report. Admins moderate reports.

**Keywords / project idea fit:** Gen AI · AI Art Generator · Student Art Gallery · art project (search volume ~13, rising). Visual, shareable, and practical for college demos.

## Stack
- **client/** React 18 + Vite + React Router
- **server/** Node.js + Express + MongoDB (Mongoose)
- Auth: bcrypt passwords, JWT in HttpOnly cookie, roles (`student`, `admin`)
- AI: adapter in `server/src/services/aiProvider.js` (`mock` works with zero keys; `openai` ready)
- Images: Cloudinary when configured, otherwise local `server/uploads`

## Quick start (works without installing MongoDB)

Open **two terminals**.

### Terminal 1 – Backend
```bash
cd server
cp .env.example .env          # already has sensible defaults
npm install
npm run seed                  # optional: demo users + artwork (uses in-memory DB if needed)
npm run dev                   # API → http://localhost:5001
```

If you do **not** have MongoDB running locally, the server automatically starts an in-memory database so everything still works for demos. Data disappears when you stop the process.

### Terminal 2 – Frontend
```bash
cd client
npm install
npm run dev                   # → http://localhost:5173
```

Open http://localhost:5173. You should see the home page with hero, popular styles and gallery sections.

### Demo logins (after `npm run seed`)
| Email                 | Password      | Role    |
|-----------------------|---------------|---------|
| admin@example.com     | Admin@12345   | admin   |
| asha@example.com      | Password@123  | student |
| ravi@example.com      | Password@123  | student |

## What you can do
1. Register / login
2. Go to **Studio**, type a prompt, pick style & aspect ratio → Generate (mock draws a colourful SVG so you need no API key)
3. Save → Publish to gallery with title/tags
4. Explore, like, comment, report
5. Admin panel moderates reports

## Real AI images
In `server/.env` set:
```
AI_PROVIDER=openai
AI_API_KEY=sk-...
AI_MODEL=dall-e-3          # or current model name
```
Check pricing, free tier, rate limits and terms before using any provider. The mock provider is perfect for demos and grading.

## Scripts
| Location | Command          | Purpose                                      |
|----------|------------------|----------------------------------------------|
| server   | `npm run dev`    | API with auto-restart                        |
| server   | `npm start`      | Production API                               |
| server   | `npm run seed`   | Reset + fill demo data                       |
| server   | `npm test`       | Jest + Supertest (in-memory Mongo)           |
| client   | `npm run dev`    | Vite dev server                              |
| client   | `npm run build`  | Production build → `client/dist`             |

## Common problems
- **Blank page / “Cannot reach the server”** → Backend not running or wrong port. Check Terminal 1 is listening on 5001 and Vite proxy points there (`client/vite.config.js`).
- **Port already in use** → Change `PORT` in `server/.env` and the proxy target.
- **Mongo connection** → Either start local MongoDB / use Atlas string, **or** just let the automatic in-memory fallback run (development only).
- **Cookies / logout in production** → Set `COOKIE_SAMESITE=none`, serve over HTTPS, and put the exact frontend origin in `CLIENT_URL`.

## Project structure (high level)
```
ai-art-gallery/
├── client/                 # React SPA
│   ├── src/pages/          # Home, Studio, Explore, Auth, Admin…
│   ├── src/components/     # Navbar, ArtCard, UI primitives
│   └── src/services/api.js # Single place that talks to the API
├── server/
│   ├── src/controllers/    # auth, generations, artworks, social, admin
│   ├── src/models/         # User, Artwork, Generation, Like, Comment, Report…
│   ├── src/services/       # aiProvider (mock/openai), imageStorage
│   └── src/routes/
└── docs/project-documentation/  # Visual project guide (open index.html)
```

## Image rights & content policy
AI-provider terms govern the generated images. Do not claim ownership the provider does not grant. The app includes a Report button; no unlawful, non-consensual or abusive content.

## Known limitations (intentional for a student project)
No email verification, password-reset flow, pre-publish moderation queue, or heavy rate-limit quotas beyond a simple daily generation limit. Seed images are deterministic placeholders from the mock provider.

---
Ready for college submission, live demos, and easy extension (add another AI provider by implementing one function in `aiProvider.js`).
