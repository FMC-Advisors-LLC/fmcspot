import { FastifyInstance } from "fastify";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function registerDashboardRoutes(app: FastifyInstance) {
  // GET /api/dashboard/stats — Get dashboard statistics
  app.get("/api/dashboard/stats", async (request: any, reply: any) => {
    try {
      // Note: Contact, Company, and Task models do not have userId field
      // So we query all records without filtering by user
      
      const [
        totalContacts,
        totalCompanies,
        totalDeals,
        totalTasks,
        completedTasks,
        overdueTasks,
      ] = await Promise.all([
        prisma.contact.count(),
        prisma.company.count(),
        prisma.deal.count(),
        prisma.task.count(),
        prisma.task.count({
          where: { status: "completed" },
        }),
        prisma.task.count({
          where: {
            dueDate: { lt: new Date() },
            status: { not: "completed" },
          },
        }),
      ]);

      // Calculate total deal value
      const deals = await prisma.deal.findMany({
        select: { amount: true },
      });

      const totalDealValue = deals.reduce((sum, deal) => sum + Number(deal.amount || 0), 0);

      return reply.send({
        contacts: totalContacts,
        companies: totalCompanies,
        deals: {
          total: totalDeals,
          totalValue: totalDealValue,
        },
        tasks: {
          total: totalTasks,
          completed: completedTasks,
          overdue: overdueTasks,
        },
      });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to get dashboard stats" });
    }
  });

  // GET /api/dashboard/activity — Get recent activity feed
  app.get("/api/dashboard/activity", async (request: any, reply: any) => {
    try {
      const limit = parseInt(request.query.limit as string) || 20;

      // Get recent contacts, companies, deals, and tasks
      const [recentContacts, recentCompanies, recentDeals, recentTasks] = await Promise.all([
        prisma.contact.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
        }),
        prisma.company.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
        }),
        prisma.deal.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
        }),
        prisma.task.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
        }),
      ]);

      const activity = [
        ...recentContacts.map((c) => ({
          type: "contact",
          action: "created",
          title: `${c.firstName} ${c.lastName}`,
          timestamp: c.createdAt,
        })),
        ...recentCompanies.map((c) => ({
          type: "company",
          action: "created",
          title: c.name,
          timestamp: c.createdAt,
        })),
        ...recentDeals.map((d) => ({
          type: "deal",
          action: "created",
          title: d.name,
          timestamp: d.createdAt,
        })),
        ...recentTasks.map((t) => ({
          type: "task",
          action: "created",
          title: t.title,
          timestamp: t.createdAt,
        })),
      ]
        .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
        .slice(0, limit);

      return reply.send({ activity });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to get activity feed" });
    }
  });

  // GET /api/dashboard/chart-data — Get data for charts
  app.get("/api/dashboard/chart-data", async (request: any, reply: any) => {
    try {
      // Get deals by stage (simplified - just count total deals)
      const totalDeals = await prisma.deal.count();
      
      // Get tasks by status
      const tasksByStatus = await prisma.task.groupBy({
        by: ["status"],
        _count: true,
      });

      // Get contacts created over time (last 30 days)
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const contactsOverTime = await prisma.contact.findMany({
        where: {
          createdAt: { gte: thirtyDaysAgo },
        },
        select: { createdAt: true },
        orderBy: { createdAt: "asc" },
      });

      return reply.send({
        totalDeals,
        tasksByStatus: tasksByStatus.map((t) => ({
          status: t.status,
          count: t._count,
        })),
        contactsOverTime: contactsOverTime.map((c) => ({
          date: c.createdAt.toISOString().split("T")[0],
          count: 1,
        })),
      });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to get chart data" });
    }
  });
}