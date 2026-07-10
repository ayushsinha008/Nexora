import { Response, NextFunction } from 'express';
import Workspace, { Role } from '../models/Workspace';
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

const checkRole = async (
  workspaceId: string,
  userId: string,
  allowedRoles: Role[],
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const workspace = await Workspace.findById(workspaceId);

  if (!workspace) {
    res.status(404);
    throw new Error('Workspace not found');
  }

  const member = workspace.members.find((m) => m.user.toString() === userId.toString());

  if (!member) {
    res.status(403);
    throw new Error('You are not a member of this workspace');
  }

  if (!allowedRoles.includes(member.role)) {
    res.status(403);
    throw new Error('You do not have permission to perform this action');
  }

  req.workspaceRole = member.role;
  next();
};
