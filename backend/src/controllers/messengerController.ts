import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Conversation from '../models/Conversation';
import Message from '../models/Message';
import Workspace from '../models/Workspace';
import { getIO } from '../socket/socketManager';

export const getConversations = async (req: AuthRequest, res: Response) => {
    try {
        const { workspaceId } = req.params;
        const userId = req.user?._id;

        let conversations = await Conversation.find({
            workspace: workspaceId,
            participants: userId
        }).populate('participants', 'name avatar').sort({ lastMessageAt: -1 });

        // Ensure a default project conversation exists
        const projectConv = conversations.find(c => c.type === 'project');
        if (!projectConv) {
            const workspace = await Workspace.findById(workspaceId);
            if (workspace) {
                const newProjectConv = new Conversation({
                    workspace: workspaceId,
                    type: 'project',
                    name: workspace.name,
                    participants: workspace.members.map(m => m.user),
                    lastMessageAt: new Date()
                });
                await newProjectConv.save();
                await newProjectConv.populate('participants', 'name avatar');
                conversations = [newProjectConv as any, ...conversations];
            }
        }

        res.json(conversations);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching conversations' });
    }
};

export const createConversation = async (req: AuthRequest, res: Response) => {
    try {
        const { workspaceId, type, participants, name } = req.body;
        
        const participantSet = new Set<string>(participants.map(String));
        participantSet.add(req.user?._id.toString()!);
        const participantArray = Array.from(participantSet);

        if (type === 'direct') {
            const existing = await Conversation.findOne({
                workspace: workspaceId,
                type: 'direct',
                participants: { $all: participantArray, $size: participantArray.length }
            }).populate('participants', 'name avatar');
            
            if (existing) {
                return res.json(existing);
            }
        }

        const conversation = await Conversation.create({
            workspace: workspaceId,
            type,
            participants: Array.from(participantSet),
            name,
            lastMessageAt: new Date()
        });
        await conversation.populate('participants', 'name avatar');
        
        const io = getIO();
        io.to(`workspace:${workspaceId}`).emit('messenger:conversation_created', conversation);

        res.status(201).json(conversation);
    } catch (error) {
        res.status(500).json({ message: 'Error creating conversation' });
    }
};

export const getMessages = async (req: AuthRequest, res: Response) => {
    try {
        const { conversationId } = req.params;
        const messages = await Message.find({ conversation: conversationId })
            .populate('sender', 'name avatar')
            .sort({ createdAt: 1 });
            
        res.json(messages);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching messages' });
    }
};

export const sendMessage = async (req: AuthRequest, res: Response) => {
    try {
        const { conversationId, content, attachments } = req.body;
        
        const message = await Message.create({
            conversation: conversationId,
            sender: req.user?._id,
            content: content || '',
            attachments: attachments || [],
            readBy: [req.user?._id]
        });

        await Conversation.findByIdAndUpdate(conversationId, { lastMessageAt: new Date() });

        await message.populate('sender', 'name avatar');
        
        // Find the conversation to get workspaceId for the room
        const conversation = await Conversation.findById(conversationId);
        if (conversation) {
            const io = getIO();
            io.to(`workspace:${conversation.workspace}`).emit('messenger:message_received', message);
        }

        res.status(201).json(message);
    } catch (error) {
        res.status(500).json({ message: 'Error sending message' });
    }
};
