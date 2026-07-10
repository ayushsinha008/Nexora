# Nexora — Backend

Express 5 + Socket.io REST API for the [Nexora](https://github.com/ayushsinha008/Nexora) collaborative workspace platform.

## Quick Start

```bash
cp .env.example .env
# Fill in MongoDB, JWT, email, Cloudinary values in .env
npm install
npm run dev
```

API runs at **http://localhost:5000**  
Health check: `GET /api/health`

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start with nodemon (development) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run production build |

## Deploy (Railway)

1. Connect GitHub repo on [Railway](https://railway.app)
2. Set **Root Directory** → `backend`
3. Add env vars from `.env.example`
4. Add Redis plugin → set `REDIS_URL`
5. Generate public domain

Full documentation: [root README](../README.md)
