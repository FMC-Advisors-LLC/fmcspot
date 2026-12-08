import { FastifyInstance } from "fastify";
import { pick, FIELDS } from "../../lib/fields.js";

export async function registerCampaignsRoutes(app: FastifyInstance) {
  // GET /api/campaigns
  app.get("/api/campaigns", async (request: any, reply: any) => {
    const query = request.query as {
      page?: string;
      limit?: string;
      status?: string;
      type?: string;
      sort?: string;
    };
    const page = Math.max(1, parseInt(query.page || "1"));
    const limit = Math.min(Math.max(1, parseInt(query.limit || "20")), 100);
    const offset = (page - 1) * limit;

    let where: any = {};
    if (query.status) where.status = query.status;
    if (query.type) where.type = query.type;

    const sortField = query.sort?.split(":")[0];
    const sortDir = query.sort?.split(":")[1] === "asc" ? "asc" : "desc";
    const orderBy: any =
      sortField === "name"
        ? { name: sortDir }
        : sortField === "createdAt"
        ? { createdAt: sortDir }
        : { createdAt: "desc" };

    const [campaigns, total] = await Promise.all([
      app.prisma.campaign.findMany({
        where,
        orderBy,
        skip: offset,
        take: limit,
        include: {
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { contacts: true, deals: true } },
        },
      }),
      app.prisma.campaign.count({ where }),
    ]);

    return reply.send({
      data: campaigns,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  });

  // GET /api/campaigns/:id
  app.get("/api/campaigns/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const campaign = await app.prisma.campaign.findUnique({
      where: { id },
      include: {
        user: true,
        contacts: { include: { contact: true } },
        deals: true,
      },
    });
    if (!campaign) return reply.code(404).send({ error: "Campaign not found" });
    return reply.send(campaign);
  });

  // POST /api/campaigns
  app.post("/api/campaigns", async (request: any, reply: any) => {
    const body = request.body as {
      name?: string;
      type?: string;
      status?: string;
      budget?: string;
      startDate?: string;
      endDate?: string;
      userId?: string;
      properties?: Record<string, unknown>;
    };
    if (!body.name) return reply.code(400).send({ error: "Name is required" });

    const campaign = await app.prisma.campaign.create({
      data: {
        ...pick(body, FIELDS.campaign),
        userId: body.userId || request.user.sub,
      },
    });
    return reply.code(201).send(campaign);
  });

  // PUT /api/campaigns/:id
  app.put("/api/campaigns/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Partial<{ name: string; type: string; status: string; budget: string; startDate: string; endDate: string; userId: string; properties: Record<string, unknown> }>;
    const existing = await app.prisma.campaign.findUnique({ where: { id } });
    if (!existing) return reply.code(404).send({ error: "Campaign not found" });
    const campaign = await app.prisma.campaign.update({ where: { id }, data: pick(body, FIELDS.campaign) });
    return reply.send(campaign);
  });

  // DELETE /api/campaigns/:id
  app.delete("/api/campaigns/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    await app.prisma.campaign.delete({ where: { id } });
    return reply.send({ message: "Campaign deleted" });
  });
}
