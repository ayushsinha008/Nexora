# Nexora

**A real-time collaborative workspace platform** for teams to manage projects, edit documents together, chat, and track work — all in one place.

Built as a **Week 4 Full-Stack Assignment**: *Real-Time Collaborative Platform* using Next.js, Express, Socket.io, MongoDB, and Redis.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express)](https://expressjs.com/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4-010101?logo=socket.io)](https://socket.io/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis-Presence-DC382D?logo=redis)](https://redis.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)

**Repository:** [github.com/ayushsinha008/Nexora](https://github.com/ayushsinha008/Nexora)

---

## Table of Contents

- [About](#about)
- [Live Demo](#live-demo)
- [Features](#features)
- [Unique Highlights](#unique-highlights)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)
- [Real-Time & Collaboration](#real-time--collaboration)
- [Security](#security)
- [API Overview](#api-overview)
- [Testing Checklist](#testing-checklist)
- [Assignment Mapping](#assignment-mapping)
- [Author](#author)

---

## About

**Nexora** is a production-style team workspace app where multiple users can collaborate in real time. Users register with email OTP verification, create or join workspaces, and work together on:

- **Kanban boards** — drag-and-drop tasks with live sync
- **Rich documents** — TipTap editor with live cursors and conflict resolution
- **Team messenger** — workspace channels and direct messages
- **Calendar** — events and deadlines
- **Members & roles** — Owner, Admin, Member, Viewer (RBAC)
- **Activity feed & notifications** — track what changed and who did it

The backend uses **JWT authentication**, **Socket.io** for instant updates, **MongoDB** for persistence, and **Redis** for online presence and live cursor state.

---

## Live Demo

| Service | URL |
|---------|-----|
| Frontend (Vercel) | `https://your-app.vercel.app` *(update after deploy)* |
| Backend API (Railway) | `https://your-backend.up.railway.app/api` *(update after deploy)* |
| Health Check | `GET /api/health` → `{ "status": "ok" }` |

> After deploying, replace the placeholder URLs above and in your GitHub **About** section.

---

## Features

### Core (Assignment Requirements)

| Feature | Description |
|---------|-------------|
| **User Authentication** | JWT-based login/register with email OTP verification |
| **Real-Time Collaboration** | Socket.io WebSockets for boards, docs, messenger, comments |
| **Multi-User Sync** | Changes reflect instantly across all connected clients |
| **Conflict Handling** | Optimistic locking with document version checks + merge dialog |
| **Activity Tracking** | Activity log + online presence (who is in the workspace) |
| **Data Persistence** | MongoDB stores users, workspaces, tasks, documents, messages |

### Workspace Tools

- Kanban board (To Do → In Progress → Review → Done)
- Task details — comments, subtasks, attachments, assignees
- Collaborative document editor with version history & restore
- Workspace & global messenger
- Calendar with create/delete events
- Member management — invite codes, join requests, role changes
- Global search across tasks and documents
- CSV/JSON data export
- Dark mode + mobile-responsive UI

### Bonus Features

| Feature | Status |
|---------|--------|
| Version history | Document snapshots every 5 edits + manual restore |
| Role-based access control | Owner / Admin / Member / Viewer |
| Notifications | In-app bell + real-time socket push |
| Data export | Tasks (CSV/JSON), documents (Markdown) |
| Live cursor tracking | Colored cursors with user names in documents |
| Redis | Presence, cursors, version cache |

---

## Unique Highlights

### Team Pulse
Live workspace stats widget — tasks completed today, overdue count, active tasks, member count, and pending join requests. Shown on dashboard and project overview.

### Invite QR
Generate a QR code for workspace invite codes. Scan → get code → join via dashboard (`?join=CODE` auto-fills the form).

### Live Cursors + Conflict Dialog
When two users edit the same document:
- Each user sees the other's **colored cursor and name**
- On simultaneous save, a **conflict dialog** lets you keep your version or accept the server's version

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui, TipTap, Framer Motion |
| **Backend** | Node.js, Express 5, TypeScript, Socket.io 4 |
| **Database** | MongoDB Atlas + Mongoose |
| **Cache / Real-time state** | Redis (Railway) — in-memory fallback for local dev |
| **Auth** | JWT + bcrypt + email OTP (Nodemailer) |
| **File storage** | Cloudinary |
| **Deploy** | Vercel (frontend) + Railway (backend) |

---

## Architecture

```mermaid
flowchart TB
    subgraph Client
        FE[Next.js Frontend]
    end

    subgraph Server
        API[Express REST API]
        WS[Socket.io Server]
    end

    subgraph Data
        DB[(MongoDB Atlas)]
        RD[(Redis)]
    end

    FE -->|HTTP /api| API
    FE -->|WebSocket| WS
    API --> DB
    WS --> DB
    WS --> RD
    API --> RD
```

**Real-time flow example (document edit):**
1. User types in TipTap editor
2. Client emits `document:update` via Socket.io → other users see changes live
3. Client emits `document:cursor` → Redis stores position → others see colored cursors
4. Debounced save sends `PUT /api/documents/:id` with `expectedVersion`
5. If version mismatch → `409 Conflict` → user picks which version to keep

---

## Project Structure

```
Nexora/
├── backend/                    # Express API + Socket.io
│   ├── src/
│   │   ├── config/             # DB, Redis
│   │   ├── controllers/        # Route handlers
│   │   ├── middleware/         # Auth, RBAC, rate limit, errors
│   │   ├── models/             # Mongoose schemas
│   │   ├── routes/             # API routes
│   │   ├── services/           # Notifications, collaboration
│   │   ├── socket/             # Socket.io manager
│   │   └── utils/              # Email, multer, workspace auth
│   ├── railway.toml            # Railway deploy config
│   └── .env.example            # Backend env template (no secrets)
│
├── frontend/                   # Next.js App Router
│   ├── src/
│   │   ├── app/                # Pages (dashboard, board, docs, etc.)
│   │   ├── components/         # UI components
│   │   └── contexts/           # Auth, Workspace, Socket
│   ├── vercel.json             # Vercel deploy config
│   └── .env.example            # Frontend env template
│
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- Gmail with App Password (for OTP emails)
- Cloudinary account (for file uploads)
- Redis (optional locally — `docker run -d -p 6379:6379 redis:alpine`)

### 1. Clone the repository

```bash
git clone https://github.com/ayushsinha008/Nexora.git
cd Nexora
```

### 2. Backend setup

```bash
cd backend
cp .env.example .env
# Edit .env with your real values (never commit .env)
npm install
npm run dev
```

Backend runs at **http://localhost:5000**

### 3. Frontend setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend runs at **http://localhost:3000**

### 4. Verify

- Open http://localhost:3000
- Register a new account (check email for OTP)
- Create a workspace and explore board, documents, messenger

---

## Environment Variables

> **Never commit `.env` files.** Only `.env.example` with placeholders is in the repo.

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default `5000`) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Long random secret for signing tokens (32+ chars) |
| `CLIENT_URL` | Frontend URL for CORS (e.g. `http://localhost:3000`) |
| `NODE_ENV` | `development` or `production` |
| `EMAIL_USER` | Gmail address for sending OTP |
| `EMAIL_PASS` | Gmail App Password |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `REDIS_URL` | Redis connection URL (optional locally) |

### Frontend (`frontend/.env`)

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Backend API URL (e.g. `http://localhost:5000/api`) |
| `NEXT_PUBLIC_SOCKET_URL` | Socket.io server URL (e.g. `http://localhost:5000`) |

---

## Deployment

### Step 1 — Push to GitHub

```bash
git add .
git commit -m "your message"
git push origin main
```

### Step 2 — Deploy Backend (Railway)

1. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**
2. Select the **Nexora** repo
3. Set **Root Directory** → `backend`
4. Add all backend env variables from the table above
5. Add **Redis** service in the same project → copy `REDIS_URL` to backend vars
6. **Settings → Networking → Generate Domain**
7. Test: `https://YOUR-RAILWAY-URL/api/health`

### Step 3 — Deploy Frontend (Vercel)

1. Go to [vercel.com](https://vercel.com) → **Import Project** from GitHub
2. Set **Root Directory** → `frontend`
3. Add environment variables:
   ```
   NEXT_PUBLIC_API_URL=https://YOUR-RAILWAY-URL/api
   NEXT_PUBLIC_SOCKET_URL=https://YOUR-RAILWAY-URL
   ```
4. Click **Deploy**

### Step 4 — Connect Frontend & Backend

1. In Railway, set:
   ```
   CLIENT_URL=https://YOUR-VERCEL-URL.vercel.app
   ```
2. Redeploy both services if needed

### Step 5 — MongoDB Atlas

- **Network Access** → Allow `0.0.0.0/0` (required for Railway cloud IPs)

---

## Real-Time & Collaboration

### Socket.io Events

| Event | Purpose |
|-------|---------|
| `workspace:join` / `leave` | Join workspace room + presence |
| `presence:update` | Broadcast online user IDs |
| `task:move` / `create` / `update` / `delete` | Kanban board sync |
| `document:update` | Live document content sync |
| `document:cursor` | Live cursor positions |
| `document:cursors` | Cursor list broadcast |
| `messenger:message_received` | New chat messages |
| `notification:new` | Push notifications |

### How to test real-time

1. Open **two browsers** (or one normal + one incognito)
2. Log in as **two different users**
3. Join the **same workspace**
4. Test:
   - Drag a task on the board → other browser updates instantly
   - Open the same document → see live cursors while typing
   - Send a messenger message → appears in real time
   - Check sidebar online count

### Conflict handling test

1. Two users open the **same document**
2. Both edit and save at nearly the same time
3. Conflict dialog appears: **Keep my version** or **Use their version**

---

## Security

- **Helmet** — security HTTP headers
- **CORS** — restricted to `CLIENT_URL` only
- **Rate limiting** — auth routes (login/OTP/register) + global API (300 req / 15 min)
- **JWT** — token verification on all protected routes and sockets
- **RBAC** — role checks on workspace actions (Owner, Admin, Member, Viewer)
- **Workspace auth** — membership verified on events, messenger, attachments, sockets
- **OTP** — max 5 failed attempts per user
- **Multer** — file upload size limit (10 MB) + MIME allowlist
- **Regex escape** — search queries sanitized against ReDoS
- **Secrets** — all keys in `.env`, never in source code

---

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/register` | Register + send OTP |
| `POST` | `/api/auth/verify-otp` | Verify email OTP |
| `POST` | `/api/auth/login` | Login, get JWT |
| `GET` | `/api/auth/me` | Current user profile |
| `GET` | `/api/workspaces` | List user's workspaces |
| `POST` | `/api/workspaces` | Create workspace |
| `POST` | `/api/workspaces/join` | Join via invite code |
| `GET` | `/api/workspaces/:id/dashboard` | Workspace overview stats |
| `GET` | `/api/tasks/workspace/:id` | Board tasks |
| `GET` | `/api/tasks/:id` | Single task |
| `PUT` | `/api/documents/:id` | Update document (version check) |
| `GET` | `/api/documents/:id/snapshots` | Version history |
| `GET` | `/api/export/workspace/:id/tasks` | Export tasks CSV/JSON |
| `GET` | `/api/health` | Health check for deploy |

Full routes in `backend/src/routes/`.

---

## Testing Checklist

- [ ] Register + OTP email received
- [ ] Login / logout
- [ ] Create workspace
- [ ] Join workspace via invite code / QR
- [ ] Create, move, edit, delete tasks on board
- [ ] Open task from Recent Tasks on overview
- [ ] Edit document with live cursors (2 users)
- [ ] Conflict dialog on simultaneous save
- [ ] Messenger — send text + file attachment
- [ ] Calendar — create and delete event
- [ ] Members — change role, remove member
- [ ] Notifications bell works
- [ ] Dark mode toggle
- [ ] Mobile layout (phone browser)
- [ ] Export tasks CSV

---

## Assignment Mapping

| Requirement | Implementation |
|-------------|----------------|
| User Authentication (JWT) | Register, login, JWT, OTP email |
| Real-time collaboration | Socket.io on boards, docs, messenger |
| Multi-user sync | Instant UI updates via socket events |
| Conflict handling | Document version optimistic locking + dialog |
| Activity tracking | Activity feed + Redis presence |
| Data persistence | MongoDB (Mongoose) |
| Frontend: React/Next.js + Tailwind | Next.js 16 + Tailwind 4 |
| Backend: Express + Socket.io | Express 5 + Socket.io 4 |
| Database: MongoDB | MongoDB Atlas |
| Bonus: Version history | DocumentVersion snapshots |
| Bonus: RBAC | 4 workspace roles |
| Bonus: Notifications | Bell + socket push |
| Bonus: Data export | CSV/JSON/Markdown |
| Bonus: Live cursors | Redis + Socket.io + TipTap overlay |
| Bonus: Redis | Presence, cursors, version cache |

---

## Author

**Ayush Sinha**

- GitHub: [@ayushsinha008](https://github.com/ayushsinha008)
- Project: [Nexora](https://github.com/ayushsinha008/Nexora)

---

## License

This project was built as an academic assignment. All rights reserved by the author.

---

<p align="center">
  <strong>Nexora</strong> — Build together. Ship faster. Stay in sync.
</p>
