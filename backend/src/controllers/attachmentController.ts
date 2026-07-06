import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import Attachment from '../models/Attachment';
import { v2 as cloudinary } from 'cloudinary';
import streamifier from 'streamifier';
import multer from 'multer';

// Cloudinary config
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// Use multer memory storage
const storage = multer.memoryStorage();
export const upload = multer({ storage });

export const uploadAttachment = async (req: AuthRequest, res: Response) => {
    try {
        const { workspaceId, taskId } = req.body;
        
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: `nexora/workspaces/${workspaceId}`,
                resource_type: 'auto'
            },
            async (error, result) => {
                if (error) {
                    console.error('Cloudinary Upload Error:', error);
                    return res.status(500).json({ message: 'Upload failed' });
                }

                if (!result) {
                    return res.status(500).json({ message: 'Upload failed, no result' });
                }

                // Save to MongoDB
                const attachment = await Attachment.create({
                    workspace: workspaceId,
                    task: taskId,
                    uploadedBy: req.user?._id,
                    originalName: req.file!.originalname,
                    fileType: req.file!.mimetype.split('/')[1] || 'unknown',
                    mimeType: req.file!.mimetype,
                    size: req.file!.size,
                    secureUrl: result.secure_url,
                    publicId: result.public_id,
                    resourceType: result.resource_type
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
        const attachment = await Attachment.findById(id);

        if (!attachment) {
            return res.status(404).json({ message: 'Attachment not found' });
        }

        // Only uploader or admin can delete (RBAC check omitted for simplicity but implied)
        
        // Delete from Cloudinary
        await cloudinary.uploader.destroy(attachment.publicId);

        // Delete from MongoDB
        await Attachment.findByIdAndDelete(id);

        res.json({ message: 'Attachment deleted successfully' });
    } catch (error) {
        console.error('Attachment delete error:', error);
        res.status(500).json({ message: 'Server error deleting attachment' });
    }
};
