import mongoose, { Document, Schema } from 'mongoose';

export interface IActivity extends Document {
  actor: mongoose.Types.ObjectId;
  action: string;
  target: string;
  workspace: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    actor: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String, // e.g., "created document", "moved task"
      required: true,
    },
    target: {
      type: String, // e.g., "Product Specs", "Fix Login Bug"
      required: true,
    },
    workspace: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const Activity = mongoose.model<IActivity>('Activity', activitySchema);

export default Activity;
