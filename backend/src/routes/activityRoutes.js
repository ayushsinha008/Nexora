"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const activityController_1 = require("../controllers/activityController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = express_1.default.Router();
router.route('/workspace/:workspaceId').get(authMiddleware_1.protect, activityController_1.getWorkspaceActivity);
exports.default = router;
//# sourceMappingURL=activityRoutes.js.map