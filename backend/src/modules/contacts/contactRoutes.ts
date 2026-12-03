import { FastifyInstance } from "fastify";

export async function registerContactsRoutes(app: FastifyInstance) {
  // GET /api/contacts — list with pagination & search
  app.get("/api/contacts", async (request: any, reply: any) => {
    const query = request.query as {
      page?: string;
      limit?: string;
      search?: string;
      status?: string;
    };

    const page = parseInt(query.page || "1");
    const limit = parseInt(query.limit || "20");
    const offset = (page - 1) * limit;

    const where: any = {};
    if (query.status) {
      where.status = query.status;
    }

    // Full-text search on email, firstName, lastName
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
        skip: offset,
        take: limit,
      }),
      app.prisma.contact.count({ where: { ...where, ...searchWhere } }),
    ]);

    return reply.send({
      data: contacts,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  });

  // GET /api/contacts/:id
  app.get("/api/contacts/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const contact = await app.prisma.contact.findUnique({
      where: { id },
      include: {
        deals: true,
        tasks: true,
        notes: true,
        companies: { include: { company: true } },
      },
    });

    if (!contact) return reply.code(404).send({ error: "Contact not found" });
    return reply.send(contact);
  });

  // POST /api/contacts
  app.post("/api/contacts", async (request: any, reply: any) => {
    const body = request.body as {
      email?: string;
      firstName?: string;
      lastName?: string;
      phone?: string;
      company?: string;
      status?: string;
      properties?: Record<string, any>;
    };

    if (!body.email) return reply.code(400).send({ error: "Email is required" });

    const contact = await app.prisma.contact.create({
      data: {
        email: body.email,
        firstName: body.firstName,
        lastName: body.lastName,
        phone: body.phone,
        company: body.company,
        status: body.status || "active",
        properties: body.properties,
      },
    });

    return reply.code(201).send(contact);
  });

  // PUT /api/contacts/:id
  app.put("/api/contacts/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Partial<{
      email: string;
      firstName: string;
      lastName: string;
      phone: string;
      company: string;
      status: string;
      properties: Record<string, any>;
    }>;

    const contact = await app.prisma.contact.update({
      where: { id },
      data: body,
    });

    return reply.send(contact);
  });

  // DELETE /api/contacts/:id
  app.delete("/api/contacts/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    await app.prisma.contact.delete({ where: { id } });
    return reply.send({ message: "Contact deleted" });
  });

  // PATCH /api/contacts/:id/properties — update custom properties
  app.patch("/api/contacts/:id/properties", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Record<string, any>;

    const contact = await app.prisma.contact.findUnique({ where: { id } });
    if (!contact) return reply.code(404).send({ error: "Contact not found" });

    const updated = await app.prisma.contact.update({
      where: { id },
      data: {
        properties: { ...contact.properties, ...body },
      },
    });

    return reply.send(updated);
  });
}
