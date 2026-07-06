import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Conversation from '../models/Conversation';
import Message from '../models/Message';

export const getConversations = async (req: AuthRequest, res: Response) => {
    try {
        const { workspaceId } = req.params;
        const userId = req.user?._id;

        const conversations = await Conversation.find({
            workspace: workspaceId,
            participants: userId
        }).populate('participants', 'name avatar').sort({ lastMessageAt: -1 });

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

        const conversation = await Conversation.create({
            workspace: workspaceId,
            type,
            participants: Array.from(participantSet),
            name,
            lastMessageAt: new Date()
        });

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
        const { conversationId, content } = req.body;
        
        const message = await Message.create({
            conversation: conversationId,
            sender: req.user?._id,
            content,
            readBy: [req.user?._id]
        });

        await Conversation.findByIdAndUpdate(conversationId, { lastMessageAt: new Date() });

        await message.populate('sender', 'name avatar');
        res.status(201).json(message);
    } catch (error) {
        res.status(500).json({ message: 'Error sending message' });
    }
};
