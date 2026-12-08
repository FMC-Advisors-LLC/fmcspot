import { FastifyInstance } from "fastify";
import { pick, FIELDS } from "../../lib/fields.js";

export async function registerCompaniesRoutes(app: FastifyInstance) {
  // GET /api/companies
  app.get("/api/companies", async (request: any, reply: any) => {
    const query = request.query as {
      page?: string;
      limit?: string;
      search?: string;
      lifecycleStage?: string;
      leadStatus?: string;
      ownerId?: string;
      sort?: string;
    };
    const page = Math.max(1, parseInt(query.page || "1"));
    const limit = Math.min(Math.max(1, parseInt(query.limit || "20")), 100);
    const offset = (page - 1) * limit;

    let where: any = {};
    if (query.search) {
      const term = `%${query.search.toLowerCase()}%`;
      where.OR = [
        { name: { contains: term, mode: "insensitive" } },
        { domain: { contains: term, mode: "insensitive" } },
      ];
    }
    if (query.lifecycleStage) where.lifecycleStage = query.lifecycleStage;
    if (query.leadStatus) where.leadStatus = query.leadStatus;
    if (query.ownerId) where.ownerId = query.ownerId;

    // Sort: allowlist
    const sortField = query.sort?.split(":")[0];
    const sortDir = query.sort?.split(":")[1] === "asc" ? "asc" : "desc";
    const orderBy: any =
      sortField === "name"
        ? { name: sortDir }
        : sortField === "createdAt"
        ? { createdAt: sortDir }
        : sortField === "lastActivityDate"
        ? { lastActivityDate: sortDir }
        : { createdAt: "desc" };

    const [companies, total] = await Promise.all([
      app.prisma.company.findMany({
        where,
        orderBy,
        skip: offset,
        take: limit,
        include: { owner: { select: { id: true, name: true, email: true } } },
      }),
      app.prisma.company.count({ where }),
    ]);

    return reply.send({
      data: companies,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  });

  // GET /api/companies/:id
  app.get("/api/companies/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const company = await app.prisma.company.findUnique({
      where: { id },
      include: {
        owner: true,
        contacts: { include: { contact: true } },
        deals: true,
        activities: { orderBy: { createdAt: "desc" }, take: 20 },
        notes: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });
    if (!company) return reply.code(404).send({ error: "Company not found" });
    return reply.send(company);
  });

  // POST /api/companies
  app.post("/api/companies", async (request: any, reply: any) => {
    const body = request.body as {
      name?: string;
      domain?: string;
      industry?: string;
      size?: string;
      description?: string;
      city?: string;
      countryRegion?: string;
      phoneNumber?: string;
      lifecycleStage?: string;
      leadStatus?: string;
      ownerId?: string;
      properties?: Record<string, any>;
    };

    if (!body.name) return reply.code(400).send({ error: "Name is required" });

    // Check domain uniqueness
    if (body.domain) {
      const dup = await app.prisma.company.findUnique({ where: { domain: body.domain } });
      if (dup) return reply.code(409).send({ error: "Domain already in use" });
    }

    const company = await app.prisma.company.create({
      data: pick(body, FIELDS.company),
    });
    await app.prisma.activity.create({
      data: { type: "company_created", subject: `Company created: ${body.name}` },
    });
    return reply.code(201).send(company);
  });

  // PUT /api/companies/:id
  app.put("/api/companies/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Partial<{
      name: string;
      domain: string;
      industry: string;
      size: string;
      description: string;
      city: string;
      countryRegion: string;
      phoneNumber: string;
      lifecycleStage: string;
      leadStatus: string;
      ownerId: string;
      properties: Record<string, any>;
    }>;

    const existing = await app.prisma.company.findUnique({ where: { id } });
    if (!existing) return reply.code(404).send({ error: "Company not found" });

    // Check domain uniqueness if changed
    if (body.domain && body.domain !== existing.domain) {
      const dup = await app.prisma.company.findUnique({ where: { domain: body.domain } });
      if (dup) return reply.code(409).send({ error: "Domain already in use" });
    }

    const company = await app.prisma.company.update({
      where: { id },
      data: pick(body, FIELDS.company),
    });
    return reply.send(company);
  });

  // DELETE /api/companies/:id
  app.delete("/api/companies/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const existing = await app.prisma.company.findUnique({ where: { id } });
    if (!existing) return reply.code(404).send({ error: "Company not found" });

    // Check for dependent contacts/deals
    const contactCount = await app.prisma.companyContact.count({ where: { companyId: id } });
    const dealCount = await app.prisma.deal.count({ where: { companyId: id } });
    if (contactCount > 0 || dealCount > 0) {
      return reply.code(409).send({
        error: "Cannot delete company with linked contacts or deals",
        contactCount,
        dealCount,
      });
    }

    await app.prisma.company.delete({ where: { id } });
    return reply.send({ message: "Company deleted" });
  });
}
