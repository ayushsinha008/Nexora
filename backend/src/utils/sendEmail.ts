import nodemailer from 'nodemailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport';

const EMAIL_TIMEOUT_MS = 20000;

function buildHtml(message: string) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #E8ECEF; border-radius: 12px;">
      <h2 style="color: #2B44FF;">Nexora Authentication</h2>
      <p style="font-size: 16px; color: #333;">${message}</p>
      <p style="font-size: 12px; color: #888; margin-top: 40px;">If you did not request this, please ignore this email.</p>
    </div>
  `;
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(message)), ms)),
  ]);
}

async function sendViaResend(options: { email: string; subject: string; message: string }) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return false;

  const from = process.env.RESEND_FROM?.trim() || 'Nexora <onboarding@resend.dev>';

  const res = await withTimeout(
    fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [options.email],
        subject: options.subject,
        html: buildHtml(options.message),
      }),
    }),
    EMAIL_TIMEOUT_MS,
    'Resend API timed out'
  );

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Resend failed (${res.status}): ${body}`);
  }

  return true;
}

async function trySmtpSend(smtpOptions: SMTPTransport.Options, mailOptions: nodemailer.SendMailOptions) {
  const transporter = nodemailer.createTransport(smtpOptions);
  await withTimeout(transporter.sendMail(mailOptions), EMAIL_TIMEOUT_MS, 'Email send timed out');
}

function getSmtpProfiles(): SMTPTransport.Options[] {
  const user = (process.env.SMTP_USER || process.env.EMAIL_USER)?.trim();
  const pass = (process.env.SMTP_PASS || process.env.EMAIL_PASS)?.trim().replace(/\s+/g, '');
  const host = process.env.SMTP_HOST?.trim();

  if (!user || !pass) {
    throw new Error('Email credentials not configured');
  }

  const auth = { user, pass };

  if (host) {
    const port = Number(process.env.SMTP_PORT || 587);
    return [{ host, port, secure: port === 465, requireTLS: port === 587, auth,
      connectionTimeout: EMAIL_TIMEOUT_MS, greetingTimeout: EMAIL_TIMEOUT_MS, socketTimeout: EMAIL_TIMEOUT_MS }];
  }

  return [
    { host: 'smtp.gmail.com', port: 587, secure: false, requireTLS: true, auth,
      connectionTimeout: EMAIL_TIMEOUT_MS, greetingTimeout: EMAIL_TIMEOUT_MS, socketTimeout: EMAIL_TIMEOUT_MS,
      tls: { minVersion: 'TLSv1.2' } },
    { host: 'smtp.gmail.com', port: 465, secure: true, auth,
      connectionTimeout: EMAIL_TIMEOUT_MS, greetingTimeout: EMAIL_TIMEOUT_MS, socketTimeout: EMAIL_TIMEOUT_MS,
      tls: { minVersion: 'TLSv1.2' } },
  ];
}

async function sendViaSmtp(options: { email: string; subject: string; message: string }) {
  const fromEmail = (process.env.SMTP_USER || process.env.EMAIL_USER)?.trim();
  if (!fromEmail) throw new Error('EMAIL_USER not configured');

  const mailOptions = {
    from: `Nexora <${fromEmail}>`,
    to: options.email,
    subject: options.subject,
    text: options.message.replace(/<[^>]+>/g, ''),
    html: buildHtml(options.message),
  };

  let lastError: unknown;
  for (const config of getSmtpProfiles()) {
    try {
      await trySmtpSend(config, mailOptions);
      return;
    } catch (err) {
      lastError = err;
      console.error(`SMTP failed (${config.host}:${config.port}):`, err);
    }
  }

  const message = lastError instanceof Error ? lastError.message : 'Unknown SMTP error';
  throw new Error(`SMTP failed: ${message}`);
}

const sendEmail = async (options: { email: string; subject: string; message: string }) => {
  if (process.env.RESEND_API_KEY) {
    const sent = await sendViaResend(options);
    if (sent) return;
  }

  await sendViaSmtp(options);
};

export default sendEmail;
