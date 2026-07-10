import { Request, Response, NextFunction } from 'express';
import JoinRequest, { JoinRequestStatus } from '../models/JoinRequest';
import Workspace, { Role } from '../models/Workspace';
import User from '../models/User';
import Activity from '../models/Activity';
import Conversation from '../models/Conversation';
import { AuthRequest } from '../middleware/authMiddleware';
import { createNotification } from '../services/notificationService';

export const requestToJoin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { inviteCode } = req.body;
    if (!inviteCode) {
      res.status(400);
      throw new Error('Invite code is required');
    }

    const workspace = await Workspace.findOne({ inviteCode });
    if (!workspace) {
      res.status(404);
      throw new Error('Invalid invite code or workspace not found');
    }

    if (workspace.members.some(m => m.user.toString() === req.user._id.toString())) {
      res.status(400);
      throw new Error('You are already a member of this workspace');
    }

    const existingRequest = await JoinRequest.findOne({
      workspace: workspace._id,
      user: req.user._id,
      status: JoinRequestStatus.PENDING,
    });

    if (existingRequest) {
      res.status(400);
      throw new Error('You already have a pending request for this workspace');
    }

    const joinRequest = await JoinRequest.create({
      workspace: workspace._id,
      user: req.user._id,
    });

    // Notify admins
    const admins = workspace.members.filter(m => m.role === Role.ADMIN || m.role === Role.OWNER);
    for (const admin of admins) {
      try {
        await createNotification(
          admin.user.toString(),
          'New Join Request',
          `${req.user.name} has requested to join ${workspace.name}`,
          'workspace_invite',
          workspace._id.toString()
        );
      } catch (err) {
        console.error('Failed to create notification for admin:', err);
      }
    }

    res.status(201).json({ message: 'Join request sent successfully', joinRequest });
  } catch (error) {
    next(error);
  }
};

export const getWorkspaceRequests = async (req: AuthRequest, res: Response, next: NextFunction) => {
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

    const requesterMember = workspace.members.find(m => m.user.toString() === req.user._id.toString());
    if (!requesterMember || (requesterMember.role !== Role.OWNER && requesterMember.role !== Role.ADMIN)) {
      res.status(403);
      throw new Error('Not authorized to view join requests');
    }

    const requests = await JoinRequest.find({
      workspace: workspaceId,
      status: JoinRequestStatus.PENDING,
    }).populate('user', 'name email avatar');

    res.json(requests);
  } catch (error) {
    next(error);
  }
};

export const acceptRequest = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { requestId } = req.params;
    const joinRequest = await JoinRequest.findById(requestId).populate('workspace');

    if (!joinRequest || joinRequest.status !== JoinRequestStatus.PENDING) {
      res.status(404);
      throw new Error('Join request not found or already processed');
    }

    const workspace = await Workspace.findOne({
      _id: joinRequest.workspace,
      'members.user': req.user._id,
    });

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found');
    }

    const requesterMember = workspace.members.find(m => m.user.toString() === req.user._id.toString());
    if (!requesterMember || (requesterMember.role !== Role.OWNER && requesterMember.role !== Role.ADMIN)) {
      res.status(403);
      throw new Error('Not authorized to accept requests');
    }

    if (!workspace.members.some(m => m.user.toString() === joinRequest.user.toString())) {
      workspace.members.push({ user: joinRequest.user as any, role: Role.MEMBER });
      await workspace.save();

      // Sync user to the default project conversation
      const projectConversations = await Conversation.find({ workspace: workspace._id, type: 'project' });
      for (const conv of projectConversations) {
        if (!conv.participants.includes(joinRequest.user as any)) {
          conv.participants.push(joinRequest.user as any);
          await conv.save();
        }
      }
    }

    joinRequest.status = JoinRequestStatus.ACCEPTED;
    await joinRequest.save();

    await Activity.create({
      actor: joinRequest.user,
      action: 'joined project via code',
      target: workspace.name,
      workspace: workspace._id,
    });

    await createNotification(
      joinRequest.user.toString(),
      'Join Request Accepted',
      `Your request to join ${workspace.name} was accepted`,
      'workspace_invite_accepted',
      workspace._id.toString()
    );

    res.json({ message: 'Request accepted successfully' });
  } catch (error) {
    next(error);
  }
};

export const rejectRequest = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { requestId } = req.params;
    const joinRequest = await JoinRequest.findById(requestId);

    if (!joinRequest || joinRequest.status !== JoinRequestStatus.PENDING) {
      res.status(404);
      throw new Error('Join request not found or already processed');
    }

    const workspace = await Workspace.findOne({
      _id: joinRequest.workspace,
      'members.user': req.user._id,
    });

    if (!workspace) {
      res.status(404);
      throw new Error('Workspace not found');
    }

    const requesterMember = workspace.members.find(m => m.user.toString() === req.user._id.toString());
    if (!requesterMember || (requesterMember.role !== Role.OWNER && requesterMember.role !== Role.ADMIN)) {
      res.status(403);
      throw new Error('Not authorized to reject requests');
    }

    joinRequest.status = JoinRequestStatus.REJECTED;
    await joinRequest.save();

    res.json({ message: 'Request rejected successfully' });
  } catch (error) {
    next(error);
  }
};
