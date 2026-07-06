# Nexora

Nexora is a modern real-time collaborative workspace platform. It enables multiple users to join shared workspaces, collaboratively edit documents in real time, manage shared Kanban boards, and track workspace activity.

## Main Features
- **Real-Time Document Editing**: Multiple users can edit the same document simultaneously (Socket.IO + TipTap).
- **Shared Kanban Board**: Drag and drop tasks across columns in real-time.
- **Workspace Rooms**: Isolate data and events by workspace.
- **Team Presence**: See who is currently online in the workspace.
- **Activity Feed**: Real-time updates of actions performed in the workspace.
- **Role-Based Permissions**: Owner, Admin, Member, Viewer roles.
- **Comments & Notifications**: Task comments and basic notification structures.
- **Export**: Export tasks (CSV/JSON) and documents (Markdown).

## Tech Stack
- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, TipTap.
- **Backend**: Node.js, Express, TypeScript, Socket.IO.
- **Database**: MongoDB, Mongoose.
- **Authentication**: JWT, bcrypt.

## Folder Structure
- `/frontend` - Next.js frontend application.
- `/backend` - Express.js backend API and Socket.IO server.

## Installation & Setup

1. **Clone the repository.**
2. **Install Backend Dependencies:**
   ```bash
   cd backend
   npm install
   ```
3. **Install Frontend Dependencies:**
   ```bash
   cd frontend
   npm install
   ```

## Environment Variables

Copy the `.env.example` files to `.env` in both `frontend` and `backend` directories.

**Backend (`backend/.env`):**
```
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_super_secret_key
CLIENT_URL=http://localhost:3000
```

**Frontend (`frontend/.env`):**
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

## Running the Application

**Run Backend:**
```bash
cd backend
npm run dev
```

**Run Frontend:**
```bash
cd frontend
npm run dev
```

The frontend will be available at `http://localhost:3000` and the backend at `http://localhost:5000`.

## Testing

For real-time multi-user testing:
1. Open `http://localhost:3000` in your standard browser and log in as User A.
2. Open a Private/Incognito window or a different browser and log in as User B.
3. Have both users join the same workspace.
4. Verify presence updates, simultaneous document edits, and task movements.

## Known Limitations
- The document editor uses a standard `tiptap` setup combined with Socket.IO for basic real-time sync. It is server-authoritative and uses debouncing for DB persistence. While functional for small teams, for massive scale or highly disconnected environments, a full CRDT (like Yjs) would be recommended.
