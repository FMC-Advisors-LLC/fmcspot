import { FastifyInstance } from "fastify";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface SearchFilters {
  query?: string;
  type?: "contact" | "company" | "deal" | "task";
  status?: string;
  industry?: string;
  location?: string;
  dateRange?: {
    start?: string;
    end?: string;
  };
  tags?: string[];
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  limit?: number;
  offset?: number;
}

export async function registerSearchRoutes(app: FastifyInstance) {
  // POST /api/search — Advanced search across all entities
  app.post("/api/search", async (request: any, reply: any) => {
    try {
      const userId = request.user?.id;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const filters = request.body as SearchFilters;
      const results = await performSearch(userId, filters);

      return reply.send(results);
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Search failed" });
    }
  });

  // GET /api/search/saved — Get saved searches
  app.get("/api/search/saved", async (request: any, reply: any) => {
    try {
      const userId = request.user?.id;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      // For now, return empty array - we'll add saved searches later
      return reply.send({ savedSearches: [] });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to get saved searches" });
    }
  });

  // POST /api/search/saved — Save a search
  app.post("/api/search/saved", async (request: any, reply: any) => {
    try {
      const userId = request.user?.id;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { name, filters } = request.body;

      if (!name || !filters) {
        return reply.code(400).send({ error: "name and filters are required" });
      }

      // For now, just return success - we'll add database storage later
      return reply.send({ success: true, message: "Search saved" });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to save search" });
    }
  });
}

/**
 * Perform advanced search across entities
 */
async function performSearch(userId: string, filters: SearchFilters) {
  const {
    query,
    type,
    status,
    industry,
    location,
    dateRange,
    tags,
    sortBy = "createdAt",
    sortOrder = "desc",
    limit = 50,
    offset = 0,
  } = filters;

  const results: any = {
    contacts: [],
    companies: [],
    deals: [],
    tasks: [],
    total: 0,
  };

  // Build search conditions
  const searchConditions: any = { userId };

  // Add text search if query provided
  if (query) {
    searchConditions.OR = [
      { name: { contains: query, mode: "insensitive" } },
      { email: { contains: query, mode: "insensitive" } },
      { description: { contains: query, mode: "insensitive" } },
    ];
  }

  // Search contacts
  if (!type || type === "contact") {
    const contactWhere: any = { userId };

    if (query) {
      contactWhere.OR = [
        { name: { contains: query, mode: "insensitive" } },
        { email: { contains: query, mode: "insensitive" } },
        { title: { contains: query, mode: "insensitive" } },
      ];
    }

    if (location) {
      contactWhere.city = { contains: location, mode: "insensitive" };
    }

    const contacts = await prisma.contact.findMany({
      where: contactWhere,
      orderBy: { [sortBy]: sortOrder },
      take: limit,
      skip: offset,
    });

    results.contacts = contacts;
    results.total += contacts.length;
  }

  // Search companies
  if (!type || type === "company") {
    const companyWhere: any = { userId };

    if (query) {
      companyWhere.OR = [
        { name: { contains: query, mode: "insensitive" } },
        { description: { contains: query, mode: "insensitive" } },
      ];
    }

    if (industry) {
      companyWhere.industry = { contains: industry, mode: "insensitive" };
    }

    if (location) {
      companyWhere.city = { contains: location, mode: "insensitive" };
    }

    const companies = await prisma.company.findMany({
      where: companyWhere,
      orderBy: { [sortBy]: sortOrder },
      take: limit,
      skip: offset,
    });

    results.companies = companies;
    results.total += companies.length;
  }

  // Search deals
  if (!type || type === "deal") {
    const dealWhere: any = { userId };

    if (query) {
      dealWhere.OR = [
        { name: { contains: query, mode: "insensitive" } },
        { description: { contains: query, mode: "insensitive" } },
      ];
    }

    if (status) {
      dealWhere.stage = status;
    }

    if (dateRange?.start) {
      dealWhere.expectedCloseDate = {
        ...dealWhere.expectedCloseDate,
        gte: new Date(dateRange.start),
      };
    }

    if (dateRange?.end) {
      dealWhere.expectedCloseDate = {
        ...dealWhere.expectedCloseDate,
        lte: new Date(dateRange.end),
      };
    }

    const deals = await prisma.deal.findMany({
      where: dealWhere,
      orderBy: { [sortBy]: sortOrder },
      take: limit,
      skip: offset,
    });

    results.deals = deals;
    results.total += deals.length;
  }

  // Search tasks
  if (!type || type === "task") {
    const taskWhere: any = { userId };

    if (query) {
      taskWhere.OR = [
        { title: { contains: query, mode: "insensitive" } },
        { description: { contains: query, mode: "insensitive" } },
      ];
    }

    if (status) {
      taskWhere.status = status;
    }

    if (dateRange?.start) {
      taskWhere.dueDate = {
        ...taskWhere.dueDate,
        gte: new Date(dateRange.start),
      };
    }

    if (dateRange?.end) {
      taskWhere.dueDate = {
        ...taskWhere.dueDate,
        lte: new Date(dateRange.end),
      };
    }

    const tasks = await prisma.task.findMany({
      where: taskWhere,
      orderBy: { [sortBy]: sortOrder },
      take: limit,
      skip: offset,
    });

    results.tasks = tasks;
    results.total += tasks.length;
  }

  return results;
}