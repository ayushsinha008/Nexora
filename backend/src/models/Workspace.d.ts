import mongoose, { Document } from 'mongoose';
export declare enum Role {
    OWNER = "OWNER",
    ADMIN = "ADMIN",
    MEMBER = "MEMBER",
    VIEWER = "VIEWER"
}
export interface IWorkspaceMember {
    user: mongoose.Types.ObjectId;
    role: Role;
}
export interface IWorkspace extends Document {
    name: string;
    owner: mongoose.Types.ObjectId;
    members: IWorkspaceMember[];
    createdAt: Date;
    updatedAt: Date;
}
declare const Workspace: mongoose.Model<IWorkspace, {}, {}, {}, mongoose.Document<unknown, {}, IWorkspace, {}, mongoose.DefaultSchemaOptions> & IWorkspace & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IWorkspace>;
export default Workspace;
//# sourceMappingURL=Workspace.d.ts.map