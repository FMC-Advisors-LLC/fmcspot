import { FastifyInstance } from "fastify";

export async function registerContactsRoutes(app: FastifyInstance) {
  // GET /api/contacts — list with pagination, search, filter
  app.get("/api/contacts", async (request: any, reply: any) => {
    const query = request.query as { page?: string; limit?: string; search?: string; status?: string };
    const page = parseInt(query.page || "1");
    const limit = Math.min(parseInt(query.limit || "20"), 100); // cap at 100
    const offset = (page - 1) * limit;

    const where: any = {};
    if (query.status) where.status = query.status;

    let searchWhere: any = {};
    if (query.search) {
      const term = `%${query.search.toLowerCase()}%`;
      searchWhere.OR = [
        { email: { contains: term, mode: "insensitive" } },
        { firstName: { contains: term, mode: "insensitive" } },
        { lastName: { contains: term, mode: "insensitive" } },
      ];
    }

    const [contacts, total] = await Promise.all([
      app.prisma.contact.findMany({
        where: { ...where, ...searchWhere },
        orderBy: { createdAt: "desc" },
        skip: offset, take: limit,
      }),
      app.prisma.contact.count({ where: { ...where, ...searchWhere } }),
    ]);

    return reply.send({ data: contacts, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  });

  // GET /api/contacts/:id — detail with relations
  app.get("/api/contacts/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const contact = await app.prisma.contact.findUnique({
      where: { id },
      include: { deals: true, tasks: true, notes: true, companies: { include: { company: true } } },
    });
    if (!contact) return reply.code(404).send({ error: "Contact not found" });
    return reply.send(contact);
  });

  // POST /api/contacts — create
  app.post("/api/contacts", async (request: any, reply: any) => {
    const body = request.body as { email?: string; firstName?: string; lastName?: string; phone?: string; company?: string; status?: string; properties?: Record<string, any> };

    if (!body.email) return reply.code(400).send({ error: "Email is required" });

    const contact = await app.prisma.contact.create({
      data: { email: body.email, firstName: body.firstName, lastName: body.lastName, phone: body.phone, company: body.company, status: body.status || "active", properties: body.properties },
    });

    // Log activity
    await app.prisma.activity.create({ data: { type: "contact_created", subject: `Contact created: ${body.firstName} ${body.lastName}`, contactId: contact.id } });

    return reply.code(201).send(contact);
  });

  // PUT /api/contacts/:id — update
  app.put("/api/contacts/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Partial<{ email: string; firstName: string; lastName: string; phone: string; company: string; status: string; properties: Record<string, any> }>;

    const existing = await app.prisma.contact.findUnique({ where: { id } });
    if (!existing) return reply.code(404).send({ error: "Contact not found" });

    // Check email uniqueness if changed
    if (body.email && body.email !== existing.email) {
      const dup = await app.prisma.contact.findUnique({ where: { email: body.email } });
      if (dup) return reply.code(409).send({ error: "Email already in use" });
    }

    const contact = await app.prisma.contact.update({ where: { id }, data: body });
    return reply.send(contact);
  });

  // DELETE /api/contacts/:id — soft delete
  app.delete("/api/contacts/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const existing = await app.prisma.contact.findUnique({ where: { id } });
    if (!existing) return reply.code(404).send({ error: "Contact not found" });

    await app.prisma.contact.update({ where: { id }, data: { status: "deleted" } });
    return reply.send({ message: "Contact deleted" });
  });

  // PATCH /api/contacts/:id/properties — update custom properties only
  app.patch("/api/contacts/:id/properties", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Record<string, any>;

    const contact = await app.prisma.contact.findUnique({ where: { id } });
    if (!contact) return reply.code(404).send({ error: "Contact not found" });

    const updated = await app.prisma.contact.update({ where: { id }, data: { properties: { ...contact.properties, ...body } } });
    return reply.send(updated);
  });

  // GET /api/contacts/search-duplicates — find potential duplicates by email
  app.get("/api/contacts/search-duplicates", async (request: any, reply: any) => {
    const { email } = request.query as { email: string };
    if (!email) return reply.code(400).send({ error: "Email query parameter required" });

    const duplicates = await app.prisma.contact.findMany({
      where: { email: { contains: email.split("@")[0], mode: "insensitive" } },
      take: 10,
    });
    return reply.send(duplicates);
  });
}
