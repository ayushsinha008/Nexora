import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Attachment from '../models/Attachment';
import Task from '../models/Task';
import { v2 as cloudinary } from 'cloudinary';
import streamifier from 'streamifier';
import { getWorkspaceMembership, canAccessTask, canAccessAttachment } from '../utils/workspaceAuth';
import { uploadMiddleware } from '../utils/multerConfig';

export const upload = uploadMiddleware;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const uploadAttachment = async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId, taskId } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const workspace = await getWorkspaceMembership(workspaceId, req.user._id);
    if (!workspace) {
      return res.status(403).json({ message: 'Not authorized to upload to this workspace' });
    }

    if (taskId) {
      const task = await Task.findOne({ _id: taskId, workspace: workspaceId });
      if (!task) {
        return res.status(400).json({ message: 'Invalid task for this workspace' });
      }
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `nexora/workspaces/${workspaceId}`,
        resource_type: req.file.mimetype.startsWith('image/') ? 'image' : 'raw',
      },
      async (error, result) => {
        if (error || !result) {
          return res.status(500).json({ message: 'Upload failed' });
        }

        const attachment = await Attachment.create({
          workspace: workspaceId,
          task: taskId,
          uploadedBy: req.user._id,
          originalName: req.file!.originalname,
          fileType: req.file!.mimetype.split('/')[1] || 'unknown',
          mimeType: req.file!.mimetype,
          size: req.file!.size,
          secureUrl: result.secure_url,
          publicId: result.public_id,
          resourceType: result.resource_type,
        });

        res.status(201).json(attachment);
      }
    );

    streamifier.createReadStream(req.file.buffer).pipe(uploadStream);
  } catch (error) {
    console.error('Attachment upload error:', error);
    res.status(500).json({ message: 'Server error during upload' });
  }
};

export const getAttachments = async (req: AuthRequest, res: Response) => {
  try {
    const { taskId } = req.params;
    const taskIdStr = String(taskId);

    const allowed = await canAccessTask(taskIdStr, req.user._id);
    if (!allowed) {
      return res.status(403).json({ message: 'Not authorized to view these attachments' });
    }

    const attachments = await Attachment.find({ task: taskId })
      .populate('uploadedBy', 'name avatar')
      .sort({ createdAt: -1 });
    res.json(attachments);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching attachments' });
  }
};

export const deleteAttachment = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const idStr = String(id);
    const attachment = await Attachment.findById(idStr);

    if (!attachment) {
      return res.status(404).json({ message: 'Attachment not found' });
    }

    const allowed = await canAccessAttachment(idStr, req.user._id);
    if (!allowed) {
      return res.status(403).json({ message: 'Not authorized to delete this attachment' });
    }

    const isOwner = attachment.uploadedBy.toString() === req.user._id.toString();
    const workspace = await getWorkspaceMembership(attachment.workspace.toString(), req.user._id);
    const member = workspace?.members.find((m) => m.user.toString() === req.user._id.toString());
    const isAdmin = member?.role === 'OWNER' || member?.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to delete this attachment' });
    }

    await cloudinary.uploader.destroy(attachment.publicId);
    await Attachment.findByIdAndDelete(id);

    res.json({ message: 'Attachment deleted successfully' });
  } catch (error) {
    console.error('Attachment delete error:', error);
    res.status(500).json({ message: 'Server error deleting attachment' });
  }
};
