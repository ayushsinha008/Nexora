# Nexora — Frontend

Next.js 16 App Router frontend for the [Nexora](https://github.com/ayushsinha008/Nexora) collaborative workspace platform.

## Quick Start

```bash
cp .env.example .env
npm install
npm run dev
```

Open **http://localhost:3000**

## Environment

| Variable | Example |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:5000/api` |
| `NEXT_PUBLIC_SOCKET_URL` | `http://localhost:5000` |

## Deploy (Vercel)

1. Import repo on [Vercel](https://vercel.com)
2. Set **Root Directory** → `frontend`
3. Add the two env vars pointing to your Railway backend URL
4. Deploy

Full documentation: [root README](../README.md)
