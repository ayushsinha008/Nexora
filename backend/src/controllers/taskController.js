"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteTask = exports.updateTask = exports.getTasks = exports.createTask = void 0;
const express_1 = require("express");
const Task_1 = __importDefault(require("../models/Task"));
const Workspace_1 = __importDefault(require("../models/Workspace"));
const Activity_1 = __importDefault(require("../models/Activity"));
const authMiddleware_1 = require("../middleware/authMiddleware");
const createTask = async (req, res, next) => {
    try {
        const { title, description, status, priority, dueDate, assignee, workspaceId } = req.body;
        const workspace = await Workspace_1.default.findOne({
            _id: workspaceId,
            'members.user': req.user._id
        });
        if (!workspace) {
            res.status(404);
            throw new Error('Workspace not found or unauthorized');
        }
        const task = await Task_1.default.create({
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
        await Activity_1.default.create({
            actor: req.user._id,
            action: 'created task',
            target: title,
            workspace: workspaceId,
        });
        res.status(201).json(task);
    }
    catch (error) {
        next(error);
    }
};
exports.createTask = createTask;
const getTasks = async (req, res, next) => {
    try {
        const { workspaceId } = req.params;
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
            .populate('createdBy', 'name email')
            .sort({ order: 1 });
        res.json(tasks);
    }
    catch (error) {
        next(error);
    }
};
exports.getTasks = getTasks;
const updateTask = async (req, res, next) => {
    try {
        const { title, description, status, priority, dueDate, assignee, order } = req.body;
        const task = await Task_1.default.findById(req.params.id);
        if (!task) {
            res.status(404);
            throw new Error('Task not found');
        }
        const workspace = await Workspace_1.default.findOne({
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
        if (title !== undefined)
            task.title = title;
        if (description !== undefined)
            task.description = description;
        if (status !== undefined)
            task.status = status;
        if (priority !== undefined)
            task.priority = priority;
        if (dueDate !== undefined)
            task.dueDate = dueDate;
        if (assignee !== undefined)
            task.assignee = assignee;
        if (order !== undefined)
            task.order = order;
        const updatedTask = await task.save();
        const populatedTask = await Task_1.default.findById(updatedTask._id)
            .populate('assignee', 'name email')
            .populate('createdBy', 'name email');
        if (statusChanged) {
            await Activity_1.default.create({
                actor: req.user._id,
                action: `moved task to ${updatedTask.status}`,
                target: updatedTask.title,
                workspace: task.workspace,
            });
        }
        res.json(populatedTask);
    }
    catch (error) {
        next(error);
    }
};
exports.updateTask = updateTask;
const deleteTask = async (req, res, next) => {
    try {
        const task = await Task_1.default.findById(req.params.id);
        if (!task) {
            res.status(404);
            throw new Error('Task not found');
        }
        const workspace = await Workspace_1.default.findOne({
            _id: task.workspace,
            'members.user': req.user._id
        });
        if (!workspace) {
            res.status(403);
            throw new Error('Not authorized to delete this task');
        }
        await Task_1.default.deleteOne({ _id: task._id });
        await Activity_1.default.create({
            actor: req.user._id,
            action: 'deleted task',
            target: task.title,
            workspace: task.workspace,
        });
        res.json({ message: 'Task removed' });
    }
    catch (error) {
        next(error);
    }
};
exports.deleteTask = deleteTask;
//# sourceMappingURL=taskController.js.map