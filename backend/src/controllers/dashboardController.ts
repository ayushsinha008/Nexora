import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Workspace from '../models/Workspace';
import Task from '../models/Task';
import Document from '../models/Document';

export const getHomeDashboard = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;

        // Workspaces user belongs to
        const workspaces = await Workspace.find({ 'members.user': userId });
        const workspaceIds = workspaces.map(w => w._id);

        // Aggregate Tasks assigned to user or in user's workspaces
        const myTasks = await Task.find({
            workspace: { $in: workspaceIds },
            assignee: userId,
            status: { $ne: 'DONE' as any }
        } as any).sort({ createdAt: -1 }).limit(10).populate('workspace', 'name');

        const recentTasks = await Task.find({
            workspace: { $in: workspaceIds }
        }).sort({ updatedAt: -1 }).limit(5).populate('workspace', 'name');

        const recentDocuments = await Document.find({
            workspace: { $in: workspaceIds }
        }).sort({ updatedAt: -1 }).limit(5).populate('workspace', 'name');

        // Stats
        const totalWorkspaces = workspaces.length;
        const totalTasksAssigned = await Task.countDocuments({ workspace: { $in: workspaceIds }, assignee: userId });
        const totalTasksCompleted = await Task.countDocuments({ workspace: { $in: workspaceIds }, assignee: userId, status: 'DONE' as any } as any);

        res.json({
            stats: {
                totalWorkspaces,
                totalTasksAssigned,
                totalTasksCompleted
            },
            myTasks,
            recentTasks,
            recentDocuments,
            workspaces: workspaces.slice(0, 5) // Recent 5 workspaces
        });
    } catch (error: any) {
        console.error('Home Dashboard Error:', error);
        res.status(500).json({ message: 'Server error fetching home dashboard', error: error.message, stack: error.stack });
    }
};

export const getWorkspaceDashboard = async (req: AuthRequest, res: Response) => {
    try {
        const workspaceId = req.params.id;
        
        const tasks = await Task.find({ workspace: workspaceId });
        
        const stats = {
            totalTasks: tasks.length,
            todo: tasks.filter(t => t.status === 'TODO').length,
            inProgress: tasks.filter(t => t.status === 'IN_PROGRESS').length,
            inReview: tasks.filter(t => t.status === 'REVIEW').length,
            done: tasks.filter(t => t.status === 'DONE').length,
        };

        const recentDocuments = await Document.find({ workspace: workspaceId })
            .sort({ updatedAt: -1 })
            .limit(5);

        const recentTasks = await Task.find({ workspace: workspaceId })
            .sort({ updatedAt: -1 })
            .limit(5)
            .populate('assignee', 'name avatar');

        res.json({
            stats,
            recentTasks,
            recentDocuments
        });
    } catch (error) {
        console.error('Workspace Dashboard Error:', error);
        res.status(500).json({ message: 'Server error fetching workspace dashboard' });
    }
};
