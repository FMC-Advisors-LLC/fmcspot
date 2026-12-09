import { FastifyInstance } from "fastify";
import { pick, FIELDS } from "../../lib/fields.js";

export async function registerActivitiesRoutes(app: FastifyInstance) {
  // GET /api/activities
  app.get("/api/activities", async (request: any, reply: any) => {
    const query = request.query as {
      page?: string;
      limit?: string;
      type?: string;
      contactId?: string;
      companyId?: string;
      dealId?: string;
      sort?: string;
    };
    const page = Math.max(1, parseInt(query.page || "1"));
    const limit = Math.min(Math.max(1, parseInt(query.limit || "20")), 100);
    const offset = (page - 1) * limit;

    let where: any = {};
    if (query.type) where.type = query.type;
    if (query.contactId) where.contactId = query.contactId;
    if (query.companyId) where.companyId = query.companyId;
    if (query.dealId) where.dealId = query.dealId;

    const sortDir = query.sort?.split(":")[1] === "asc" ? "asc" : "desc";
    const orderBy: any = { createdAt: sortDir };

    const [activities, total] = await Promise.all([
      app.prisma.activity.findMany({
        where,
        orderBy,
        skip: offset,
        take: limit,
        include: { contact: { select: { id: true, firstName: true, lastName: true } }, company: { select: { id: true, name: true } }, deal: { select: { id: true, title: true } } },
      }),
      app.prisma.activity.count({ where }),
    ]);

    return reply.send({
      data: activities,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  });

  // GET /api/activities/:id
  app.get("/api/activities/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const activity = await app.prisma.activity.findUnique({
      where: { id },
      include: { contact: true, company: true, deal: true },
    });
    if (!activity) return reply.code(404).send({ error: "Activity not found" });
    return reply.send(activity);
  });

  // POST /api/activities
  app.post("/api/activities", async (request: any, reply: any) => {
    const body = request.body as {
      type?: string;
      direction?: string;
      subject?: string;
      description?: string;
      contactId?: string;
      companyId?: string;
      dealId?: string;
      metadata?: Record<string, unknown>;
    };
    if (!body.type || !body.subject) return reply.code(400).send({ error: "Type and subject are required" });

    const activity = await app.prisma.activity.create({
      data: pick(body, FIELDS.activity),
    });
    return reply.code(201).send(activity);
  });

  // PUT /api/activities/:id
  app.put("/api/activities/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Partial<{ type: string; direction: string; subject: string; description: string; contactId: string; companyId: string; dealId: string; metadata: Record<string, unknown> }>;
    const existing = await app.prisma.activity.findUnique({ where: { id } });
    if (!existing) return reply.code(404).send({ error: "Activity not found" });
    const activity = await app.prisma.activity.update({ where: { id }, data: pick(body, FIELDS.activity) });
    return reply.send(activity);
  });

  // DELETE /api/activities/:id
  app.delete("/api/activities/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    await app.prisma.activity.delete({ where: { id } });
    return reply.send({ message: "Activity deleted" });
  });
}
