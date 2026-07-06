import mongoose, { Schema, Document } from 'mongoose';

export interface IEvent extends Document {
    workspace: mongoose.Types.ObjectId;
    title: string;
    description?: string;
    startTime: Date;
    endTime: Date;
    createdBy: mongoose.Types.ObjectId;
    attendees: mongoose.Types.ObjectId[];
    createdAt: Date;
    updatedAt: Date;
}

const EventSchema = new Schema({
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    title: { type: String, required: true },
    description: { type: String },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    attendees: [{ type: Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

export default mongoose.model<IEvent>('Event', EventSchema);
