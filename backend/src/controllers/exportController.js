"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.exportDocument = exports.exportTasks = void 0;
const express_1 = require("express");
const Task_1 = __importDefault(require("../models/Task"));
const Document_1 = __importDefault(require("../models/Document"));
const Workspace_1 = __importDefault(require("../models/Workspace"));
const authMiddleware_1 = require("../middleware/authMiddleware");
const exportTasks = async (req, res, next) => {
    try {
        const { workspaceId } = req.params;
        const { format } = req.query; // json or csv
        const workspace = await Workspace_1.default.findOne({
            _id: workspaceId,
            'members.user': req.user._id
        });
        if (!workspace) {
            res.status(404);
            throw new Error('Workspace not found or unauthorized');
        }
        const tasks = await Task_1.default.find({ workspace: workspaceId })
            .populate('assignee', 'name email')
            .populate('createdBy', 'name email');
        if (format === 'csv') {
            const header = 'ID,Title,Description,Status,Priority,Assignee,Created By,Created At\n';
            const rows = tasks.map(t => {
                return `"${t._id}","${t.title}","${t.description || ''}","${t.status}","${t.priority}","${t.assignee?.email || ''}","${t.createdBy?.email || ''}","${t.createdAt}"`;
            });
            const csv = header + rows.join('\n');
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=tasks-${workspaceId}.csv`);
            res.send(csv);
        }
        else {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Content-Disposition', `attachment; filename=tasks-${workspaceId}.json`);
            res.json(tasks);
        }
    }
    catch (error) {
        next(error);
    }
};
exports.exportTasks = exportTasks;
const exportDocument = async (req, res, next) => {
    try {
        const { documentId } = req.params;
        const document = await Document_1.default.findById(documentId);
        if (!document) {
            res.status(404);
            throw new Error('Document not found');
        }
        const workspace = await Workspace_1.default.findOne({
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
    }
    catch (error) {
        next(error);
    }
};
exports.exportDocument = exportDocument;
//# sourceMappingURL=exportController.js.map