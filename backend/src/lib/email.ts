import nodemailer from "nodemailer";

// ─── Transport setup ──────────────────────────────────────

function getTransport() {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM;

  // Dev mode: if SMTP env vars are missing, use a console transport (no crash)
  if (!host || !user || !pass || !from) {
    return {
      sendMail: async (mail: any) => {
        console.log(`[Email] Would send to ${mail.to}: ${mail.subject}`);
        console.log(`[Email] HTML body preview: ${(mail.html as string)?.slice(0, 200)}`);
        return { messageId: "dev-console" };
      },
    };
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

const transporter = getTransport();

// ─── Public helpers ──────────────────────────────────────

/** Send a raw email */
export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  await transporter.sendMail({
    from: process.env.SMTP_FROM || "noreply@fmcsport.com",
    to,
    subject,
    html,
  });
}

/** Send an email verification link */
export async function sendVerificationEmail(to: string, token: string): Promise<void> {
  const baseUrl = process.env.FRONTEND_URL || "http://localhost:8080";
  const verifyUrl = `${baseUrl}/verify-email?token=${token}`;

  await sendEmail(
    to,
    "Verify your FMCSpot email",
    `
      <h2>Verify your email</h2>
      <p>Click the link below to verify your email address:</p>
      <p><a href="${verifyUrl}">${verifyUrl}</a></p>
      <p>This link expires in 24 hours.</p>
    `.trim()
  );
}

/** Send a password reset link */
export async function sendPasswordResetEmail(to: string, token: string): Promise<void> {
  const baseUrl = process.env.FRONTEND_URL || "http://localhost:8080";
  const resetUrl = `${baseUrl}/reset-password?token=${token}`;

  await sendEmail(
    to,
    "Reset your FMCSpot password",
    `
      <h2>Reset your password</h2>
      <p>Click the link below to reset your password:</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      <p>This link expires in 1 hour.</p>
    `.trim()
  );
}
