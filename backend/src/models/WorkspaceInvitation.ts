import mongoose, { Document, Schema } from 'mongoose';
import { Role } from './Workspace';

export enum InvitationStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  DECLINED = 'DECLINED',
  CANCELLED = 'CANCELLED',
}

export interface IWorkspaceInvitation extends Document {
  workspace: mongoose.Types.ObjectId;
  invitedUser: mongoose.Types.ObjectId;
  invitedEmail: string;
  invitedBy: mongoose.Types.ObjectId;
  role: Role;
  status: InvitationStatus;
  createdAt: Date;
  updatedAt: Date;
  respondedAt?: Date;
}

const workspaceInvitationSchema = new Schema<IWorkspaceInvitation>(
  {
    workspace: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    invitedUser: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    invitedEmail: {
      type: String,
      required: true,
    },
    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: Object.values(Role),
      default: Role.MEMBER,
    },
    status: {
      type: String,
      enum: Object.values(InvitationStatus),
      default: InvitationStatus.PENDING,
    },
    respondedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate pending invitations for the same user in the same workspace
workspaceInvitationSchema.index({ workspace: 1, invitedUser: 1, status: 1 });

const WorkspaceInvitation = mongoose.model<IWorkspaceInvitation>('WorkspaceInvitation', workspaceInvitationSchema);

export default WorkspaceInvitation;
