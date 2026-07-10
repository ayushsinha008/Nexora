import { Request, Response, NextFunction } from 'express';
import Document from '../models/Document';
import DocumentVersion from '../models/DocumentVersion';
import Activity from '../models/Activity';
import Workspace from '../models/Workspace';
import { AuthRequest } from '../middleware/authMiddleware';

export const createDocument = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { title, workspaceId } = req.body;

    const workspace = await Workspace.findOne({
        _id: workspaceId,
        'members.user': req.user._id
    });

    if (!workspace) {
        res.status(404);
        throw new Error('Workspace not found or unauthorized');
    }

    const document = await Document.create({
      title,
      workspace: workspaceId,
      createdBy: req.user._id,
      content: '',
      version: 1,
    });

    await Activity.create({
      actor: req.user._id,
      action: 'created document',
      target: title,
      workspace: workspaceId,
    });

    res.status(201).json(document);
  } catch (error) {
    next(error);
  }
};

export const getDocuments = async (req: AuthRequest, res: Response, next: NextFunction) => {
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

    const documents = await Document.find({ workspace: workspaceId })
        .select('-content') // don't load huge content arrays for the list
        .sort({ updatedAt: -1 });

    res.json(documents);
  } catch (error) {
    next(error);
  }
};

export const getDocumentById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const document = await Document.findById(req.params.id);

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
        throw new Error('Not authorized to view this document');
    }

    res.json(document);
  } catch (error) {
    next(error);
  }
};

export const updateDocument = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const { title, content } = req.body;
        const document = await Document.findById(req.params.id);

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
            throw new Error('Not authorized to edit this document');
        }

        if (title) document.title = title;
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
    } catch (error) {
        next(error);
    }
};

export const saveDocumentSnapshot = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const document = await Document.findById(req.params.id);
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
            throw new Error('Not authorized to edit this document');
        }

        const snapshot = await DocumentVersion.create({
            document: document._id,
            content: document.content,
            version: document.version,
            createdBy: req.user._id
        });

        res.status(201).json(snapshot);
    } catch (error) {
        next(error);
    }
};

export const getDocumentVersions = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const document = await Document.findById(req.params.id);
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
            throw new Error('Not authorized to view this document');
        }

        const versions = await DocumentVersion.find({ document: document._id })
            .populate('createdBy', 'name email avatar')
            .sort({ version: -1 });

        res.json(versions);
    } catch (error) {
        next(error);
    }
};

export const deleteDocument = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const document = await Document.findById(req.params.id);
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
            throw new Error('Not authorized to delete this document');
        }

        await Document.deleteOne({ _id: document._id });
        await DocumentVersion.deleteMany({ document: document._id });

        await Activity.create({
            actor: req.user._id,
            action: 'deleted document',
            target: document.title,
            workspace: document.workspace,
        });

        res.json({ message: 'Document deleted successfully' });
    } catch (error) {
        next(error);
    }
};
