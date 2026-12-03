import { FastifyInstance } from "fastify";
import crypto from "node:crypto";

// ─── Auth DTOs ──────────────────────────────────────────

interface RegisterInput {
  email: string;
  password: string;
  name: string;
}

interface LoginInput {
  email: string;
  password: string;
}

// ─── Helpers ────────────────────────────────────────────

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

// ─── Routes ──────────────────────────────────────────────

export async function registerAuthRoutes(app: FastifyInstance) {
  // POST /api/auth/register
  app.post("/api/auth/register", async (request: any, reply: any) => {
    const body = request.body as RegisterInput;

    if (!body.email || !body.password || !body.name) {
      return reply.code(400).send({ error: "Email, password, and name are required" });
    }

    // Check if user already exists
    const existing = await app.prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      return reply.code(409).send({ error: "Email already registered" });
    }

    const hashedPassword = await hashPassword(body.password);
    const user = await app.prisma.user.create({
      data: {
        email: body.email,
        password: hashedPassword,
        name: body.name,
      },
    });

    // Generate token
    const token = app.jwt.sign({ sub: user.id, email: user.email }, { expiresIn: "7d" });

    return reply.code(201).send({
      user: { id: user.id, email: user.email, name: user.name },
      token,
    });
  });

  // POST /api/auth/login
  app.post("/api/auth/login", async (request: any, reply: any) => {
    const body = request.body as LoginInput;

    if (!body.email || !body.password) {
      return reply.code(400).send({ error: "Email and password are required" });
    }

    const user = await app.prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !user.password) {
      return reply.code(401).send({ error: "Invalid credentials" });
    }

    const valid = await verifyPassword(body.password, user.password);
    if (!valid) {
      return reply.code(401).send({ error: "Invalid credentials" });
    }

    // Update last login
    await app.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = app.jwt.sign({ sub: user.id, email: user.email }, { expiresIn: "7d" });

    return reply.send({
      user: { id: user.id, email: user.email, name: user.name },
      token,
    });
  });

  // POST /api/auth/logout
  app.post("/api/auth/logout", async (request: any, reply: any) => {
    return reply.send({ message: "Logged out" });
  });

  // GET /api/auth/me
  app.get("/api/auth/me", async (request: any, reply: any) => {
    const user = await app.prisma.user.findUnique({
      where: { id: request.user.sub },
      select: { id: true, email: true, name: true, role: true, avatarUrl: true, createdAt: true },
    });

    if (!user) return reply.code(404).send({ error: "User not found" });
    return reply.send(user);
  });
}
