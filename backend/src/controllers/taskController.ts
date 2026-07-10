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

        if (assignee && assignee !== req.user._id.toString()) {
            const { createNotification } = await import('../services/notificationService');
            await createNotification(
                assignee,
                'New Task Assigned',
                `You have been assigned to task: ${title}`,
                'task_assigned',
                workspaceId,
                undefined,
                task._id.toString()
            );
        }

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
            .populate('assignee', 'name email avatar')
            .populate('createdBy', 'name email avatar')
            .sort({ order: 1 });

        res.json(tasks);
    } catch (error) {
        next(error);
    }
};

export const getTaskById = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const task = await Task.findById(req.params.id)
            .populate('assignee', 'name email avatar')
            .populate('createdBy', 'name email avatar');

        if (!task) {
            res.status(404);
            throw new Error('Task not found');
        }

        const workspace = await Workspace.findOne({
            _id: task.workspace,
            'members.user': req.user._id,
        });

        if (!workspace) {
            res.status(403);
            throw new Error('Not authorized to view this task');
        }

        res.json(task);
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
            .populate('assignee', 'name email avatar')
            .populate('createdBy', 'name email avatar');

        if (statusChanged) {
            await Activity.create({
                actor: req.user._id,
                action: `moved task to ${updatedTask.status}`,
                target: updatedTask.title,
                workspace: task.workspace,
            });
            if (updatedTask.assignee && updatedTask.assignee.toString() !== req.user._id.toString()) {
                const { createNotification } = await import('../services/notificationService');
                await createNotification(
                    updatedTask.assignee.toString(),
                    'Task Status Changed',
                    `Task "${updatedTask.title}" was moved to ${updatedTask.status}`,
                    'task_status',
                    task.workspace.toString(),
                    undefined,
                    task._id.toString()
                );
            }
        }

        if (assignee !== undefined && assignee !== task.assignee?.toString() && assignee !== req.user._id.toString()) {
            const { createNotification } = await import('../services/notificationService');
            await createNotification(
                assignee,
                'Task Assigned',
                `You were assigned to task: ${updatedTask.title}`,
                'task_assigned',
                task.workspace.toString(),
                undefined,
                task._id.toString()
            );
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
            res.json({ message: 'Task removed' });
            return;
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
