import mongoose, { Document, Schema } from 'mongoose';

export enum Role {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
  VIEWER = 'VIEWER',
}

export interface IWorkspaceMember {
  user: mongoose.Types.ObjectId;
  role: Role;
}

export interface IWorkspace extends Document {
  name: string;
  owner: mongoose.Types.ObjectId;
  members: IWorkspaceMember[];
  inviteCode?: string;
  createdAt: Date;
  updatedAt: Date;
}

const workspaceMemberSchema = new Schema<IWorkspaceMember>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: Object.values(Role), default: Role.MEMBER },
}, { _id: false });

const workspaceSchema = new Schema<IWorkspace>(
  {
    name: {
      type: String,
      required: true,
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [workspaceMemberSchema],
    inviteCode: {
      type: String,
      unique: true,
      sparse: true,
    },
  },
  {
    timestamps: true,
  }
);

const Workspace = mongoose.model<IWorkspace>('Workspace', workspaceSchema);

export default Workspace;
