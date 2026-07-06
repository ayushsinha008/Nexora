import mongoose, { Document as MongooseDocument } from 'mongoose';
export declare enum TaskColumn {
    TODO = "TODO",
    IN_PROGRESS = "IN_PROGRESS",
    REVIEW = "REVIEW",
    DONE = "DONE"
}
export declare enum TaskPriority {
    LOW = "LOW",
    MEDIUM = "MEDIUM",
    HIGH = "HIGH",
    URGENT = "URGENT"
}
export interface ITask extends MongooseDocument {
    title: string;
    description?: string;
    status: TaskColumn;
    priority: TaskPriority;
    dueDate?: Date;
    assignee?: mongoose.Types.ObjectId;
    workspace: mongoose.Types.ObjectId;
    createdBy: mongoose.Types.ObjectId;
    order: number;
    createdAt: Date;
    updatedAt: Date;
}
declare const Task: mongoose.Model<ITask, {}, {}, {}, mongoose.Document<unknown, {}, ITask, {}, mongoose.DefaultSchemaOptions> & ITask & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ITask>;
export default Task;
//# sourceMappingURL=Task.d.ts.map