import { Request, Response, NextFunction } from 'express';
import Activity from '../models/Activity';
import Workspace from '../models/Workspace';
import { AuthRequest } from '../middleware/authMiddleware';

export const getWorkspaceActivity = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { workspaceId } = req.params;

        const workspace = await Workspace.findOne({
            _id: workspaceId,
            'members.user': req.user._id
        });

        if (!workspace) {
            res.status(404);
            throw new Error('Workspace not found or unauthorized');
        }

        const activities = await Activity.find({ workspace: workspaceId })
            .populate('actor', 'name email avatar')
            .sort({ createdAt: -1 })
            .limit(50); // Limit to last 50 activities for performance

        res.json(activities);
    } catch (error) {
        next(error);
    }
};
