import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import http from 'http';
import Workspace from '../models/Workspace';
import Document from '../models/Document';

interface SocketUser {
    id: string;
    name?: string; // Will populate later if needed, mostly ID is enough for presence
}

interface AuthenticatedSocket extends Socket {
    user?: SocketUser;
}

let io: Server;

export const initializeSocket = (server: http.Server) => {
    io = new Server(server, {
        cors: {
            origin: process.env.CLIENT_URL || 'http://localhost:3000',
            methods: ['GET', 'POST'],
            credentials: true,
        },
    });

    io.use((socket: AuthenticatedSocket, next) => {
        const token = socket.handshake.auth.token;
        if (!token) {
            return next(new Error('Authentication error'));
        }
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as any;
            socket.user = { id: decoded.id };
            next();
        } catch (error) {
            next(new Error('Authentication error'));
        }
    });

    io.on('connection', (socket: AuthenticatedSocket) => {
        console.log(`User connected: ${socket.user?.id} (Socket: ${socket.id})`);
        
        if (socket.user?.id) {
            socket.join(`user_${socket.user.id}`);
        }

        // Workspace rooms
        socket.on('workspace:join', async (workspaceId: string) => {
            try {
                if (!socket.user?.id) return;
                const workspace = await Workspace.findOne({
                    _id: workspaceId,
                    'members.user': socket.user.id
                });
                
                if (!workspace) {
                    return socket.emit('error', { message: 'Not authorized to join this workspace room' });
                }

                socket.join(`workspace:${workspaceId}`);
                
                // Track presence
                const clients = await io.in(`workspace:${workspaceId}`).fetchSockets();
                const activeUsers = clients.map(client => (client as any).user?.id).filter(Boolean);
                
                io.to(`workspace:${workspaceId}`).emit('presence:update', Array.from(new Set(activeUsers)));
            } catch (err) {
                console.error(err);
            }
        });

        socket.on('workspace:leave', async (workspaceId: string) => {
            socket.leave(`workspace:${workspaceId}`);
            
            // Track presence
            const clients = await io.in(`workspace:${workspaceId}`).fetchSockets();
            const activeUsers = clients.map(client => (client as any).user?.id).filter(Boolean);
            
            io.to(`workspace:${workspaceId}`).emit('presence:update', Array.from(new Set(activeUsers)));
        });

        // Documents
        socket.on('document:join', async (documentId: string) => {
            try {
                if (!socket.user?.id) return;
                const document = await Document.findById(documentId);
                if (!document) return;

                const workspace = await Workspace.findOne({
                    _id: document.workspace,
                    'members.user': socket.user.id
                });
                
                if (workspace) {
                    socket.join(`document:${documentId}`);
                } else {
                    socket.emit('error', { message: 'Not authorized to join document room' });
                }
            } catch (err) {
                console.error(err);
            }
        });

        socket.on('document:leave', (documentId: string) => {
            socket.leave(`document:${documentId}`);
        });

        socket.on('document:update', (data: { documentId: string, content: string, title?: string }) => {
            // Broadcast to others in the document room
            socket.to(`document:${data.documentId}`).emit('document:updated', data);
        });

        // Tasks
        socket.on('task:move', (data: { workspaceId: string, taskId: string, newStatus: string }) => {
            socket.to(`workspace:${data.workspaceId}`).emit('task:moved', data);
        });

        socket.on('task:create', (data: { workspaceId: string, task: any }) => {
            socket.to(`workspace:${data.workspaceId}`).emit('task:created', data);
        });
        
        socket.on('task:update', (data: { workspaceId: string, task: any }) => {
            socket.to(`workspace:${data.workspaceId}`).emit('task:updated', data);
        });

        socket.on('task:delete', (data: { workspaceId: string, taskId: string }) => {
            socket.to(`workspace:${data.workspaceId}`).emit('task:deleted', data);
        });

        // Comments
        socket.on('comment:create', (data: { workspaceId: string, comment: any }) => {
            socket.to(`workspace:${data.workspaceId}`).emit('comment:created', data);
        });

        // Activity
        socket.on('activity:new', (data: { workspaceId: string, activity: any }) => {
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

export const getIO = () => {
    if (!io) {
        throw new Error('Socket.io not initialized!');
    }
    return io;
};
