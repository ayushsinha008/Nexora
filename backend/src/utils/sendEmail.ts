import nodemailer from 'nodemailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport';

const EMAIL_TIMEOUT_MS = 20000;

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(message)), ms)),
  ]);
}

function buildMailOptions(user: string, options: { email: string; subject: string; message: string }) {
  return {
    from: `Nexora <${user}>`,
    to: options.email,
    subject: options.subject,
    text: options.message.replace(/<[^>]+>/g, ''),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #E8ECEF; border-radius: 12px;">
        <h2 style="color: #2B44FF;">Nexora Authentication</h2>
        <p style="font-size: 16px; color: #333;">${options.message}</p>
        <p style="font-size: 12px; color: #888; margin-top: 40px;">If you did not request this, please ignore this email.</p>
      </div>
    `,
  };
}

async function trySmtpSend(smtpOptions: SMTPTransport.Options, mailOptions: nodemailer.SendMailOptions) {
  const transporter = nodemailer.createTransport(smtpOptions);
  await withTimeout(transporter.sendMail(mailOptions), EMAIL_TIMEOUT_MS, 'Email send timed out');
}

const sendEmail = async (options: { email: string; subject: string; message: string }) => {
  const user = process.env.EMAIL_USER?.trim();
  const pass = process.env.EMAIL_PASS?.trim().replace(/\s+/g, '');

  if (!user || !pass) {
    throw new Error('Email service is not configured on the server (EMAIL_USER / EMAIL_PASS).');
  }

  const mailOptions = buildMailOptions(user, options);
  const auth = { user, pass };

  const smtpConfigs: SMTPTransport.Options[] = [
    {
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      requireTLS: true,
      auth,
      connectionTimeout: EMAIL_TIMEOUT_MS,
      greetingTimeout: EMAIL_TIMEOUT_MS,
      socketTimeout: EMAIL_TIMEOUT_MS,
      tls: { minVersion: 'TLSv1.2' },
    },
    {
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth,
      connectionTimeout: EMAIL_TIMEOUT_MS,
      greetingTimeout: EMAIL_TIMEOUT_MS,
      socketTimeout: EMAIL_TIMEOUT_MS,
      tls: { minVersion: 'TLSv1.2' },
    },
  ];

  let lastError: unknown;
  for (const config of smtpConfigs) {
    try {
      await trySmtpSend(config, mailOptions);
      return;
    } catch (err) {
      lastError = err;
      console.error(`SMTP failed on port ${config.port}:`, err);
    }
  }

  const message =
    lastError instanceof Error ? lastError.message : 'Unknown SMTP error';
  throw new Error(`Gmail SMTP failed: ${message}`);
};

export default sendEmail;
