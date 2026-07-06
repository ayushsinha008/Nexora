import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Subtask from '../models/Subtask';
import Task from '../models/Task';

export const createSubtask = async (req: AuthRequest, res: Response) => {
    try {
        const { taskId, title, assignee, dueDate } = req.body;
        
        const task = await Task.findById(taskId);
        if (!task) return res.status(404).json({ message: 'Task not found' });

        const subtask = await Subtask.create({
            task: taskId,
            workspace: task.workspace,
            title,
            assignee,
            dueDate
        });

        res.status(201).json(subtask);
    } catch (error) {
        res.status(500).json({ message: 'Server error creating subtask' });
    }
};

export const getSubtasks = async (req: AuthRequest, res: Response) => {
    try {
        const { taskId } = req.params;
        const subtasks = await Subtask.find({ task: taskId }).populate('assignee', 'name avatar');
        res.json(subtasks);
    } catch (error) {
        res.status(500).json({ message: 'Server error fetching subtasks' });
    }
};

export const updateSubtask = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { title, completed, assignee, dueDate } = req.body;

        const subtask = await Subtask.findByIdAndUpdate(id, {
            title, completed, assignee, dueDate
        }, { new: true }).populate('assignee', 'name avatar');

        if (!subtask) return res.status(404).json({ message: 'Subtask not found' });

        res.json(subtask);
    } catch (error) {
        res.status(500).json({ message: 'Server error updating subtask' });
    }
};

export const deleteSubtask = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        await Subtask.findByIdAndDelete(id);
        res.json({ message: 'Subtask deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Server error deleting subtask' });
    }
};
