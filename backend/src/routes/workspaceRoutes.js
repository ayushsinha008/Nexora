"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const workspaceController_1 = require("../controllers/workspaceController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = express_1.default.Router();
router.route('/').post(authMiddleware_1.protect, workspaceController_1.createWorkspace).get(authMiddleware_1.protect, workspaceController_1.getWorkspaces);
router.route('/:id').get(authMiddleware_1.protect, workspaceController_1.getWorkspaceById);
router.route('/:id/members').post(authMiddleware_1.protect, workspaceController_1.addMember);
router.route('/:id/members/:userId').delete(authMiddleware_1.protect, workspaceController_1.removeMember);
exports.default = router;
//# sourceMappingURL=workspaceRoutes.js.map