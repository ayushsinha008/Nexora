import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
export declare const exportTasks: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const exportDocument: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=exportController.d.ts.map