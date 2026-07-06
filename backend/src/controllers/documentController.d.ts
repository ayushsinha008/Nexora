import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
export declare const createDocument: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const getDocuments: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const getDocumentById: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const updateDocument: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const saveDocumentSnapshot: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const getDocumentVersions: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=documentController.d.ts.map