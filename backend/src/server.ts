import Fastify, { FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import crypto from "node:crypto";
import { createServer } from "node:http";
import { Server as IoServer } from "socket.io";

// Module entry points
import { registerContactsRoutes } from "./modules/contacts/contactRoutes.js";
import { registerCompaniesRoutes } from "./modules/companies/companyRoutes.js";
import { registerDealsRoutes } from "./modules/deals/dealRoutes.js";
import { registerPipelinesRoutes } from "./modules/pipelines/pipelineRoutes.js";
import { registerTasksRoutes } from "./modules/tasks/taskRoutes.js";
import { registerNotesRoutes } from "./modules/notes/notesRoutes.js";
import { registerActivitiesRoutes } from "./modules/activities/activityRoutes.js";
import { registerTicketsRoutes } from "./modules/tickets/ticketRoutes.js";
import { registerCampaignsRoutes } from "./modules/campaigns/campaignRoutes.js";
import { registerAuthRoutes } from "./modules/auth/authRoutes.js";
import { registerFilesRoutes } from "./modules/files/filesRoutes.js";
import { registerEmailRoutes } from "./modules/email/emailRoutes.js";
import { registerAIRoutes } from "./modules/ai/aiRoutes.js";
import { registerSearchRoutes } from "./modules/search/searchRoutes.js";
import { registerBulkRoutes } from "./modules/bulk/bulkRoutes.js";
import { registerExportImportRoutes } from "./modules/export-import/exportImportRoutes.js";
import { registerDashboardRoutes } from "./modules/dashboard/dashboardRoutes.js";
import multipart from "@fastify/multipart";

// Prisma client
import { prisma } from "./lib/prisma.js";

const app = Fastify({ logger: process.env.NODE_ENV === "development" });
const httpServer = createServer(app.server);

// Allowed browser origins. The frontend proxies /api, so in the normal
// deployment the browser only ever talks to one origin — but the WebSocket and
// any direct API call still need an explicit allow-list.
const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGINS?.split(",").map((o) => o.trim()).filter(Boolean) || [
    "http://localhost:3001",
    "http://localhost:8080",
    "http://localhost:8081",
    "https://fmcs-mac-mini.tail5a2e6b.ts.net:8081",
    "http://fmcs-mac-mini.tail5a2e6b.ts.net:8081",
  ]
);

const io = new IoServer(httpServer, {
  cors: { origin: ALLOWED_ORIGINS, methods: ["GET", "POST"] },
});

// Attach Prisma to Fastify instance
app.decorate("prisma", prisma);

// ─── Security Plugins ──────────────────────────────────────

async function registerPlugins() {
  // CORS — explicit allow-list, never a wildcard.
  await app.register(cors, {
    origin: ALLOWED_ORIGINS,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  });

  // CSRF protection (disabled for dev — enable in production with @fastify/cookie)
  app.addHook("onRequest", async (request, reply) => {
    if (request.method === "OPTIONS") return;
    if (request.url?.startsWith("/health")) return;
  });

  // CSP headers — prevent XSS
  app.addHook("onRequest", async (_request, reply) => {
    reply.header("Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' ws:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
    reply.header("X-Content-Type-Options", "nosniff");
    reply.header("X-Frame-Options", "DENY");
    reply.header("X-XSS-Protection", "1; mode=block");
    reply.header("Referrer-Policy", "strict-origin-when-cross-origin");
  });

  // Rate limiting (disabled for dev — enable with Redis in production)

  await app.register(jwt, {
    secret: process.env.JWT_SECRET || "fallback-secret-change-in-production",
    sign: { expiresIn: "7d" },
  });

  await app.register(swagger, {
    openapi: {
      info: { title: "FMCSpot API", description: "Full-Stack CRM Platform (HubSpot Alternative)", version: "0.1.0" },
    },
  });

  await app.register(swaggerUi, { routePrefix: "/docs" });

  // Multipart uploads for file attachments. The limit here is a hard cap on the
  // request body; the route also enforces a per-file limit.
  await app.register(multipart, {
    limits: { fileSize: 25 * 1024 * 1024, files: 1 },
  });

  // OAuth is handled directly in authRoutes.ts (manual flow, no plugin)
}

// ─── Routes ──────────────────────────────────────────────

async function registerRoutes() {
  // Auth routes (public)
  await registerAuthRoutes(app);

  // Protected CRM routes
  app.addHook("onRequest", async (request, reply) => {
    if (request.url === "/health" || request.url?.startsWith("/docs")) return;
    // Skip JWT for public auth endpoints
    if (request.url?.startsWith("/api/auth/register") || request.url?.startsWith("/api/auth/login") || request.url?.startsWith("/api/auth/reset-password") || request.url?.startsWith("/api/auth/forgot-password") || request.url?.startsWith("/api/auth/verify-email") || request.url?.startsWith("/api/auth/google") || request.url?.startsWith("/api/auth/github")) return;
    try {
      await request.jwtVerify();
    } catch {
      reply.code(401).send({ error: "Unauthorized" });
    }
  });

  // Catch-all error handler to log the exact stack
  app.setErrorHandler((error, request, reply) => {
    console.error("ERROR:", error.message);
    console.error("PATH:", request.url);
    console.error("METHOD:", request.method);
    console.error("STACK:", error.stack);
    if (reply.statusCode < 400) reply.code(500);
    reply.send({ error: error.message });
  });

  await registerContactsRoutes(app);
  await registerCompaniesRoutes(app);
  await registerDealsRoutes(app);
  await registerPipelinesRoutes(app);
  await registerTasksRoutes(app);
  await registerNotesRoutes(app);
  await registerActivitiesRoutes(app);
  await registerTicketsRoutes(app);
  await registerCampaignsRoutes(app);
  await registerFilesRoutes(app);
  await registerEmailRoutes(app);
  await registerAIRoutes(app);
  await registerSearchRoutes(app);
  await registerBulkRoutes(app);
  await registerExportImportRoutes(app);
  await registerDashboardRoutes(app);

  app.get("/health", async () => ({ status: "ok", timestamp: new Date().toISOString() }));
}

// ─── Socket.IO ──────────────────────────────────────────

io.on("connection", (socket) => {
  console.log(`Socket connected: ${socket.id}`);
  socket.on("disconnect", () => console.log(`Socket disconnected: ${socket.id}`));
});

// ─── Start ──────────────────────────────────────────────

const PORT = process.env.PORT || 3000;

async function start() {
  await registerPlugins();
  await registerRoutes();
  // Bind to 0.0.0.0 so other containers on the Docker network can reach it.
  await app.listen({ port: Number(PORT), host: process.env.HOST || "0.0.0.0" });
  console.log(`FMCSpot API running on http://0.0.0.0:${PORT}`);
}

start().catch(console.error);

export { io };
