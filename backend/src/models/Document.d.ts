import mongoose, { Document as MongooseDocument } from 'mongoose';
export interface IDocument extends MongooseDocument {
    title: string;
    content: string;
    workspace: mongoose.Types.ObjectId;
    createdBy: mongoose.Types.ObjectId;
    version: number;
    createdAt: Date;
    updatedAt: Date;
}
declare const Document: mongoose.Model<IDocument, {}, {}, {}, mongoose.Document<unknown, {}, IDocument, {}, mongoose.DefaultSchemaOptions> & IDocument & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IDocument>;
export default Document;
//# sourceMappingURL=Document.d.ts.map