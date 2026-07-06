import { Request, Response, NextFunction } from 'express';
import Workspace, { Role } from '../models/Workspace';
import User from '../models/User';
import Activity from '../models/Activity';
import { AuthRequest } from '../middleware/authMiddleware';

export const createWorkspace = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { name } = req.body;

    const workspace = await Workspace.create({
      name,
      owner: req.user._id,
      members: [{ user: req.user._id, role: Role.OWNER }],
    });

    await Activity.create({
      actor: req.user._id,
      action: 'created workspace',
      target: name,
      workspace: workspace._id,
    });

    res.status(201).json(workspace);
  } catch (error) {
    next(error);
  }
};

export const getWorkspaces = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const workspaces = await Workspace.find({ 'members.user': req.user._id })
      .populate('owner', 'name email')
      .populate('members.user', 'name email');
    res.json(workspaces);
  } catch (error) {
    next(error);
  }
};

export const getWorkspaceById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const workspace = await Workspace.findOne({
      _id: req.params.id,
      'members.user': req.user._id,
    })
      .populate('owner', 'name email')
      .populate('members.user', 'name email');

    if (workspace) {
      res.json(workspace);
    } else {
      res.status(404);
      throw new Error('Workspace not found or unauthorized');
    }
  } catch (error) {
    next(error);
  }
};

export const addMember = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { email, role } = req.body;
    const workspace = await Workspace.findOne({
      _id: req.params.id,
      'members.user': req.user._id,
    });

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found');
    }

    // Check if requester is Owner or Admin
    const requesterMember = workspace.members.find(m => m.user.toString() === req.user._id.toString());
    if (!requesterMember || (requesterMember.role !== Role.OWNER && requesterMember.role !== Role.ADMIN)) {
      res.status(403);
      throw new Error('Not authorized to add members');
    }

    const userToAdd = await User.findOne({ email });
    if (!userToAdd) {
      res.status(404);
      throw new Error('User to add not found');
    }

    if (workspace.members.some(m => m.user.toString() === userToAdd._id.toString())) {
      res.status(400);
      throw new Error('User already in workspace');
    }

    workspace.members.push({ user: userToAdd._id as any, role: role || Role.MEMBER });
    await workspace.save();

    await Activity.create({
      actor: req.user._id,
      action: 'added member',
      target: userToAdd.name,
      workspace: workspace._id,
    });

    const { createNotification } = await import('../services/notificationService');
    await createNotification(
      userToAdd._id.toString(),
      'Added to Workspace',
      `You have been added to ${workspace.name}`,
      'workspace_invite',
      workspace._id.toString()
    );

    const updatedWorkspace = await Workspace.findById(workspace._id)
        .populate('owner', 'name email')
        .populate('members.user', 'name email');

    res.json(updatedWorkspace);
  } catch (error) {
    next(error);
  }
};

export const removeMember = async (req: AuthRequest, res: Response, next: NextFunction) => {
    // implementation
    try {
        const { userId } = req.params;
        const workspaceId = req.params.id;
        
        const workspace = await Workspace.findOne({
            _id: workspaceId,
            'members.user': req.user._id,
        });

        if (!workspace) {
            res.status(404);
            throw new Error('Workspace not found');
        }

        const requesterMember = workspace.members.find(m => m.user.toString() === req.user._id.toString());
        if (!requesterMember || (requesterMember.role !== Role.OWNER && requesterMember.role !== Role.ADMIN)) {
            res.status(403);
            throw new Error('Not authorized to remove members');
        }

        if (workspace.owner.toString() === userId) {
            res.status(400);
            throw new Error('Cannot remove the owner of the workspace');
        }

        const userToRemove = await User.findById(userId);

        workspace.members = workspace.members.filter(m => m.user.toString() !== userId);
        await workspace.save();

        await Activity.create({
            actor: req.user._id,
            action: 'removed member',
            target: userToRemove?.name || 'Unknown User',
            workspace: workspace._id,
        });

        const updatedWorkspace = await Workspace.findById(workspace._id)
            .populate('owner', 'name email')
            .populate('members.user', 'name email');

        res.json(updatedWorkspace);

    } catch (error) {
        next(error);
    }
};

export const deleteWorkspace = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const workspaceId = req.params.id;
        const workspace = await Workspace.findOne({
            _id: workspaceId,
            'members.user': req.user._id,
        });

        if (!workspace) {
            res.status(404);
            throw new Error('Workspace not found');
        }

        // Only OWNER can delete workspace
        const requesterMember = workspace.members.find(m => m.user.toString() === req.user._id.toString());
        if (!requesterMember || requesterMember.role !== Role.OWNER) {
            res.status(403);
            throw new Error('Only the owner can delete the workspace');
        }

        await Workspace.deleteOne({ _id: workspaceId });
        // Optionally clean up documents, tasks, comments, activity...
        
        res.json({ message: 'Workspace deleted successfully' });
    } catch (error) {
        next(error);
    }
};


