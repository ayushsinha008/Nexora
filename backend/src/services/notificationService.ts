import Notification from '../models/Notification';
import { getIO } from '../socket/socketManager';

export const createNotification = async (
  userId: string,
  title: string,
  message: string,
  type: string,
  workspaceId?: string,
  documentId?: string,
  taskId?: string
) => {
  try {
    const notification = await Notification.create({
      user: userId,
      title,
      message,
      type,
      workspace: workspaceId,
      document: documentId,
      task: taskId,
      read: false
    });

    // Emit to specific user's room
    const io = getIO();
    io.to(`user_${userId}`).emit('notification:new', notification);
    
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};
