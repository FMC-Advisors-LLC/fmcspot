import { FastifyInstance } from "fastify";
import { pick, FIELDS } from "../../lib/fields.js";

export async function registerTicketsRoutes(app: FastifyInstance) {
  // GET /api/tickets
  app.get("/api/tickets", async (request: any, reply: any) => {
    const query = request.query as {
      page?: string;
      limit?: string;
      status?: string;
      priority?: string;
      contactId?: string;
      companyId?: string;
      dealId?: string;
      sort?: string;
    };
    const page = Math.max(1, parseInt(query.page || "1"));
    const limit = Math.min(Math.max(1, parseInt(query.limit || "20")), 100);
    const offset = (page - 1) * limit;

    let where: any = {};
    if (query.status) where.status = query.status;
    if (query.priority) where.priority = query.priority;
    if (query.contactId) where.contactId = query.contactId;
    if (query.companyId) where.companyId = query.companyId;
    if (query.dealId) where.dealId = query.dealId;

    const sortField = query.sort?.split(":")[0];
    const sortDir = query.sort?.split(":")[1] === "asc" ? "asc" : "desc";
    const orderBy: any =
      sortField === "title"
        ? { title: sortDir }
        : sortField === "createdAt"
        ? { createdAt: sortDir }
        : sortField === "priority"
        ? { priority: sortDir }
        : { createdAt: "desc" };

    const [tickets, total] = await Promise.all([
      app.prisma.ticket.findMany({
        where,
        orderBy,
        skip: offset,
        take: limit,
        include: {
          contact: { select: { id: true, firstName: true, lastName: true } },
          company: { select: { id: true, name: true } },
          deal: { select: { id: true, title: true } },
          user: { select: { id: true, name: true, email: true } },
        },
      }),
      app.prisma.ticket.count({ where }),
    ]);

    return reply.send({
      data: tickets,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    });
  });

  // GET /api/tickets/:id
  app.get("/api/tickets/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const ticket = await app.prisma.ticket.findUnique({
      where: { id },
      include: {
        contact: true,
        company: true,
        deal: true,
        user: true,
      },
    });
    if (!ticket) return reply.code(404).send({ error: "Ticket not found" });
    return reply.send(ticket);
  });

  // POST /api/tickets
  app.post("/api/tickets", async (request: any, reply: any) => {
    const body = request.body as {
      title?: string;
      description?: string;
      status?: string;
      priority?: string;
      contactId?: string;
      companyId?: string;
      dealId?: string;
      userId?: string;
      properties?: Record<string, unknown>;
    };
    if (!body.title) return reply.code(400).send({ error: "Title is required" });

    const ticket = await app.prisma.ticket.create({
      data: {
        ...pick(body, FIELDS.ticket),
        userId: body.userId || request.user.sub,
      },
    });
    return reply.code(201).send(ticket);
  });

  // PUT /api/tickets/:id
  app.put("/api/tickets/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Partial<{ title: string; description: string; status: string; priority: string; contactId: string; companyId: string; dealId: string; userId: string; properties: Record<string, unknown> }>;
    const existing = await app.prisma.ticket.findUnique({ where: { id } });
    if (!existing) return reply.code(404).send({ error: "Ticket not found" });
    const ticket = await app.prisma.ticket.update({ where: { id }, data: pick(body, FIELDS.ticket) });
    return reply.send(ticket);
  });

  // DELETE /api/tickets/:id
  app.delete("/api/tickets/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    await app.prisma.ticket.delete({ where: { id } });
    return reply.send({ message: "Ticket deleted" });
  });
}
