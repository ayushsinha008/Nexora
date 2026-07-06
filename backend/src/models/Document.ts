import mongoose, { Document as MongooseDocument, Schema } from 'mongoose';

export interface IDocument extends MongooseDocument {
  title: string;
  content: string; // JSON string from TipTap or raw text
  workspace: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const documentSchema = new Schema<IDocument>(
  {
    title: {
      type: String,
      required: true,
      default: 'Untitled Document',
    },
    content: {
      type: String,
      default: '',
    },
    workspace: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    version: {
      type: Number,
      default: 1,
    }
  },
  {
    timestamps: true,
  }
);

const Document = mongoose.model<IDocument>('Document', documentSchema);

export default Document;
