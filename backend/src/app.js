"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const dotenv_1 = __importDefault(require("dotenv"));
const errorMiddleware_1 = require("./middleware/errorMiddleware");
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const workspaceRoutes_1 = __importDefault(require("./routes/workspaceRoutes"));
const documentRoutes_1 = __importDefault(require("./routes/documentRoutes"));
const taskRoutes_1 = __importDefault(require("./routes/taskRoutes"));
const commentRoutes_1 = __importDefault(require("./routes/commentRoutes"));
const activityRoutes_1 = __importDefault(require("./routes/activityRoutes"));
const exportRoutes_1 = __importDefault(require("./routes/exportRoutes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
app.use((0, cors_1.default)({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true
}));
app.use((0, helmet_1.default)());
app.use(express_1.default.json());
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'Nexora API' });
});
app.use('/api/auth', authRoutes_1.default);
app.use('/api/workspaces', workspaceRoutes_1.default);
app.use('/api/documents', documentRoutes_1.default);
app.use('/api/tasks', taskRoutes_1.default);
app.use('/api/comments', commentRoutes_1.default);
app.use('/api/activity', activityRoutes_1.default);
app.use('/api/export', exportRoutes_1.default);
app.use(errorMiddleware_1.notFound);
app.use(errorMiddleware_1.errorHandler);
exports.default = app;
//# sourceMappingURL=app.js.map