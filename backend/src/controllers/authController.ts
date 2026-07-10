import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import User from '../models/User';
import generateToken from '../utils/generateToken';
import { AuthRequest } from '../middleware/authMiddleware';
import sendEmail from '../utils/sendEmail';
import crypto from 'crypto';

const generateOtp = () => crypto.randomInt(100000, 999999).toString();

export const registerUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password } = req.body;

    const userExists = await User.findOne({ email });

    if (userExists && userExists.isVerified) {
      res.status(400);
      throw new Error('User already exists');
    }

    const otp = generateOtp();
    const otpExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let user;
    if (userExists && !userExists.isVerified) {
       userExists.name = name;
       userExists.password = hashedPassword;
       userExists.otp = otp;
       userExists.otpExpiry = otpExpiry;
       userExists.otpAttempts = 0;
       user = await userExists.save();
    } else {
       user = await User.create({
         name,
         email,
         password: hashedPassword,
         isVerified: false,
         otp,
         otpExpiry,
         otpAttempts: 0,
       });
    }

    if (user) {
      try {
        await sendEmail({
          email: user.email,
          subject: 'Nexora - Verify Your Account',
          message: `Your One-Time Password (OTP) for Nexora registration is: <br><br><span style="font-size: 24px; font-weight: bold; letter-spacing: 2px;">${otp}</span><br><br>This code is valid for 15 minutes.`
        });
        res.status(200).json({ message: 'OTP sent to email', email: user.email });
      } catch (err) {
        console.error('Registration email failed:', err);
        if (process.env.OTP_FALLBACK === 'true') {
          return res.status(200).json({
            message: 'OTP generated (email unavailable on server)',
            email: user.email,
            otp,
          });
        }
        res.status(500);
        throw new Error('Email could not be sent. Add RESEND_API_KEY on Render or set OTP_FALLBACK=true for demo.');
      }
    } else {
      res.status(400);
      throw new Error('Invalid user data');
    }
  } catch (error) {
    next(error);
  }
};

export const verifyOTP = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, otp } = req.body;
    
    const user = await User.findOne({ email });
    if (!user) {
       res.status(404);
       throw new Error('User not found');
    }
    
    if (user.isVerified) {
       res.status(400);
       throw new Error('User already verified');
    }

    if ((user.otpAttempts || 0) >= 5) {
       res.status(429);
       throw new Error('Too many failed OTP attempts. Please register again to get a new OTP.');
    }
    
    if (user.otp !== otp || (user.otpExpiry && user.otpExpiry < new Date())) {
       user.otpAttempts = (user.otpAttempts || 0) + 1;
       await user.save();
       res.status(400);
       throw new Error(`Invalid or expired OTP. ${5 - user.otpAttempts} attempts remaining.`);
    }
    
    user.isVerified = true;
    user.otp = undefined;
    user.otpExpiry = undefined;
    user.otpAttempts = 0;
    await user.save();
    
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      token: generateToken(user._id.toString()),
    });
  } catch (error) {
    next(error);
  }
};

export const loginUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (user && (await bcrypt.compare(password, user.password as string))) {
      if (!user.isVerified) {
         res.status(401);
         throw new Error('Please verify your email address before logging in');
      }
      
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        token: generateToken(user._id.toString()),
      });
    } else {
      res.status(401);
      throw new Error('Invalid email or password');
    }
  } catch (error) {
    next(error);
  }
};

export const getCurrentUser = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (user) {
      res.json(user);
    } else {
      res.status(404);
      throw new Error('User not found');
    }
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    user.name = req.body.name || user.name;
    
    if (req.body.password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(req.body.password, salt);
    }

    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      avatar: updatedUser.avatar,
      token: generateToken(updatedUser._id.toString()),
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    const otp = generateOtp();
    user.otp = otp;
    user.otpExpiry = new Date(Date.now() + 15 * 60 * 1000);
    user.otpAttempts = 0;
    await user.save();

    try {
      await sendEmail({
        email: user.email,
        subject: 'Nexora - Password Reset',
        message: `Your One-Time Password (OTP) for password reset is: <br><br><span style="font-size: 24px; font-weight: bold; letter-spacing: 2px;">${otp}</span><br><br>This code is valid for 15 minutes.`
      });
      res.status(200).json({ message: 'OTP sent to email' });
    } catch (err) {
      user.otp = undefined;
      user.otpExpiry = undefined;
      await user.save();
      res.status(500);
      throw new Error('Email could not be sent');
    }
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, otp, newPassword } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if ((user.otpAttempts || 0) >= 5) {
      res.status(429);
      throw new Error('Too many failed OTP attempts. Please request a new OTP.');
    }

    if (user.otp !== otp || (user.otpExpiry && user.otpExpiry < new Date())) {
      user.otpAttempts = (user.otpAttempts || 0) + 1;
      await user.save();
      res.status(400);
      throw new Error(`Invalid or expired OTP. ${5 - user.otpAttempts} attempts remaining.`);
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.otp = undefined;
    user.otpExpiry = undefined;
    user.otpAttempts = 0;
    await user.save();

    res.status(200).json({ message: 'Password reset successful' });
  } catch (error) {
    next(error);
  }
};
