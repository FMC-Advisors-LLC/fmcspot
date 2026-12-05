import { FastifyInstance } from "fastify";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function registerBulkRoutes(app: FastifyInstance) {
  // POST /api/bulk/contacts/update — Bulk update contacts
  app.post("/api/bulk/contacts/update", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { ids, updates } = request.body as {
        ids: string[];
        updates: Record<string, any>;
      };

      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return reply.code(400).send({ error: "ids array is required" });
      }

      const result = await prisma.contact.updateMany({
        where: {
          id: { in: ids },
          userId,
        },
        data: updates,
      });

      return reply.send({
        success: true,
        updated: result.count,
        message: `Updated ${result.count} contacts`,
      });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Bulk update failed" });
    }
  });

  // POST /api/bulk/contacts/delete — Bulk delete contacts
  app.post("/api/bulk/contacts/delete", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { ids } = request.body as { ids: string[] };

      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return reply.code(400).send({ error: "ids array is required" });
      }

      const result = await prisma.contact.deleteMany({
        where: {
          id: { in: ids },
          userId,
        },
      });

      return reply.send({
        success: true,
        deleted: result.count,
        message: `Deleted ${result.count} contacts`,
      });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Bulk delete failed" });
    }
  });

  // POST /api/bulk/companies/update — Bulk update companies
  app.post("/api/bulk/companies/update", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { ids, updates } = request.body as {
        ids: string[];
        updates: Record<string, any>;
      };

      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return reply.code(400).send({ error: "ids array is required" });
      }

      const result = await prisma.company.updateMany({
        where: {
          id: { in: ids },
          userId,
        },
        data: updates,
      });

      return reply.send({
        success: true,
        updated: result.count,
        message: `Updated ${result.count} companies`,
      });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Bulk update failed" });
    }
  });

  // POST /api/bulk/companies/delete — Bulk delete companies
  app.post("/api/bulk/companies/delete", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { ids } = request.body as { ids: string[] };

      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return reply.code(400).send({ error: "ids array is required" });
      }

      const result = await prisma.company.deleteMany({
        where: {
          id: { in: ids },
          userId,
        },
      });

      return reply.send({
        success: true,
        deleted: result.count,
        message: `Deleted ${result.count} companies`,
      });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Bulk delete failed" });
    }
  });

  // POST /api/bulk/deals/update — Bulk update deals
  app.post("/api/bulk/deals/update", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { ids, updates } = request.body as {
        ids: string[];
        updates: Record<string, any>;
      };

      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return reply.code(400).send({ error: "ids array is required" });
      }

      const result = await prisma.deal.updateMany({
        where: {
          id: { in: ids },
          userId,
        },
        data: updates,
      });

      return reply.send({
        success: true,
        updated: result.count,
        message: `Updated ${result.count} deals`,
      });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Bulk update failed" });
    }
  });

  // POST /api/bulk/deals/delete — Bulk delete deals
  app.post("/api/bulk/deals/delete", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { ids } = request.body as { ids: string[] };

      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return reply.code(400).send({ error: "ids array is required" });
      }

      const result = await prisma.deal.deleteMany({
        where: {
          id: { in: ids },
          userId,
        },
      });

      return reply.send({
        success: true,
        deleted: result.count,
        message: `Deleted ${result.count} deals`,
      });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Bulk delete failed" });
    }
  });

  // POST /api/bulk/tasks/update — Bulk update tasks
  app.post("/api/bulk/tasks/update", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { ids, updates } = request.body as {
        ids: string[];
        updates: Record<string, any>;
      };

      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return reply.code(400).send({ error: "ids array is required" });
      }

      const result = await prisma.task.updateMany({
        where: {
          id: { in: ids },
          userId,
        },
        data: updates,
      });

      return reply.send({
        success: true,
        updated: result.count,
        message: `Updated ${result.count} tasks`,
      });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Bulk update failed" });
    }
  });

  // POST /api/bulk/tasks/delete — Bulk delete tasks
  app.post("/api/bulk/tasks/delete", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { ids } = request.body as { ids: string[] };

      if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return reply.code(400).send({ error: "ids array is required" });
      }

      const result = await prisma.task.deleteMany({
        where: {
          id: { in: ids },
          userId,
        },
      });

      return reply.send({
        success: true,
        deleted: result.count,
        message: `Deleted ${result.count} tasks`,
      });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Bulk delete failed" });
    }
  });
}