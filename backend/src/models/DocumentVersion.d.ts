import mongoose, { Document } from 'mongoose';
export interface IDocumentVersion extends Document {
    document: mongoose.Types.ObjectId;
    content: string;
    version: number;
    createdBy: mongoose.Types.ObjectId;
    createdAt: Date;
}
declare const DocumentVersion: mongoose.Model<IDocumentVersion, {}, {}, {}, mongoose.Document<unknown, {}, IDocumentVersion, {}, mongoose.DefaultSchemaOptions> & IDocumentVersion & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IDocumentVersion>;
export default DocumentVersion;
//# sourceMappingURL=DocumentVersion.d.ts.map