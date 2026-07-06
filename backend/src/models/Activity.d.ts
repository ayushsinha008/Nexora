import mongoose, { Document } from 'mongoose';
export interface IActivity extends Document {
    actor: mongoose.Types.ObjectId;
    action: string;
    target: string;
    workspace: mongoose.Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}
declare const Activity: mongoose.Model<IActivity, {}, {}, {}, mongoose.Document<unknown, {}, IActivity, {}, mongoose.DefaultSchemaOptions> & IActivity & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IActivity>;
export default Activity;
//# sourceMappingURL=Activity.d.ts.map