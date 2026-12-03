import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { createServer } from "node:http";
import { Server as IoServer } from "socket.io";

// Module entry points (to be implemented)
import { registerContactsRoutes } from "./modules/contacts/contactRoutes.js";
import { registerCompaniesRoutes } from "./modules/companies/companyRoutes.js";
import { registerDealsRoutes } from "./modules/deals/dealRoutes.js";
import { registerPipelinesRoutes } from "./modules/pipelines/pipelineRoutes.js";
import { registerTasksRoutes } from "./modules/tasks/taskRoutes.js";
import { registerAuthRoutes } from "./modules/auth/authRoutes.js";

const app = Fastify({ logger: true });
const httpServer = createServer(app.server);
const io = new IoServer(httpServer, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

// ─── Plugins ─────────────────────────────────────────────

async function registerPlugins() {
  await app.register(cors, { origin: true });
  await app.register(jwt, {
    secret: process.env.JWT_SECRET || "fallback-secret-change-me",
    sign: { expiresIn: "7d" },
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: "FMCSpot API",
        description: "Full-Stack CRM Platform (HubSpot Alternative)",
        version: "0.1.0",
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: "/docs",
    static: true,
  });
}

// ─── Routes ──────────────────────────────────────────────

async function registerRoutes() {
  // Auth routes (public)
  await registerAuthRoutes(app);

  // Protected CRM routes
  const protected = app; // all routes below are protected via hook

  await registerContactsRoutes(protected);
  await registerCompaniesRoutes(protected);
  await registerDealsRoutes(protected);
  await registerPipelinesRoutes(protected);
  await registerTasksRoutes(protected);

  // Health check
  app.get("/health", async () => ({ status: "ok", timestamp: new Date().toISOString() }));
}

// ─── Auth Hook ──────────────────────────────────────────

app.addHook("onRequest", async (request, reply) => {
  // Skip auth for health check and docs
  if (request.url === "/health" || request.url?.startsWith("/docs")) return;
  try {
    await request.jwtVerify();
  } catch {
    reply.code(401).send({ error: "Unauthorized" });
  }
});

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
  await app.listen({ port: Number(PORT), host: "0.0.0.0" });
  console.log(`FMCSpot API running on http://localhost:${PORT}`);
}

start().catch(console.error);

export { io };
