import { FastifyInstance } from "fastify";
import { pick, FIELDS } from "../../lib/fields.js";

export async function registerNotesRoutes(app: FastifyInstance) {
  // GET /api/contacts/:contactId/notes
  app.get("/api/contacts/:contactId/notes", async (request: any, reply: any) => {
    const { contactId } = request.params as { contactId: string };
    const notes = await app.prisma.note.findMany({ where: { contactId }, orderBy: { createdAt: "desc" } });
    return reply.send(notes);
  });

  // GET /api/companies/:companyId/notes
  app.get("/api/companies/:companyId/notes", async (request: any, reply: any) => {
    const { companyId } = request.params as { companyId: string };
    const notes = await app.prisma.note.findMany({ where: { companyId }, orderBy: { createdAt: "desc" } });
    return reply.send(notes);
  });

  // GET /api/deals/:dealId/notes
  app.get("/api/deals/:dealId/notes", async (request: any, reply: any) => {
    const { dealId } = request.params as { dealId: string };
    const notes = await app.prisma.note.findMany({ where: { dealId }, orderBy: { createdAt: "desc" } });
    return reply.send(notes);
  });

  // POST /api/notes
  app.post("/api/notes", async (request: any, reply: any) => {
    const body = request.body as { title?: string; content?: string; contactId?: string; companyId?: string; dealId?: string };
    if (!body.title) return reply.code(400).send({ error: "Title is required" });

    const note = await app.prisma.note.create({
      data: { title: body.title, content: body.content || "", contactId: body.contactId, companyId: body.companyId, dealId: body.dealId, createdBy: request.user.sub },
    });
    return reply.code(201).send(note);
  });

  // GET /api/notes — list notes, optionally filtered by linked record
  app.get("/api/notes", async (request: any, reply: any) => {
    const { contactId, companyId, dealId } = request.query as Record<string, string>;
    const where: Record<string, string> = {};
    if (contactId) where.contactId = contactId;
    if (companyId) where.companyId = companyId;
    if (dealId) where.dealId = dealId;

    const notes = await app.prisma.note.findMany({
      where,
      include: { contact: true, company: true, deal: true },
      orderBy: { createdAt: "desc" },
    });
    return reply.send(notes);
  });

  // GET /api/notes/:id
  app.get("/api/notes/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const note = await app.prisma.note.findUnique({
      where: { id },
      include: { user: true, contact: true, company: true, deal: true },
    });
    if (!note) return reply.code(404).send({ error: "Note not found" });
    return reply.send(note);
  });

  // PUT /api/notes/:id
  app.put("/api/notes/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Partial<{ title: string; content: string }>;

    const note = await app.prisma.note.findUnique({ where: { id } });
    if (!note) return reply.code(404).send({ error: "Note not found" });

    const updated = await app.prisma.note.update({ where: { id }, data: pick(body, FIELDS.note) });
    return reply.send(updated);
  });

   // DELETE /api/notes/:id
   app.delete("/api/notes/:id", async (request: any, reply: any) => {
     const { id } = request.params as { id: string };
     await app.prisma.note.delete({ where: { id } });
     return reply.send({ message: "Note deleted" });
   });
}

