import { Request, Response, NextFunction } from 'express';
import Task from '../models/Task';
import Document from '../models/Document';
import Workspace from '../models/Workspace';
import { AuthRequest } from '../middleware/authMiddleware';

export const exportTasks = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { workspaceId } = req.params;
        const { format } = req.query; // json or csv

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
            .populate('createdBy', 'name email');

        if (format === 'csv') {
            const header = 'ID,Title,Description,Status,Priority,Assignee,Created By,Created At\n';
            const rows = tasks.map(t => {
                return `"${t._id}","${t.title}","${t.description || ''}","${t.status}","${t.priority}","${(t.assignee as any)?.email || ''}","${(t.createdBy as any)?.email || ''}","${t.createdAt}"`;
            });
            const csv = header + rows.join('\n');
            
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=tasks-${workspaceId}.csv`);
            res.send(csv);
        } else {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Content-Disposition', `attachment; filename=tasks-${workspaceId}.json`);
            res.json(tasks);
        }
    } catch (error) {
        next(error);
    }
};

export const exportDocument = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { documentId } = req.params;

        const document = await Document.findById(documentId);
        if (!document) {
            res.status(404);
            throw new Error('Document not found');
        }

        const workspace = await Workspace.findOne({
            _id: document.workspace,
            'members.user': req.user._id
        });

        if (!workspace) {
            res.status(403);
            throw new Error('Not authorized to export this document');
        }

        res.setHeader('Content-Type', 'text/markdown');
        res.setHeader('Content-Disposition', `attachment; filename=${document.title.replace(/\s+/g, '_')}.md`);
        res.send(document.content || '# Untitled');
    } catch (error) {
        next(error);
    }
};
