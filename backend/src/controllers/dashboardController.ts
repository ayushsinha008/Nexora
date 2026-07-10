import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Workspace from '../models/Workspace';
import Task from '../models/Task';
import Document from '../models/Document';
import Activity from '../models/Activity';
import JoinRequest from '../models/JoinRequest';

export const getHomeDashboard = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user._id;

    const workspaces = await Workspace.find({ 'members.user': userId });
    const workspaceIds = workspaces.map((w) => w._id);

    const myTasks = await Task.find({
      workspace: { $in: workspaceIds },
      assignee: userId,
      status: { $ne: 'DONE' as any },
    } as any)
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('workspace', 'name');

    const recentTasks = await Task.find({ workspace: { $in: workspaceIds } })
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate('workspace', 'name');

    const recentDocuments = await Document.find({ workspace: { $in: workspaceIds } })
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate('workspace', 'name');

    const totalWorkspaces = workspaces.length;
    const totalTasksAssigned = await Task.countDocuments({ workspace: { $in: workspaceIds }, assignee: userId });
    const totalTasksCompleted = await Task.countDocuments({
      workspace: { $in: workspaceIds },
      assignee: userId,
      status: 'DONE' as any,
    } as any);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const completedToday = await Task.countDocuments({
      workspace: { $in: workspaceIds },
      status: 'DONE' as any,
      updatedAt: { $gte: today },
    } as any);

    const overdue = await Task.countDocuments({
      workspace: { $in: workspaceIds },
      status: { $ne: 'DONE' as any },
      dueDate: { $lt: new Date() },
    } as any);

    res.json({
      stats: {
        totalWorkspaces,
        totalTasksAssigned,
        totalTasksCompleted,
      },
      pulse: {
        completedToday,
        overdue,
        activeProjects: totalWorkspaces,
      },
      myTasks,
      recentTasks,
      recentDocuments,
      workspaces: workspaces.slice(0, 5),
    });
  } catch (error: any) {
    console.error('Home Dashboard Error:', error);
    res.status(500).json({ message: 'Server error fetching home dashboard' });
  }
};

export const getWorkspaceDashboard = async (req: AuthRequest, res: Response) => {
  try {
    const workspaceId = req.params.id;

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({ message: 'Workspace not found' });
    }

    const tasks = await Task.find({ workspace: workspaceId });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const stats = {
      totalTasks: tasks.length,
      todo: tasks.filter((t) => t.status === 'TODO').length,
      inProgress: tasks.filter((t) => t.status === 'IN_PROGRESS').length,
      inReview: tasks.filter((t) => t.status === 'REVIEW').length,
      done: tasks.filter((t) => t.status === 'DONE').length,
    };

    const pulse = {
      completedToday: tasks.filter((t) => t.status === 'DONE' && new Date(t.updatedAt) >= today).length,
      overdue: tasks.filter((t) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'DONE').length,
      activeTasks: tasks.filter((t) => t.status !== 'DONE').length,
      memberCount: workspace.members.length,
      pendingJoinRequests: await JoinRequest.countDocuments({ workspace: workspaceId, status: 'PENDING' as any } as any),
    };

    const recentDocuments = await Document.find({ workspace: workspaceId }).sort({ updatedAt: -1 }).limit(5);

    const recentTasks = await Task.find({ workspace: workspaceId })
      .sort({ updatedAt: -1 })
      .limit(5)
      .populate('assignee', 'name avatar');

    const recentActivity = await Activity.find({ workspace: workspaceId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('actor', 'name avatar');

    res.json({
      stats,
      pulse,
      recentTasks,
      recentDocuments,
      recentActivity,
    });
  } catch (error) {
    console.error('Workspace Dashboard Error:', error);
    res.status(500).json({ message: 'Server error fetching workspace dashboard' });
  }
};
