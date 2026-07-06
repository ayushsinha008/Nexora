import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
export declare const addComment: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const getComments: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=commentController.d.ts.map