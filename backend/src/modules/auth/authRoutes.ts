import { FastifyInstance } from "fastify";
import crypto from "node:crypto";
import { sendVerificationEmail, sendPasswordResetEmail } from "../../lib/auth-email.js";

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
      data: { token: verifyToken, userId: user.id, type: "email_verification", expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    });

    // Send verification email (dev mode logs to console)
    await sendVerificationEmail(user.email, verifyToken);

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

  // PUT /api/auth/me — update the signed-in user's own profile
  app.put("/api/auth/me", async (request: any, reply: any) => {
    const body = request.body as { name?: string; avatarUrl?: string };
    const data: Record<string, any> = {};
    if (typeof body?.name === "string" && body.name.trim()) data.name = body.name.trim();
    if (typeof body?.avatarUrl === "string") data.avatarUrl = body.avatarUrl || null;

    if (Object.keys(data).length === 0) {
      return reply.code(400).send({ error: "No updatable fields provided" });
    }

    const user = await app.prisma.user.update({
      where: { id: request.user.sub },
      data,
      select: { id: true, email: true, name: true, role: true, avatarUrl: true, isEmailVerified: true, createdAt: true },
    });
    return reply.send(user);
  });

  // GET /api/auth/verification-status — check if an email is verified (public endpoint)
  app.get("/api/auth/verification-status", async (request: any, reply: any) => {
    const { email } = request.query as { email: string };
    if (!email) return reply.code(400).send({ error: "Email query parameter required" });

    const user = await app.prisma.user.findUnique({ where: { email }, select: { isEmailVerified: true } });
    return reply.send({ isEmailVerified: user?.isEmailVerified ?? false });
  });

  // GET /api/auth/verify-email/:token
  app.get("/api/auth/verify-email/:token", async (request: any, reply: any) => {
    const { token } = request.params as { token: string };

    const resetToken = await app.prisma.passwordResetToken.findFirst({
      where: { token, type: "email_verification", expiresAt: { gt: new Date() } },
    });

    if (!resetToken) return reply.code(401).send({ error: "Invalid or expired verification link" });

    // Verification tokens live in PasswordResetToken (type: "email_verification"),
    // so clearing a column on User is neither needed nor possible.
    await app.prisma.user.update({ where: { id: resetToken.userId }, data: { isEmailVerified: true } });
    await app.prisma.passwordResetToken.delete({ where: { id: resetToken.id } });

    return reply.code(200).send({ message: "Email verified successfully! You can now sign in." });
  });

  // POST /api/auth/resend-verification
  app.post("/api/auth/resend-verification", async (request: any, reply: any) => {
    const { email } = request.body as { email: string };
    const user = await app.prisma.user.findUnique({ where: { email } });
    if (!user || user.isEmailVerified) return reply.code(400).send({ error: "Already verified or not found" });

    const token = generateToken();
    await app.prisma.passwordResetToken.create({
      data: { token, userId: user.id, type: "email_verification", expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    });

    await sendVerificationEmail(user.email, token);

    return reply.code(200).send({ message: "Verification email sent" });
  });

  // POST /api/auth/forgot-password
  app.post("/api/auth/forgot-password", async (request: any, reply: any) => {
    const { email } = request.body as { email: string };
    if (!email) return reply.code(400).send({ error: "Email is required" });

    const user = await app.prisma.user.findUnique({ where: { email } });
    // Always return 200 for security — don't reveal whether the email exists
    if (!user) return reply.code(200).send({ message: "If the email exists, a reset link has been sent" });

    const token = generateToken();
    await app.prisma.passwordResetToken.create({
      data: { token, userId: user.id, type: "password_reset", expiresAt: new Date(Date.now() + 60 * 60 * 1000) }, // 1 hour
    });

    await sendPasswordResetEmail(user.email, token);

    return reply.code(200).send({ message: "If the email exists, a reset link has been sent" });
  });

  // POST /api/auth/reset-password
  app.post("/api/auth/reset-password", async (request: any, reply: any) => {
    const { token, password } = request.body as { token: string; password: string };
    if (!token || !password) return reply.code(400).send({ error: "Token and password are required" });

    const pwError = validatePassword(password);
    if (pwError) return reply.code(400).send({ error: pwError });

    const resetToken = await app.prisma.passwordResetToken.findFirst({
      where: { token, type: "password_reset", expiresAt: { gt: new Date() } },
    });
    if (!resetToken) return reply.code(401).send({ error: "Invalid or expired token" });

    const hashedPassword = await hashPassword(password);
    await app.prisma.user.update({ where: { id: resetToken.userId }, data: { password: hashedPassword } });
    await app.prisma.passwordResetToken.delete({ where: { id: resetToken.id } });

    return reply.code(200).send({ message: "Password reset successfully" });
  });

  // ─── Google OAuth (manual flow) ────────────────────────

  // GET /api/auth/google — Redirect to Google OAuth consent page
  app.get("/api/auth/google", async (_request: any, reply: any) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      return reply.code(503).send({ error: "Google OAuth not configured" });
    }
    const redirectUri = `${process.env.APP_URL || "http://localhost:8080"}/api/auth/google/callback`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "email profile",
      access_type: "online",
    });
    return reply.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  });

  // GET /api/auth/google/callback — Handle Google OAuth callback
  app.get("/api/auth/google/callback", async (request: any, reply: any) => {
    const { code } = request.query as { code: string };
    if (!code) return reply.code(400).send({ error: "Missing authorization code" });

    try {
      const clientId = process.env.GOOGLE_CLIENT_ID!;
      const clientSecret = process.env.GOOGLE_CLIENT_SECRET!;
      const redirectUri = `${process.env.APP_URL || "http://localhost:8080"}/api/auth/google/callback`;

      // Exchange code for token
      const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }).toString(),
      });
      if (!tokenResp.ok) return reply.code(500).send({ error: "Google token exchange failed" });
      const tokenData = (await tokenResp.json()) as { access_token: string };

      // Get user info
      const userInfoResp = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      if (!userInfoResp.ok) return reply.code(500).send({ error: "Failed to get user info from Google" });
      const userInfo = (await userInfoResp.json()) as { id: string; email: string; name: string };

      let user = await app.prisma.user.findUnique({ where: { email: userInfo.email } });
      if (!user) {
        user = await app.prisma.user.create({ data: { email: userInfo.email, name: userInfo.name || "", isEmailVerified: true } });
      } else if (!user.password) {
        await app.prisma.session.create({
          data: { userId: user.id, token: generateToken(), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), provider: "google", providerId: userInfo.id, accessToken: tokenData.access_token },
        });
      }

      await app.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
      const jwtToken = app.jwt.sign({ sub: user.id, email: user.email }, { expiresIn: "7d" });

      return reply.redirect(`/?oauth=success&token=${jwtToken}`);
    } catch (err: any) {
      console.error("GOOGLE OAUTH ERROR:", err.message);
      return reply.code(500).send({ error: "Google OAuth failed" });
    }
  });

  // ─── GitHub OAuth (manual flow) ────────────────────────

  // GET /api/auth/github — Redirect to GitHub OAuth consent page
  app.get("/api/auth/github", async (_request: any, reply: any) => {
    const clientId = process.env.GITHUB_CLIENT_ID;
    if (!clientId) {
      return reply.code(503).send({ error: "GitHub OAuth not configured" });
    }
    const redirectUri = `${process.env.APP_URL || "http://localhost:8080"}/api/auth/github/callback`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: "read:user user:email",
    });
    return reply.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
  });

  // GET /api/auth/github/callback — Handle GitHub OAuth callback
  app.get("/api/auth/github/callback", async (request: any, reply: any) => {
    const { code } = request.query as { code: string };
    if (!code) return reply.code(400).send({ error: "Missing authorization code" });

    try {
      const clientId = process.env.GITHUB_CLIENT_ID!;
      const clientSecret = process.env.GITHUB_CLIENT_SECRET!;
      const redirectUri = `${process.env.APP_URL || "http://localhost:8080"}/api/auth/github/callback`;

      // Exchange code for token
      const tokenResp = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
        }),
      });
      const tokenText = await tokenResp.text();
      console.log("GITHUB TOKEN RESPONSE:", tokenResp.status, tokenText);
      if (!tokenResp.ok) return reply.code(500).send({ error: "GitHub token exchange failed", details: tokenText });
      const tokenData = JSON.parse(tokenText) as { access_token: string };

      // Get user info
      const userInfoResp = await fetch("https://api.github.com/user", {
        headers: { Authorization: `Bearer ${tokenData.access_token}`, Accept: "application/json" },
      });
      const userInfoText = await userInfoResp.text();
      console.log("GITHUB USER INFO RESPONSE:", userInfoResp.status, userInfoText);
      if (!userInfoResp.ok) return reply.code(500).send({ error: "Failed to get user info from GitHub", details: userInfoText });
      const userInfo = JSON.parse(userInfoText) as { id: number; email: string | null; login: string; name?: string };

      // GitHub may require a separate call for primary email
      let email = userInfo.email;
      if (!email) {
        const emailResp = await fetch("https://api.github.com/user/emails", {
          headers: { Authorization: `Bearer ${tokenData.access_token}`, Accept: "application/json" },
        });
        if (emailResp.ok) {
          const emails: Array<{ email: string; primary: boolean }> = await emailResp.json();
          email = emails.find((e) => e.primary)?.email ?? emails[0]?.email;
        }
      }

      if (!email) return reply.code(400).send({ error: "No email available from GitHub" });

      let user = await app.prisma.user.findUnique({ where: { email } });
      const providerId = String(userInfo.id);
      if (!user) {
        user = await app.prisma.user.create({ data: { email, name: userInfo.name || userInfo.login, isEmailVerified: true } });
      } else if (!user.password) {
        await app.prisma.session.create({
          data: { userId: user.id, token: generateToken(), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), provider: "github", providerId, accessToken: tokenData.access_token },
        });
      }

      await app.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
      const jwtToken = app.jwt.sign({ sub: user.id, email: user.email }, { expiresIn: "7d" });

      return reply.redirect(`/?oauth=success&token=${jwtToken}`);
    } catch (err: any) {
      console.error("GITHUB OAUTH ERROR:", err.message, err.cause);
      return reply.code(500).send({ error: "GitHub OAuth failed", details: err.message });
    }
  });

  // ─── User Management (RBAC) ─────────────────────────────────────────────

  // GET /api/users — list all users with roles
  app.get("/api/users", async (request: any, reply: any) => {
    try {
      const users = await app.prisma.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      });

      return reply.send({ data: users });
    } catch (err: any) {
      console.error("GET /api/users error:", err);
      return reply.code(500).send({ error: "Failed to fetch users" });
    }
  });

  // PUT /api/users/:id/role — update user role (admin only)
  app.put("/api/users/:id/role", async (request: any, reply: any) => {
    try {
      const { id } = request.params;
      const { role } = request.body;
      
      // For now, allow any authenticated user to change roles
      // TODO: Add proper auth middleware later
      const validRoles = ["super_admin", "admin", "user", "read_only"];
      if (!validRoles.includes(role)) {
        return reply.code(400).send({ error: "Invalid role" });
      }

      // Update user role
      const updatedUser = await app.prisma.user.update({
        where: { id },
        data: { role },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        },
      });

      return reply.send({ data: updatedUser });
    } catch (err: any) {
      console.error("PUT /api/users/:id/role error:", err);
      return reply.code(500).send({ error: "Failed to update role" });
    }
  });

  // GET /api/permissions — list available permissions
  app.get("/api/permissions", async (request: any, reply: any) => {
    const permissions = {
      users: ["view", "create", "edit", "delete"],
      contacts: ["view", "create", "edit", "delete"],
      companies: ["view", "create", "edit", "delete"],
      deals: ["view", "create", "edit", "delete"],
      settings: ["view", "edit"],
      billing: ["view", "edit"],
      reports: ["view"],
    };

    return reply.send({ data: permissions });
  });
}
