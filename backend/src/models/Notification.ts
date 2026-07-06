import mongoose, { Document, Schema } from 'mongoose';

export interface INotification extends Document {
  user: mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: string;
  read: boolean;
  workspace?: mongoose.Types.ObjectId;
  document?: mongoose.Types.ObjectId;
  task?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, required: true },
    read: { type: Boolean, default: false },
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' },
    document: { type: Schema.Types.ObjectId, ref: 'Document' },
    task: { type: Schema.Types.ObjectId, ref: 'Task' }
  },
  { timestamps: true }
);

const Notification = mongoose.model<INotification>('Notification', notificationSchema);

export default Notification;
