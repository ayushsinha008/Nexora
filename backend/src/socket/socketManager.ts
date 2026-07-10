import { Server, Socket } from 'socket.io';

import jwt from 'jsonwebtoken';

import http from 'http';

import User from '../models/User';

import Workspace from '../models/Workspace';

import Document from '../models/Document';

import {

  addWorkspacePresence,

  removeWorkspacePresence,

  refreshWorkspacePresence,

  setDocumentCursor,

  removeDocumentCursor,

  getDocumentCursors,

  cursorColorForUser,

} from '../services/collaborationService';



interface SocketUser {

  id: string;

  name: string;

}



interface AuthenticatedSocket extends Socket {

  user?: SocketUser;

  data: Socket['data'] & {

    workspaces?: Set<string>;

    documents?: Set<string>;

  };

}



let io: Server;



export const initializeSocket = (server: http.Server) => {

  io = new Server(server, {

    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, '');
        if (origin === 'http://localhost:3000' || origin === clientUrl) return callback(null, true);
        if (origin.endsWith('.vercel.app')) return callback(null, true);
        callback(new Error('Not allowed by CORS'));
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },

    pingInterval: 25000,
    pingTimeout: 60000,
    transports: ['polling', 'websocket'],
    allowEIO3: true,

  });



  io.use(async (socket: AuthenticatedSocket, next) => {

    const token = socket.handshake.auth.token;

    if (!token) {

      return next(new Error('Authentication error'));

    }

    try {

      const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: string };

      const user = await User.findById(decoded.id).select('name');

      if (!user) return next(new Error('Authentication error'));

      socket.user = { id: decoded.id, name: user.name };

      socket.data.workspaces = new Set();

      socket.data.documents = new Set();

      next();

    } catch {

      next(new Error('Authentication error'));

    }

  });



  io.on('connection', (socket: AuthenticatedSocket) => {

    console.log(`User connected: ${socket.user?.id} (Socket: ${socket.id})`);



    if (socket.user?.id) {

      socket.join(`user_${socket.user.id}`);

    }



    const presenceHeartbeat = setInterval(() => {

      if (!socket.user?.id || !socket.data.workspaces) return;

      socket.data.workspaces.forEach((wsId: string) => {

        refreshWorkspacePresence(wsId, socket.user!.id).catch(console.error);

      });

    }, 30000);



    socket.on('workspace:join', async (workspaceId: string) => {

      try {

        if (!socket.user?.id) return;

        const workspace = await Workspace.findOne({

          _id: workspaceId,

          'members.user': socket.user.id,

        });



        if (!workspace) {

          return socket.emit('error', { message: 'Not authorized to join this workspace room' });

        }



        socket.join(`workspace:${workspaceId}`);

        socket.data.workspaces?.add(workspaceId);



        const activeUsers = await addWorkspacePresence(workspaceId, socket.user.id);

        io.to(`workspace:${workspaceId}`).emit('presence:update', activeUsers);

      } catch (err) {

        console.error(err);

      }

    });



    socket.on('workspace:leave', async (workspaceId: string) => {

      socket.leave(`workspace:${workspaceId}`);

      socket.data.workspaces?.delete(workspaceId);



      if (socket.user?.id) {

        const activeUsers = await removeWorkspacePresence(workspaceId, socket.user.id);

        io.to(`workspace:${workspaceId}`).emit('presence:update', activeUsers);

      }

    });



    socket.on('document:join', async (documentId: string) => {

      try {

        if (!socket.user?.id) return;

        const document = await Document.findById(documentId);

        if (!document) return;



        const workspace = await Workspace.findOne({

          _id: document.workspace,

          'members.user': socket.user.id,

        });



        if (workspace) {

          socket.join(`document:${documentId}`);

          socket.data.documents?.add(documentId);

          const cursors = await getDocumentCursors(documentId);

          socket.emit('document:cursors', { documentId, cursors });

        } else {

          socket.emit('error', { message: 'Not authorized to join document room' });

        }

      } catch (err) {

        console.error(err);

      }

    });



    socket.on('document:leave', async (documentId: string) => {

      socket.leave(`document:${documentId}`);

      socket.data.documents?.delete(documentId);



      if (socket.user?.id) {

        const cursors = await removeDocumentCursor(documentId, socket.user.id);

        socket.to(`document:${documentId}`).emit('document:cursors', { documentId, cursors });

      }

    });



    socket.on(

      'document:cursor',

      async (data: { documentId: string; from: number; to: number }) => {

        try {

          if (!socket.user?.id || !data.documentId) return;

          const document = await Document.findById(data.documentId);

          if (!document) return;



          const workspace = await Workspace.findOne({

            _id: document.workspace,

            'members.user': socket.user.id,

          });

          if (!workspace) return;



          const cursor = {

            userId: socket.user.id,

            name: socket.user.name,

            color: cursorColorForUser(socket.user.id),

            from: data.from,

            to: data.to,

            updatedAt: Date.now(),

          };



          const cursors = await setDocumentCursor(data.documentId, cursor);

          socket.to(`document:${data.documentId}`).emit('document:cursors', {

            documentId: data.documentId,

            cursors,

          });

        } catch (err) {

          console.error(err);

        }

      }

    );



    socket.on(

      'document:update',

      async (data: { documentId: string; content: string; title?: string; version: number }) => {

        try {

          if (!socket.user?.id || !data.documentId) return;

          const document = await Document.findById(data.documentId);

          if (!document) return;



          const workspace = await Workspace.findOne({

            _id: document.workspace,

            'members.user': socket.user.id,

          });

          if (!workspace) return;



          socket.to(`document:${data.documentId}`).emit('document:updated', {

            documentId: data.documentId,

            content: data.content,

            version: data.version,

            userId: socket.user.id,

            userName: socket.user.name,

          });

        } catch (err) {

          console.error(err);

        }

      }

    );



    const verifySocketWorkspace = async (workspaceId: string, userId: string) => {

      const workspace = await Workspace.findOne({ _id: workspaceId, 'members.user': userId });

      return !!workspace;

    };



    socket.on('task:move', async (data: { workspaceId: string; taskId: string; newStatus: string }) => {

      if (!socket.user?.id || !(await verifySocketWorkspace(data.workspaceId, socket.user.id))) return;

      socket.to(`workspace:${data.workspaceId}`).emit('task:moved', data);

    });



    socket.on('task:create', async (data: { workspaceId: string; task: unknown }) => {

      if (!socket.user?.id || !(await verifySocketWorkspace(data.workspaceId, socket.user.id))) return;

      socket.to(`workspace:${data.workspaceId}`).emit('task:created', data);

    });



    socket.on('task:update', async (data: { workspaceId: string; task: unknown }) => {

      if (!socket.user?.id || !(await verifySocketWorkspace(data.workspaceId, socket.user.id))) return;

      socket.to(`workspace:${data.workspaceId}`).emit('task:updated', data);

    });



    socket.on('task:delete', async (data: { workspaceId: string; taskId: string }) => {

      if (!socket.user?.id || !(await verifySocketWorkspace(data.workspaceId, socket.user.id))) return;

      socket.to(`workspace:${data.workspaceId}`).emit('task:deleted', data);

    });



    socket.on('comment:create', async (data: { workspaceId: string; comment: unknown }) => {

      if (!socket.user?.id || !(await verifySocketWorkspace(data.workspaceId, socket.user.id))) return;

      socket.to(`workspace:${data.workspaceId}`).emit('comment:created', data);

    });



    socket.on('activity:new', async (data: { workspaceId: string; activity: unknown }) => {

      if (!socket.user?.id || !(await verifySocketWorkspace(data.workspaceId, socket.user.id))) return;

      socket.to(`workspace:${data.workspaceId}`).emit('activity:new', data);

    });



    socket.on('disconnect', async () => {

      clearInterval(presenceHeartbeat);

      console.log(`User disconnected: ${socket.user?.id}`);



      if (!socket.user?.id) return;



      const wsIds = Array.from(socket.data.workspaces ?? []) as string[];

      for (const wsId of wsIds) {

        const activeUsers = await removeWorkspacePresence(wsId, socket.user.id);

        io.to(`workspace:${wsId}`).emit('presence:update', activeUsers);

      }



      const docIds = Array.from(socket.data.documents ?? []) as string[];

      for (const docId of docIds) {

        const cursors = await removeDocumentCursor(docId, socket.user.id);

        io.to(`document:${docId}`).emit('document:cursors', { documentId: docId, cursors });

      }

    });

  });

};



export const getIO = () => {

  if (!io) {

    throw new Error('Socket.io not initialized!');

  }

  return io;

};


