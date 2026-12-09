import { FastifyInstance } from "fastify";
import { pick, FIELDS } from "../../lib/fields.js";

export async function registerContactsRoutes(app: FastifyInstance) {
  // GET /api/contacts — list with pagination, search, filter
  app.get("/api/contacts", {
    schema: {
      querystring: {
        type: "object",
        properties: {
          page: { type: "string", pattern: "^[1-9][0-9]*$" },
          limit: { type: "string", pattern: "^[1-9][0-9]*$" },
          search: { type: "string" },
          status: { type: "string" },
          lifecycleStage: { type: "string", enum: ["subscriber", "lead", "marketingqualifiedlead", "salesqualifiedlead", "opportunity", "customer", "evangelist", "other"] },
          leadStatus: { type: "string", enum: ["new", "contacting", "qualified", "unqualified", "other"] },
          sort: { type: "string", enum: ["createdAt:asc", "createdAt:desc", "firstName:asc", "firstName:desc"] },
        },
      },
    },
  }, async (request: any, reply: any) => {
    const query = request.query as { page?: string; limit?: string; search?: string; status?: string; lifecycleStage?: string; leadStatus?: string; sort?: string };
    const page = parseInt(query.page || "1");
    const limit = Math.min(parseInt(query.limit || "20"), 100); // cap at 100
    const offset = (page - 1) * limit;

    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.lifecycleStage) where.lifecycleStage = query.lifecycleStage;
    if (query.leadStatus) where.leadStatus = query.leadStatus;
    const [sortField, sortDirection] = (query.sort || "createdAt:desc").split(":") as ["createdAt" | "firstName", "asc" | "desc"];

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
        orderBy: [{ [sortField]: sortDirection }, { id: "asc" }],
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
      include: { tasks: true, notes: true, companyContacts: { include: { company: true } }, deals: true },
    });
    if (!contact) return reply.code(404).send({ error: "Contact not found" });
    return reply.send(contact);
  });

  // GET /api/contacts/:id/activities — timeline of activities for this contact
  app.get("/api/contacts/:id/activities", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };

    const [activities, tasks, notes] = await Promise.all([
      app.prisma.activity.findMany({ where: { contactId: id }, orderBy: { createdAt: "desc" }, take: 50 }),
      app.prisma.task.findMany({ where: { contactId: id }, orderBy: { dueDate: "asc" }, take: 20 }),
      app.prisma.note.findMany({ where: { contactId: id }, orderBy: { createdAt: "desc" }, take: 20 }),
    ]);

    const timeline = [
      ...activities.map((a) => ({ ...a, source: "activity" })),
      ...tasks.map((t) => ({ id: `task-${t.id}`, type: "task", subject: t.title, description: t.description, createdAt: t.createdAt, source: "task" })),
      ...notes.map((n) => ({ id: `note-${n.id}`, type: "note", subject: n.title, description: n.content, createdAt: n.createdAt, source: "note" })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return reply.send({ activities: timeline });
  });

  // POST /api/contacts/:id/notes — add a note to this contact
  app.post("/api/contacts/:id/notes", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as { title?: string; content?: string };

    if (!body.title) return reply.code(400).send({ error: "Title is required" });

    const contact = await app.prisma.contact.findUnique({ where: { id } });
    if (!contact) return reply.code(404).send({ error: "Contact not found" });

    const note = await app.prisma.note.create({
      data: { title: body.title, content: body.content || "", contactId: id, createdBy: request.user.sub },
    });

    await app.prisma.activity.create({ data: { type: "note_created", subject: `Note added: ${body.title}`, contactId: id } });
    return reply.code(201).send(note);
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

    const contact = await app.prisma.contact.update({ where: { id }, data: pick(body, FIELDS.contact) });
    return reply.send(contact);
  });

  // DELETE /api/contacts/:id — hard delete
  app.delete("/api/contacts/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const existing = await app.prisma.contact.findUnique({ where: { id } });
    if (!existing) return reply.code(404).send({ error: "Contact not found" });

    await app.prisma.contact.delete({ where: { id } });
    return reply.send({ message: "Contact deleted" });
  });

  // PATCH /api/contacts/:id/properties — update custom properties only
  app.patch("/api/contacts/:id/properties", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Record<string, any>;

    const contact = await app.prisma.contact.findUnique({ where: { id } });
    if (!contact) return reply.code(404).send({ error: "Contact not found" });

    const updated = await app.prisma.contact.update({ where: { id }, data: { properties: { ...(existing.properties as any), ...pick(body, FIELDS.contact).properties } } });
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
