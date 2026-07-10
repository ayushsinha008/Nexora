import mongoose, { Document, Schema } from 'mongoose';

export enum JoinRequestStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
}

export interface IJoinRequest extends Document {
  workspace: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  status: JoinRequestStatus;
  createdAt: Date;
  updatedAt: Date;
}

const joinRequestSchema = new Schema<IJoinRequest>(
  {
    workspace: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(JoinRequestStatus),
      default: JoinRequestStatus.PENDING,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to prevent multiple pending requests from same user to same workspace
joinRequestSchema.index({ workspace: 1, user: 1 }, { unique: true, partialFilterExpression: { status: 'PENDING' } });

const JoinRequest = mongoose.model<IJoinRequest>('JoinRequest', joinRequestSchema);

export default JoinRequest;
