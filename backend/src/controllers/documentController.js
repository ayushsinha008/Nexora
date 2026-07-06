"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDocumentVersions = exports.saveDocumentSnapshot = exports.updateDocument = exports.getDocumentById = exports.getDocuments = exports.createDocument = void 0;
const express_1 = require("express");
const Document_1 = __importDefault(require("../models/Document"));
const DocumentVersion_1 = __importDefault(require("../models/DocumentVersion"));
const Activity_1 = __importDefault(require("../models/Activity"));
const Workspace_1 = __importDefault(require("../models/Workspace"));
const authMiddleware_1 = require("../middleware/authMiddleware");
const createDocument = async (req, res, next) => {
    try {
        const { title, workspaceId } = req.body;
        const workspace = await Workspace_1.default.findOne({
            _id: workspaceId,
            'members.user': req.user._id
        });
        if (!workspace) {
            res.status(404);
            throw new Error('Workspace not found or unauthorized');
        }
        const document = await Document_1.default.create({
            title,
            workspace: workspaceId,
            createdBy: req.user._id,
            content: '',
            version: 1,
        });
        await Activity_1.default.create({
            actor: req.user._id,
            action: 'created document',
            target: title,
            workspace: workspaceId,
        });
        res.status(201).json(document);
    }
    catch (error) {
        next(error);
    }
};
exports.createDocument = createDocument;
const getDocuments = async (req, res, next) => {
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
        const documents = await Document_1.default.find({ workspace: workspaceId })
            .select('-content') // don't load huge content arrays for the list
            .sort({ updatedAt: -1 });
        res.json(documents);
    }
    catch (error) {
        next(error);
    }
};
exports.getDocuments = getDocuments;
const getDocumentById = async (req, res, next) => {
    try {
        const document = await Document_1.default.findById(req.params.id);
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
            throw new Error('Not authorized to view this document');
        }
        res.json(document);
    }
    catch (error) {
        next(error);
    }
};
exports.getDocumentById = getDocumentById;
const updateDocument = async (req, res, next) => {
    try {
        const { title, content } = req.body;
        const document = await Document_1.default.findById(req.params.id);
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
            throw new Error('Not authorized to edit this document');
        }
        if (title)
            document.title = title;
        if (content) {
            document.content = content;
            document.version += 1;
            // Save version snapshot every 10 versions or on demand (for simplicity here, every time but in real life throttle it)
            // Let's not save a snapshot every time here to avoid DB bloat, maybe socket will handle frequent saves.
            // But we will save a snapshot if specifically requested or occasionally.
            // We'll just update the document for now. The snapshot logic can be a separate endpoint or triggered by a specific flag.
        }
        const updatedDoc = await document.save();
        res.json(updatedDoc);
    }
    catch (error) {
        next(error);
    }
};
exports.updateDocument = updateDocument;
const saveDocumentSnapshot = async (req, res, next) => {
    try {
        const document = await Document_1.default.findById(req.params.id);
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
            throw new Error('Not authorized to edit this document');
        }
        const snapshot = await DocumentVersion_1.default.create({
            document: document._id,
            content: document.content,
            version: document.version,
            createdBy: req.user._id
        });
        res.status(201).json(snapshot);
    }
    catch (error) {
        next(error);
    }
};
exports.saveDocumentSnapshot = saveDocumentSnapshot;
const getDocumentVersions = async (req, res, next) => {
    try {
        const document = await Document_1.default.findById(req.params.id);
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
            throw new Error('Not authorized to view this document');
        }
        const versions = await DocumentVersion_1.default.find({ document: document._id })
            .populate('createdBy', 'name email')
            .sort({ version: -1 });
        res.json(versions);
    }
    catch (error) {
        next(error);
    }
};
exports.getDocumentVersions = getDocumentVersions;
//# sourceMappingURL=documentController.js.map