import mongoose, { Schema, Document } from 'mongoose';

export interface IConversation extends Document {
    workspace: mongoose.Types.ObjectId;
    type: 'project' | 'direct';
    participants: mongoose.Types.ObjectId[];
    name?: string; // Optional name for project channels
    lastMessageAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const ConversationSchema = new Schema({
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    type: { type: String, enum: ['project', 'direct'], required: true },
    participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    name: { type: String },
    lastMessageAt: { type: Date }
}, { timestamps: true });

export default mongoose.model<IConversation>('Conversation', ConversationSchema);
