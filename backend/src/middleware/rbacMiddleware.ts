import { Response, NextFunction } from 'express';
import Workspace, { Role } from '../models/Workspace';
import Task from '../models/Task';
import Document from '../models/Document';
import { AuthRequest } from './authMiddleware';

export const requireWorkspaceRole = (allowedRoles: Role[]) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const workspaceId = req.params?.workspaceId || req.body?.workspaceId || req.params?.id;
      if (!workspaceId) {
        res.status(400);
        throw new Error('Workspace ID required for RBAC check');
      }

      await checkRole(workspaceId, req.user._id, allowedRoles, req, res, next);
    } catch (error) {
      next(error);
    }
  };
};

export const requireEntityRole = (entityModel: any, allowedRoles: Role[], idParam: string = 'id') => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const entityId = req.params?.[idParam] || req.body?.[idParam];
      if (!entityId) {
        res.status(400);
        throw new Error('Entity ID required');
      }

      const entity = await entityModel.findById(entityId);
      if (!entity) {
        res.status(404);
        throw new Error('Entity not found');
      }

      await checkRole(entity.workspace.toString(), req.user._id, allowedRoles, req, res, next);
    } catch (error) {
      next(error);
    }
  };
};

const checkRole = async (workspaceId: string, userId: string, allowedRoles: Role[], req: AuthRequest, res: Response, next: NextFunction) => {
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    res.status(404);
    throw new Error('Workspace not found');
  }

  const member = workspace.members.find(m => m.user.toString() === userId.toString());
  if (!member) {
    res.status(403);
    throw new Error('Not a member of this workspace');
  }

  console.log(`[RBAC] Checking role for user ${userId} in workspace ${workspaceId}. Member role: ${member.role}. Allowed: ${allowedRoles}`);

  if (!allowedRoles.includes(member.role as Role)) {
    console.log(`RBAC BLOCKED: User ${userId} has role ${member.role}, allowed: ${allowedRoles}`);
    res.status(403);
    throw new Error(`Requires one of roles: ${allowedRoles.join(', ')}`);
  }
  
  console.log(`RBAC PASSED: User ${userId} has role ${member.role}`);
  req.workspaceRole = member.role;
  next();
};
