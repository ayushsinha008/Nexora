import express from 'express';
import { createDocument, getDocuments, getDocumentById, updateDocument, saveDocumentSnapshot, getDocumentVersions, deleteDocument } from '../controllers/documentController';
import { protect } from '../middleware/authMiddleware';
import { requireWorkspaceRole, requireEntityRole } from '../middleware/rbacMiddleware';
import { Role } from '../models/Workspace';
import Document from '../models/Document';

const router = express.Router();

router.use(protect);

router.route('/').post(requireWorkspaceRole([Role.OWNER, Role.ADMIN, Role.MEMBER]), createDocument);
router.route('/workspace/:workspaceId').get(requireWorkspaceRole([Role.OWNER, Role.ADMIN, Role.MEMBER, Role.VIEWER]), getDocuments);
router.route('/:id').get(requireEntityRole(Document, [Role.OWNER, Role.ADMIN, Role.MEMBER, Role.VIEWER]), getDocumentById).put(requireEntityRole(Document, [Role.OWNER, Role.ADMIN, Role.MEMBER]), updateDocument).delete(requireEntityRole(Document, [Role.OWNER, Role.ADMIN, Role.MEMBER]), deleteDocument);
router.route('/:id/snapshots').post(requireEntityRole(Document, [Role.OWNER, Role.ADMIN, Role.MEMBER]), saveDocumentSnapshot).get(requireEntityRole(Document, [Role.OWNER, Role.ADMIN, Role.MEMBER, Role.VIEWER]), getDocumentVersions);

export default router;
