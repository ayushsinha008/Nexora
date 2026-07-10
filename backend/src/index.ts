import http from 'http';
import app from './app';
import { connectDB } from './config/db';
import { connectRedis } from './config/redis';
import { initializeSocket } from './socket/socketManager';

const PORT = process.env.PORT || 5000;

const requiredEnv = ['MONGODB_URI', 'JWT_SECRET'];
for (const key of requiredEnv) {
  if (!process.env[key]) {
    console.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_URL) {
  console.warn('Warning: CLIENT_URL is not set. Set it to your Vercel frontend URL for CORS.');
}

if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
  console.warn('Warning: EMAIL_USER / EMAIL_PASS not set. OTP emails will fail.');
}

const server = http.createServer(app);

// Initialize Socket.io
initializeSocket(server);

connectDB().then(async () => {
  await connectRedis();
  server.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
});
