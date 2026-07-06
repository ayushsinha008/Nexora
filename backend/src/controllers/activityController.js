"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWorkspaceActivity = void 0;
const express_1 = require("express");
const Activity_1 = __importDefault(require("../models/Activity"));
const Workspace_1 = __importDefault(require("../models/Workspace"));
const authMiddleware_1 = require("../middleware/authMiddleware");
const getWorkspaceActivity = async (req, res, next) => {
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
        const activities = await Activity_1.default.find({ workspace: workspaceId })
            .populate('actor', 'name email')
            .sort({ createdAt: -1 })
            .limit(50); // Limit to last 50 activities for performance
        res.json(activities);
    }
    catch (error) {
        next(error);
    }
};
exports.getWorkspaceActivity = getWorkspaceActivity;
//# sourceMappingURL=activityController.js.map