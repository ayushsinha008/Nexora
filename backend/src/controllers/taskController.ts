import { Request, Response, NextFunction } from 'express';
import Task from '../models/Task';
import Workspace from '../models/Workspace';
import Activity from '../models/Activity';
import { AuthRequest } from '../middleware/authMiddleware';

export const createTask = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { title, description, status, priority, dueDate, assignee, workspaceId } = req.body;

        const workspace = await Workspace.findOne({
            _id: workspaceId,
            'members.user': req.user._id
        });

        if (!workspace) {
            res.status(404);
            throw new Error('Workspace not found or unauthorized');
        }

        const task = await Task.create({
            title,
            description,
            status,
            priority,
            dueDate,
            assignee,
            workspace: workspaceId,
            createdBy: req.user._id,
            order: Date.now() // Simple ordering for now
        });

        await Activity.create({
            actor: req.user._id,
            action: 'created task',
            target: title,
            workspace: workspaceId,
        });

        res.status(201).json(task);
    } catch (error) {
        next(error);
    }
};

export const getTasks = async (req: AuthRequest, res: Response, next: NextFunction) => {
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

        const tasks = await Task.find({ workspace: workspaceId })
            .populate('assignee', 'name email')
            .populate('createdBy', 'name email')
            .sort({ order: 1 });

        res.json(tasks);
    } catch (error) {
        next(error);
    }
};

export const updateTask = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { title, description, status, priority, dueDate, assignee, order } = req.body;
        const task = await Task.findById(req.params.id);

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
            throw new Error('Not authorized to edit this task');
        }

        let statusChanged = false;
        if (status && status !== task.status) {
            statusChanged = true;
        }

        if (title !== undefined) task.title = title;
        if (description !== undefined) task.description = description;
        if (status !== undefined) task.status = status;
        if (priority !== undefined) task.priority = priority;
        if (dueDate !== undefined) task.dueDate = dueDate;
        if (assignee !== undefined) task.assignee = assignee;
        if (order !== undefined) task.order = order;

        const updatedTask = await task.save();
        const populatedTask = await Task.findById(updatedTask._id)
            .populate('assignee', 'name email')
            .populate('createdBy', 'name email');

        if (statusChanged) {
            await Activity.create({
                actor: req.user._id,
                action: `moved task to ${updatedTask.status}`,
                target: updatedTask.title,
                workspace: task.workspace,
            });
        }

        res.json(populatedTask);
    } catch (error) {
        next(error);
    }
};

export const deleteTask = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const task = await Task.findById(req.params.id);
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
            throw new Error('Not authorized to delete this task');
        }

        await Task.deleteOne({ _id: task._id });

        await Activity.create({
            actor: req.user._id,
            action: 'deleted task',
            target: task.title,
            workspace: task.workspace,
        });

        res.json({ message: 'Task removed' });
    } catch (error) {
        next(error);
    }
};
