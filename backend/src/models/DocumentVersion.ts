import mongoose, { Document, Schema } from 'mongoose';

export interface IDocumentVersion extends Document {
  document: mongoose.Types.ObjectId;
  content: string;
  version: number;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const documentVersionSchema = new Schema<IDocumentVersion>(
  {
    document: {
      type: Schema.Types.ObjectId,
      ref: 'Document',
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    version: {
      type: Number,
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const DocumentVersion = mongoose.model<IDocumentVersion>('DocumentVersion', documentVersionSchema);

export default DocumentVersion;
