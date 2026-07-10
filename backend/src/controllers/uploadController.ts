import { Request, Response } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import streamifier from 'streamifier';
import User from '../models/User';
import { AuthRequest } from '../middleware/authMiddleware';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const uploadFile = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const isImage = req.file.mimetype.startsWith('image/');
    const resourceType = isImage ? 'image' : 'raw';

    const stream = cloudinary.uploader.upload_stream(
      { resource_type: resourceType },
      (error, result) => {
        if (result) {
          res.status(200).json({
            url: result.secure_url,
            resource_type: isImage ? 'image' : 'raw',
            name: req.file?.originalname,
            mimeType: req.file?.mimetype,
          });
        } else {
          res.status(500).json({ message: 'Cloudinary upload failed', error });
        }
      }
    );

    streamifier.createReadStream(req.file.buffer).pipe(stream);
  } catch (error) {
    res.status(500).json({ message: 'Error uploading file' });
  }
};

export const updateAvatar = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image uploaded' });
    }

    const stream = cloudinary.uploader.upload_stream(
      { resource_type: 'image', folder: 'avatars' },
      async (error, result) => {
        if (result) {
          const user = await User.findById(req.user._id);
          if (user) {
            user.avatar = result.secure_url;
            await user.save();
            res.status(200).json({ avatar: user.avatar });
          } else {
            res.status(404).json({ message: 'User not found' });
          }
        } else {
          res.status(500).json({ message: 'Cloudinary upload failed', error });
        }
      }
    );

    streamifier.createReadStream(req.file.buffer).pipe(stream);
  } catch (error) {
    res.status(500).json({ message: 'Error updating avatar' });
  }
};
