import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Workspace from '../models/Workspace';
import Task from '../models/Task';
import Document from '../models/Document';
import User from '../models/User';

export const globalSearch = async (req: AuthRequest, res: Response) => {
    try {
        const query = req.query.q as string;
        if (!query || query.trim() === '') {
            return res.json({ workspaces: [], tasks: [], documents: [], members: [] });
        }

        const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escapeRegex(query.trim()), 'i');
        const userId = req.user?._id;

        // Find workspaces the user belongs to
        const workspaces = await Workspace.find({
            'members.user': userId,
            name: regex
        }).select('_id name');

        // Extract workspace IDs to scope other searches
        const allUserWorkspaces = await Workspace.find({ 'members.user': userId }).select('_id');
        const workspaceIds = allUserWorkspaces.map(w => w._id);

        const tasks = await Task.find({
            workspace: { $in: workspaceIds },
            title: regex
        }).select('_id title workspace status');

        const documents = await Document.find({
            workspace: { $in: workspaceIds },
            title: regex
        }).select('_id title workspace');

        // Members: users who are in any of the same workspaces
        // We'll find all members in the user's workspaces
        const workspaceMembers = await Workspace.find({ 'members.user': userId }).select('members.user').populate('members.user', '_id name email avatar');
        
        const memberMap = new Map();
        workspaceMembers.forEach(ws => {
            ws.members.forEach((m: any) => {
                if (m.user && m.user.name && regex.test(m.user.name)) {
                    memberMap.set(m.user._id.toString(), {
                        _id: m.user._id,
                        name: m.user.name,
                        email: m.user.email
                    });
                }
            });
        });

        const members = Array.from(memberMap.values());

        res.json({
            workspaces,
            tasks,
            documents,
            members
        });
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ message: 'Server error during search' });
    }
};
