import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
export declare const createWorkspace: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const getWorkspaces: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const getWorkspaceById: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const addMember: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const removeMember: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=workspaceController.d.ts.map