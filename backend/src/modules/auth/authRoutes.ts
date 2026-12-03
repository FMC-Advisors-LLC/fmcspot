import { FastifyInstance } from "fastify";
import crypto from "node:crypto";

// ─── Rate Limiter (in-memory, replace with Redis in prod) ──────────────

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests = 50, windowMs = 60000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count++;
  return true;
}

// ─── Helpers ──────────────────────────────────────────

function validatePassword(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters";
  if (!/[A-Z]/.test(password)) return "Password must contain an uppercase letter";
  if (!/[a-z]/.test(password)) return "Password must contain a lowercase letter";
  if (!/[0-9]/.test(password)) return "Password must contain a number";
  return null;
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = await new Promise<string>((resolve, reject) => {
    crypto.pbkdf2(password, salt, 100000, 64, "sha512", (err, derived) => {
      if (err) reject(err);
      else resolve(derived.toString("hex"));
    });
  });
  return `${salt}:${hash}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  return new Promise((resolve) => {
    crypto.pbkdf2(password, salt, 100000, 64, "sha512", (err, derived) => {
      resolve(!err && derived.toString("hex") === hash);
    });
  });
}

function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

// ─── Routes ──────────────────────────────────────────────

export async function registerAuthRoutes(app: FastifyInstance) {
  // POST /api/auth/register
  app.post("/api/auth/register", async (request: any, reply: any) => {
    const body = request.body as { email: string; password: string; name: string };

    if (!body.email || !body.password || !body.name) {
      return reply.code(400).send({ error: "Email, password, and name are required" });
    }

    // Rate limit register attempts (5 per hour per IP)
    const ip = request.ip;
    if (!checkRateLimit(`register:${ip}`, 5, 3600000)) {
      return reply.code(429).send({ error: "Too many registration attempts. Try again later." });
    }

    // Validate password strength
    const pwError = validatePassword(body.password);
    if (pwError) return reply.code(400).send({ error: pwError });

    // Check if user already exists
    try {
      const existing = await app.prisma.user.findUnique({ where: { email: body.email } });
      if (existing) return reply.code(409).send({ error: "Email already registered" });
    } catch (err: any) {
      console.error("REGISTER DB ERROR:", err.message);
      console.error("REGISTER BODY:", JSON.stringify(body));
      return reply.code(500).send({ error: "Database error during registration" });
    }

    const hashedPassword = await hashPassword(body.password);
    const verifyToken = generateToken();

    const user = await app.prisma.user.create({ data: { email: body.email, password: hashedPassword, name: body.name } });

    // Create verification token (expires in 24h)
    await app.prisma.passwordResetToken.create({
      data: { token: verifyToken, userId: user.id, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    });

    // In production: send verification email here
    // const mailer = new MailService();
    // await mailer.sendVerificationEmail(user.email, verifyToken);

    const token = app.jwt.sign({ sub: user.id, email: user.email }, { expiresIn: "7d" });

    return reply.code(201).send({
      user: { id: user.id, email: user.email, name: user.name, isEmailVerified: false },
      token,
    });
  });

  // POST /api/auth/login
  app.post("/api/auth/login", async (request: any, reply: any) => {
    const body = request.body as { email: string; password: string };

    if (!body.email || !body.password) return reply.code(400).send({ error: "Email and password are required" });

    // Rate limit login attempts (10 per 5 minutes per IP)
    const ip = request.ip;
    if (!checkRateLimit(`login:${ip}`, 10, 300000)) {
      return reply.code(429).send({ error: "Too many login attempts. Try again later." });
    }

    const user = await app.prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !user.password) return reply.code(401).send({ error: "Invalid credentials" });

    const valid = await verifyPassword(body.password, user.password);
    if (!valid) return reply.code(401).send({ error: "Invalid credentials" });

    await app.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const token = app.jwt.sign({ sub: user.id, email: user.email }, { expiresIn: "7d" });

    return reply.send({
      user: { id: user.id, email: user.email, name: user.name, isEmailVerified: user.isEmailVerified },
      token,
    });
  });

  // POST /api/auth/logout
  app.post("/api/auth/logout", async (_request: any, reply: any) => {
    return reply.send({ message: "Logged out" });
  });

  // GET /api/auth/me
  app.get("/api/auth/me", async (request: any, reply: any) => {
    const user = await app.prisma.user.findUnique({
      where: { id: request.user.sub },
      select: { id: true, email: true, name: true, role: true, avatarUrl: true, isEmailVerified: true, createdAt: true },
    });

    if (!user) return reply.code(404).send({ error: "User not found" });
    return reply.send(user);
  });

  // GET /api/auth/verify-email/:token
  app.get("/api/auth/verify-email/:token", async (request: any, reply: any) => {
    const { token } = request.params as { token: string };

    const resetToken = await app.prisma.passwordResetToken.findFirst({
      where: { token, expiresAt: { gt: new Date() } },
    });

    if (!resetToken) return reply.code(400).send({ error: "Invalid or expired verification link" });

    await app.prisma.user.update({ where: { id: resetToken.userId }, data: { isEmailVerified: true } });
    await app.prisma.passwordResetToken.delete({ where: { id: resetToken.id } });

    return reply.send({ message: "Email verified successfully! You can now sign in." });
  });

  // POST /api/auth/resend-verification
  app.post("/api/auth/resend-verification", async (request: any, reply: any) => {
    const { email } = request.body as { email: string };
    const user = await app.prisma.user.findUnique({ where: { email } });
    if (!user || user.isEmailVerified) return reply.send({ message: "Already verified or not found" });

    const token = generateToken();
    await app.prisma.passwordResetToken.create({
      data: { token, userId: user.id, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    });

    return reply.send({ message: "Verification email sent" });
  });

  // POST /api/auth/forgot-password
  app.post("/api/auth/forgot-password", async (request: any, reply: any) => {
    const { email } = request.body as { email: string };
    if (!email) return reply.code(400).send({ error: "Email is required" });

    const user = await app.prisma.user.findUnique({ where: { email } });
    if (!user) return reply.send({ message: "If the email exists, a reset link has been sent" });

    const token = generateToken();
    await app.prisma.passwordResetToken.create({
      data: { token, userId: user.id, expiresAt: new Date(Date.now() + 60 * 60 * 1000) }, // 1 hour
    });

    return reply.send({ message: "If the email exists, a reset link has been sent" });
  });

  // POST /api/auth/reset-password
  app.post("/api/auth/reset-password", async (request: any, reply: any) => {
    const { token, password } = request.body as { token: string; password: string };
    if (!token || !password) return reply.code(400).send({ error: "Token and password are required" });

    const pwError = validatePassword(password);
    if (pwError) return reply.code(400).send({ error: pwError });

    const resetToken = await app.prisma.passwordResetToken.findFirst({
      where: { token, expiresAt: { gt: new Date() } },
    });
    if (!resetToken) return reply.code(400).send({ error: "Invalid or expired token" });

    const hashedPassword = await hashPassword(password);
    await app.prisma.user.update({ where: { id: resetToken.userId }, data: { password: hashedPassword } });
    await app.prisma.passwordResetToken.delete({ where: { id: resetToken.id } });

    return reply.send({ message: "Password reset successfully" });
  });
}
