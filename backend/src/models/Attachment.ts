import mongoose, { Schema, Document } from 'mongoose';

export interface IAttachment extends Document {
    workspace: mongoose.Types.ObjectId;
    task?: mongoose.Types.ObjectId; // Optional: could be attached to a doc or message later
    uploadedBy: mongoose.Types.ObjectId;
    originalName: string;
    fileType: string;
    mimeType: string;
    size: number;
    secureUrl: string;
    publicId: string;
    resourceType: string;
    createdAt: Date;
    updatedAt: Date;
}

const AttachmentSchema = new Schema({
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    task: { type: Schema.Types.ObjectId, ref: 'Task' },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    originalName: { type: String, required: true },
    fileType: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    secureUrl: { type: String, required: true },
    publicId: { type: String, required: true },
    resourceType: { type: String, required: true },
}, { timestamps: true });

export default mongoose.model<IAttachment>('Attachment', AttachmentSchema);
