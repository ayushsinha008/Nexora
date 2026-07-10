import { Request, Response, NextFunction } from 'express';
import Comment from '../models/Comment';
import Task from '../models/Task';
import Workspace from '../models/Workspace';
import { AuthRequest } from '../middleware/authMiddleware';

export const addComment = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { content, taskId } = req.body;

        const task = await Task.findById(taskId);
        if (!task) {
            res.status(404);
            throw new Error('Task not found');
        }

        const workspace = await Workspace.findOne({
            _id: task.workspace,
            'members.user': req.user._id
        });

        if (!workspace) {
            res.status(403);
            throw new Error('Not authorized to comment on this task');
        }

        const comment = await Comment.create({
            content,
            task: taskId,
            createdBy: req.user._id,
        });

        const populatedComment = await Comment.findById(comment._id).populate('createdBy', 'name email avatar');

        res.status(201).json(populatedComment);
    } catch (error) {
        next(error);
    }
};

export const getComments = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { taskId } = req.params;

        const task = await Task.findById(taskId);
        if (!task) {
            res.status(404);
            throw new Error('Task not found');
        }

        const workspace = await Workspace.findOne({
            _id: task.workspace,
            'members.user': req.user._id
        });

        if (!workspace) {
            res.status(403);
            throw new Error('Not authorized to view comments on this task');
        }

        const comments = await Comment.find({ task: taskId })
            .populate('createdBy', 'name email avatar')
            .sort({ createdAt: 1 });

        res.json(comments);
    } catch (error) {
        next(error);
    }
};
