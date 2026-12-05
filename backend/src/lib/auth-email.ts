/**
 * Auth email utilities — verification and password reset emails
 * 
 * These are simple transactional emails sent during auth flows.
 * For now, we'll use console.log in development.
 * In production, integrate with your email service (SendGrid, Mailgun, etc.)
 */

export async function sendVerificationEmail(email: string, token: string): Promise<void> {
  const verifyUrl = `${process.env.APP_URL || "http://localhost:8080"}/verify-email?token=${token}`;
  
  // In development, just log it
  if (process.env.NODE_ENV !== "production") {
    console.log(`[AUTH EMAIL] Verification email to ${email}`);
    console.log(`[AUTH EMAIL] Verify URL: ${verifyUrl}`);
    return;
  }
  
  // Production: integrate with email service
  // Example with SendGrid:
  // await sendgrid.send({
  //   to: email,
  //   from: "noreply@fmcsport.com",
  //   subject: "Verify your email",
  //   html: `<p>Click <a href="${verifyUrl}">here</a> to verify your email.</p>`
  // });
  
  throw new Error("Email service not configured for production");
}

export async function sendPasswordResetEmail(email: string, token: string): Promise<void> {
  const resetUrl = `${process.env.APP_URL || "http://localhost:8080"}/reset-password?token=${token}`;
  
  // In development, just log it
  if (process.env.NODE_ENV !== "production") {
    console.log(`[AUTH EMAIL] Password reset email to ${email}`);
    console.log(`[AUTH EMAIL] Reset URL: ${resetUrl}`);
    return;
  }
  
  // Production: integrate with email service
  // Example with SendGrid:
  // await sendgrid.send({
  //   to: email,
  //   from: "noreply@fmcsport.com",
  //   subject: "Reset your password",
  //   html: `<p>Click <a href="${resetUrl}">here</a> to reset your password.</p>`
  // });
  
  throw new Error("Email service not configured for production");
}