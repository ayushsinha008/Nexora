"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeMember = exports.addMember = exports.getWorkspaceById = exports.getWorkspaces = exports.createWorkspace = void 0;
const express_1 = require("express");
const Workspace_1 = __importStar(require("../models/Workspace"));
const User_1 = __importDefault(require("../models/User"));
const Activity_1 = __importDefault(require("../models/Activity"));
const authMiddleware_1 = require("../middleware/authMiddleware");
const createWorkspace = async (req, res, next) => {
    try {
        const { name } = req.body;
        const workspace = await Workspace_1.default.create({
            name,
            owner: req.user._id,
            members: [{ user: req.user._id, role: Workspace_1.Role.OWNER }],
        });
        await Activity_1.default.create({
            actor: req.user._id,
            action: 'created workspace',
            target: name,
            workspace: workspace._id,
        });
        res.status(201).json(workspace);
    }
    catch (error) {
        next(error);
    }
};
exports.createWorkspace = createWorkspace;
const getWorkspaces = async (req, res, next) => {
    try {
        const workspaces = await Workspace_1.default.find({ 'members.user': req.user._id })
            .populate('owner', 'name email')
            .populate('members.user', 'name email');
        res.json(workspaces);
    }
    catch (error) {
        next(error);
    }
};
exports.getWorkspaces = getWorkspaces;
const getWorkspaceById = async (req, res, next) => {
    try {
        const workspace = await Workspace_1.default.findOne({
            _id: req.params.id,
            'members.user': req.user._id,
        })
            .populate('owner', 'name email')
            .populate('members.user', 'name email');
        if (workspace) {
            res.json(workspace);
        }
        else {
            res.status(404);
            throw new Error('Workspace not found or unauthorized');
        }
    }
    catch (error) {
        next(error);
    }
};
exports.getWorkspaceById = getWorkspaceById;
const addMember = async (req, res, next) => {
    try {
        const { email, role } = req.body;
        const workspace = await Workspace_1.default.findOne({
            _id: req.params.id,
            'members.user': req.user._id,
        });
        if (!workspace) {
            res.status(404);
            throw new Error('Workspace not found');
        }
        // Check if requester is Owner or Admin
        const requesterMember = workspace.members.find(m => m.user.toString() === req.user._id.toString());
        if (!requesterMember || (requesterMember.role !== Workspace_1.Role.OWNER && requesterMember.role !== Workspace_1.Role.ADMIN)) {
            res.status(403);
            throw new Error('Not authorized to add members');
        }
        const userToAdd = await User_1.default.findOne({ email });
        if (!userToAdd) {
            res.status(404);
            throw new Error('User to add not found');
        }
        if (workspace.members.some(m => m.user.toString() === userToAdd._id.toString())) {
            res.status(400);
            throw new Error('User already in workspace');
        }
        workspace.members.push({ user: userToAdd._id, role: role || Workspace_1.Role.MEMBER });
        await workspace.save();
        await Activity_1.default.create({
            actor: req.user._id,
            action: 'added member',
            target: userToAdd.name,
            workspace: workspace._id,
        });
        const updatedWorkspace = await Workspace_1.default.findById(workspace._id)
            .populate('owner', 'name email')
            .populate('members.user', 'name email');
        res.json(updatedWorkspace);
    }
    catch (error) {
        next(error);
    }
};
exports.addMember = addMember;
const removeMember = async (req, res, next) => {
    // implementation
    try {
        const { userId } = req.params;
        const workspaceId = req.params.id;
        const workspace = await Workspace_1.default.findOne({
            _id: workspaceId,
            'members.user': req.user._id,
        });
        if (!workspace) {
            res.status(404);
            throw new Error('Workspace not found');
        }
        const requesterMember = workspace.members.find(m => m.user.toString() === req.user._id.toString());
        if (!requesterMember || (requesterMember.role !== Workspace_1.Role.OWNER && requesterMember.role !== Workspace_1.Role.ADMIN)) {
            res.status(403);
            throw new Error('Not authorized to remove members');
        }
        if (workspace.owner.toString() === userId) {
            res.status(400);
            throw new Error('Cannot remove the owner of the workspace');
        }
        const userToRemove = await User_1.default.findById(userId);
        workspace.members = workspace.members.filter(m => m.user.toString() !== userId);
        await workspace.save();
        await Activity_1.default.create({
            actor: req.user._id,
            action: 'removed member',
            target: userToRemove?.name || 'Unknown User',
            workspace: workspace._id,
        });
        const updatedWorkspace = await Workspace_1.default.findById(workspace._id)
            .populate('owner', 'name email')
            .populate('members.user', 'name email');
        res.json(updatedWorkspace);
    }
    catch (error) {
        next(error);
    }
};
exports.removeMember = removeMember;
//# sourceMappingURL=workspaceController.js.map