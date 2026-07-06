import mongoose, { Schema, Document } from 'mongoose';

export interface ISubtask extends Document {
    task: mongoose.Types.ObjectId;
    workspace: mongoose.Types.ObjectId;
    title: string;
    completed: boolean;
    assignee?: mongoose.Types.ObjectId;
    dueDate?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const SubtaskSchema = new Schema({
    task: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    title: { type: String, required: true },
    completed: { type: Boolean, default: false },
    assignee: { type: Schema.Types.ObjectId, ref: 'User' },
    dueDate: { type: Date }
}, { timestamps: true });

export default mongoose.model<ISubtask>('Subtask', SubtaskSchema);
