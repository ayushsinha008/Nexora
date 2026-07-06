"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const exportController_1 = require("../controllers/exportController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = express_1.default.Router();
router.route('/workspace/:workspaceId/tasks').get(authMiddleware_1.protect, exportController_1.exportTasks);
router.route('/document/:documentId').get(authMiddleware_1.protect, exportController_1.exportDocument);
exports.default = router;
//# sourceMappingURL=exportRoutes.js.map