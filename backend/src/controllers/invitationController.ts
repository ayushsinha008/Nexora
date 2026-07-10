import { Request, Response, NextFunction } from 'express';
import WorkspaceInvitation, { InvitationStatus } from '../models/WorkspaceInvitation';
import Workspace, { Role } from '../models/Workspace';
import User from '../models/User';
import Activity from '../models/Activity';
import Conversation from '../models/Conversation';
import { AuthRequest } from '../middleware/authMiddleware';
import { createNotification } from '../services/notificationService';

// Create invitation (inviter)
export const createInvitation = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const workspaceId = req.params.workspaceId as string;
    const { email, role } = req.body;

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
      throw new Error('Not authorized to invite members');
    }

    if (role === Role.OWNER && requesterMember.role !== Role.OWNER) {
      res.status(403);
      throw new Error('Only the owner can invite other owners');
    }

    const userToInvite = await User.findOne({ email });
    if (!userToInvite) {
      res.status(404);
      throw new Error('User to invite not found. Must be a registered Nexora user.');
    }

    if (userToInvite._id.toString() === req.user._id.toString()) {
      res.status(400);
      throw new Error('Cannot invite yourself');
    }

    if (workspace.members.some(m => m.user.toString() === userToInvite._id.toString())) {
      res.status(400);
      throw new Error('User is already in the workspace');
    }

    const existingInvitation = await WorkspaceInvitation.findOne({
      workspace: workspaceId,
      invitedUser: userToInvite._id,
      status: InvitationStatus.PENDING,
    });

    if (existingInvitation) {
      res.status(400);
      throw new Error('User already has a pending invitation to this workspace');
    }

    const invitation = await WorkspaceInvitation.create({
      workspace: workspaceId,
      invitedUser: userToInvite._id,
      invitedEmail: email,
      invitedBy: req.user._id,
      role: role || Role.MEMBER,
    });

    await Activity.create({
      actor: req.user._id,
      action: 'sent invitation',
      target: userToInvite.name,
      workspace: workspace._id,
    });

    await createNotification(
      userToInvite._id.toString(),
      'New Project Invitation',
      `${req.user.name} invited you to join ${workspace.name} as ${role || Role.MEMBER}`,
      'workspace_invite',
      workspace._id.toString()
    );

    res.status(201).json(invitation);
  } catch (error) {
    next(error);
  }
};

// Get current user's invitations
export const getMyInvitations = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const invitations = await WorkspaceInvitation.find({
      invitedUser: req.user._id,
      status: InvitationStatus.PENDING,
    })
      .populate('workspace', 'name')
      .populate('invitedBy', 'name email avatar');

    res.json(invitations);
  } catch (error) {
    next(error);
  }
};

// Accept invitation (invitee)
export const acceptInvitation = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const invitationId = req.params.invitationId as string;
    const invitation = await WorkspaceInvitation.findOne({
      _id: invitationId,
      invitedUser: req.user._id,
      status: InvitationStatus.PENDING,
    });

    if (!invitation) {
      res.status(404);
      throw new Error('Invitation not found or already processed');
    }

    const workspace = await Workspace.findById(invitation.workspace);
    if (!workspace) {
      res.status(404);
      throw new Error('Workspace no longer exists');
    }

    if (!workspace.members.some(m => m.user.toString() === req.user._id.toString())) {
      workspace.members.push({ user: req.user._id as any, role: invitation.role });
      await workspace.save();

      // Sync user to the default project conversations
      const projectConversations = await Conversation.find({ workspace: workspace._id, type: 'project' });
      for (const conv of projectConversations) {
        if (!conv.participants.includes(req.user._id as any)) {
          conv.participants.push(req.user._id as any);
          await conv.save();
        }
      }
    }

    invitation.status = InvitationStatus.ACCEPTED;
    invitation.respondedAt = new Date();
    await invitation.save();

    try {
      await Activity.create({
        actor: req.user._id,
        action: 'joined project',
        target: workspace.name,
        workspace: workspace._id,
      });
    } catch (err) {
      console.error('Activity creation failed:', err);
    }

    try {
      await createNotification(
        invitation.invitedBy.toString(),
        'Invitation Accepted',
        `${req.user.name} accepted your invitation to join ${workspace.name}`,
        'workspace_invite_accepted',
        workspace._id.toString()
      );
    } catch (err) {
      console.error('Notification creation failed:', err);
    }

    res.json({ message: 'Invitation accepted', workspace });
  } catch (error) {
    next(error);
  }
};

// Decline invitation (invitee)
export const declineInvitation = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const invitationId = req.params.invitationId as string;
    const invitation = await WorkspaceInvitation.findOne({
      _id: invitationId,
      invitedUser: req.user._id,
      status: InvitationStatus.PENDING,
    });

    if (!invitation) {
      res.status(404);
      throw new Error('Invitation not found or already processed');
    }

    invitation.status = InvitationStatus.DECLINED;
    invitation.respondedAt = new Date();
    await invitation.save();

    res.json({ message: 'Invitation declined' });
  } catch (error) {
    next(error);
  }
};

// Cancel invitation (inviter)
export const cancelInvitation = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const invitationId = req.params.invitationId as string;
    const invitation = await WorkspaceInvitation.findOne({
      _id: invitationId,
      status: InvitationStatus.PENDING,
    });

    if (!invitation) {
      res.status(404);
      throw new Error('Invitation not found or already processed');
    }

    const workspace = await Workspace.findOne({
      _id: invitation.workspace,
      'members.user': req.user._id,
    });

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found');
    }

    const requesterMember = workspace.members.find(m => m.user.toString() === req.user._id.toString());
    if (!requesterMember || (requesterMember.role !== Role.OWNER && requesterMember.role !== Role.ADMIN)) {
      res.status(403);
      throw new Error('Not authorized to cancel invitations');
    }

    invitation.status = InvitationStatus.CANCELLED;
    invitation.respondedAt = new Date();
    await invitation.save();

    res.json({ message: 'Invitation cancelled' });
  } catch (error) {
    next(error);
  }
};
