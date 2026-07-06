"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getComments = exports.addComment = void 0;
const express_1 = require("express");
const Comment_1 = __importDefault(require("../models/Comment"));
const Task_1 = __importDefault(require("../models/Task"));
const Workspace_1 = __importDefault(require("../models/Workspace"));
const authMiddleware_1 = require("../middleware/authMiddleware");
const addComment = async (req, res, next) => {
    try {
        const { content, taskId } = req.body;
        const task = await Task_1.default.findById(taskId);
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
            throw new Error('Not authorized to comment on this task');
        }
        const comment = await Comment_1.default.create({
            content,
            task: taskId,
            createdBy: req.user._id,
        });
        const populatedComment = await Comment_1.default.findById(comment._id).populate('createdBy', 'name email');
        res.status(201).json(populatedComment);
    }
    catch (error) {
        next(error);
    }
};
exports.addComment = addComment;
const getComments = async (req, res, next) => {
    try {
        const { taskId } = req.params;
        const task = await Task_1.default.findById(taskId);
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
            throw new Error('Not authorized to view comments on this task');
        }
        const comments = await Comment_1.default.find({ task: taskId })
            .populate('createdBy', 'name email')
            .sort({ createdAt: 1 });
        res.json(comments);
    }
    catch (error) {
        next(error);
    }
};
exports.getComments = getComments;
//# sourceMappingURL=commentController.js.map