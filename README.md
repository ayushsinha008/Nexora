# Nexora

**Real-time collaborative workspace platform** — Kanban boards, live document editing, team messenger, calendar, RBAC, and more. Built for Week 4 full-stack assignment with Socket.io multi-user sync.

[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![Express](https://img.shields.io/badge/Express-5-green)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green)](https://www.mongodb.com/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4-blue)](https://socket.io/)

> JWT auth · OTP verification · Real-time sync · Live cursors · Conflict handling · Redis presence · Team Pulse · Invite QR
## Features

- JWT authentication with OTP email verification
- Real-time Kanban boards, documents, messenger, and presence
- Workspace roles (Owner, Admin, Member, Viewer)
- Activity feed, notifications, calendar, and data export
- **Team Pulse** — live workspace stats (done today, overdue, active tasks, join requests)
- **Invite QR** — scan or share team code to join workspaces (`?join=CODE` on dashboard)
- **Live cursors** — see teammates' cursor position while co-editing documents
- **Conflict handling** — optimistic locking with version check + merge dialog
- Dark mode and mobile-responsive UI

## Tech Stack

| Layer | Stack |
|-------|-------|
| Frontend | Next.js 16, React 19, Tailwind CSS 4, shadcn/ui |
| Backend | Node.js, Express 5, Socket.IO |
| Database | MongoDB (Mongoose) |
| Cache / Presence | Redis (optional — in-memory fallback for local dev) |

## Local Setup

### Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api

## Environment Variables

**Backend (`backend/.env`)**
```
PORT=5000
MONGODB_URI=your_mongodb_uri
JWT_SECRET=your_secret_key
CLIENT_URL=http://localhost:3000
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
REDIS_URL=redis://localhost:6379
```

**Frontend (`frontend/.env`)**
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

## Deployment

### Frontend (Vercel)
1. Push repo to GitHub
2. Import project on [Vercel](https://vercel.com)
3. Set **Root Directory** to `frontend`
4. Add env vars: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`
5. Deploy

### Backend (Railway / Render)
Socket.IO needs a persistent Node server — deploy backend separately:

1. Deploy `backend/` folder to [Railway](https://railway.app) (includes `railway.toml` with health check)
2. Set env vars from `backend/.env.example`
3. Set `CLIENT_URL` to your Vercel frontend URL (e.g. `https://your-app.vercel.app`)
4. Copy the Railway public URL and set on Vercel:
   - `NEXT_PUBLIC_API_URL=https://your-backend.up.railway.app/api`
   - `NEXT_PUBLIC_SOCKET_URL=https://your-backend.up.railway.app`
5. Redeploy frontend after env update

## Security

- Helmet security headers
- CORS restricted to client URL
- Rate limiting on auth routes (login, OTP, register) + global API limit (300/15min)
- Workspace membership checks on events, messenger, attachments, and sockets
- OTP max 5 attempts per user
- Role-based access control on workspace actions
- Production source maps disabled

## Real-Time Testing

1. Open two browsers (or incognito)
2. Log in as two different users
3. Join the same workspace
4. Test board drag, document edit, and messenger sync

### Live cursors & conflict handling
1. Both users open the **same document**
2. Move cursor / type — you'll see colored name labels (live cursors via Redis + Socket.io)
3. To test conflict: both users edit offline-style (disable network on one tab briefly), both save — conflict dialog appears with **Keep my version** / **Use their version**

### Redis (optional locally)
```bash
docker run -d -p 6379:6379 redis:alpine
```
Add to `backend/.env`: `REDIS_URL=redis://localhost:6379`  
Without Redis, an in-memory store is used automatically (fine for local dev).

## Project Structure

```
task4readyrest/
├── backend/     Express API + Socket.IO
└── frontend/    Next.js App Router
```
