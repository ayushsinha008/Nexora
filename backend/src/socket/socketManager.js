"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getIO = exports.initializeSocket = void 0;
const socket_io_1 = require("socket.io");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const http_1 = __importDefault(require("http"));
const Workspace_1 = __importDefault(require("../models/Workspace"));
const Document_1 = __importDefault(require("../models/Document"));
let io;
const initializeSocket = (server) => {
    io = new socket_io_1.Server(server, {
        cors: {
            origin: process.env.CLIENT_URL || 'http://localhost:3000',
            methods: ['GET', 'POST'],
            credentials: true,
        },
    });
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error('Authentication error'));
        }
        try {
            const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
            socket.user = { id: decoded.id };
            next();
        }
        catch (error) {
            next(new Error('Authentication error'));
        }
    });
    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.user?.id} (Socket: ${socket.id})`);
        // Workspace rooms
        socket.on('workspace:join', async (workspaceId) => {
            try {
                // Ideally verify membership here again
                socket.join(`workspace:${workspaceId}`);
                // Track presence
                const clients = await io.in(`workspace:${workspaceId}`).fetchSockets();
                const activeUsers = clients.map(client => client.user?.id).filter(Boolean);
                io.to(`workspace:${workspaceId}`).emit('presence:update', Array.from(new Set(activeUsers)));
            }
            catch (err) {
                console.error(err);
            }
        });
        socket.on('workspace:leave', async (workspaceId) => {
            socket.leave(`workspace:${workspaceId}`);
            // Track presence
            const clients = await io.in(`workspace:${workspaceId}`).fetchSockets();
            const activeUsers = clients.map(client => client.user?.id).filter(Boolean);
            io.to(`workspace:${workspaceId}`).emit('presence:update', Array.from(new Set(activeUsers)));
        });
        // Documents
        socket.on('document:join', (documentId) => {
            socket.join(`document:${documentId}`);
        });
        socket.on('document:leave', (documentId) => {
            socket.leave(`document:${documentId}`);
        });
        socket.on('document:update', (data) => {
            // Broadcast to others in the document room
            socket.to(`document:${data.documentId}`).emit('document:updated', data);
        });
        // Tasks
        socket.on('task:move', (data) => {
            socket.to(`workspace:${data.workspaceId}`).emit('task:moved', data);
        });
        socket.on('task:create', (data) => {
            socket.to(`workspace:${data.workspaceId}`).emit('task:created', data);
        });
        socket.on('task:update', (data) => {
            socket.to(`workspace:${data.workspaceId}`).emit('task:updated', data);
        });
        socket.on('task:delete', (data) => {
            socket.to(`workspace:${data.workspaceId}`).emit('task:deleted', data);
        });
        // Comments
        socket.on('comment:create', (data) => {
            socket.to(`workspace:${data.workspaceId}`).emit('comment:created', data);
        });
        // Activity
        socket.on('activity:new', (data) => {
            socket.to(`workspace:${data.workspaceId}`).emit('activity:new', data);
        });
        socket.on('disconnect', async () => {
            console.log(`User disconnected: ${socket.user?.id}`);
            // Emitting presence update would require knowing which rooms the user was in.
            // Socket.io automatically leaves rooms on disconnect.
            // To do this properly, we'd need a robust presence tracking system (e.g. Redis).
            // For now, clients will re-poll presence on disconnect/reconnect.
        });
    });
};
exports.initializeSocket = initializeSocket;
const getIO = () => {
    if (!io) {
        throw new Error('Socket.io not initialized!');
    }
    return io;
};
exports.getIO = getIO;
//# sourceMappingURL=socketManager.js.map