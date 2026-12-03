import { FastifyInstance } from "fastify";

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

    const updated = await app.prisma.note.update({ where: { id }, data: body });
    return reply.send(updated);
  });

  // DELETE /api/notes/:id
  app.delete("/api/notes/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    await app.prisma.note.delete({ where: { id } });
    return reply.send({ message: "Note deleted" });
  });

  // POST /api/files — file upload (multipart handled by fastify-multipart)
  app.post("/api/files", async (request: any, reply: any) => {
    const parts = await request.parts();
    let file: any;
    for await (const part of parts) {
      if (part.file) file = part;
    }
    if (!file) return reply.code(400).send({ error: "No file provided" });

    // Store file metadata in DB (actual file storage to be implemented)
    const savedFile = await app.prisma.file.create({
      data: { name: file.filename || "uploaded-file", path: "/uploads/temp/" + Date.now(), mimeType: file.mimeType, size: BigInt(file.file.size), uploadedBy: request.user.sub },
    });
    return reply.code(201).send(savedFile);
  });

  // GET /api/files/:id/download
  app.get("/api/files/:id/download", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const file = await app.prisma.file.findUnique({ where: { id } });
    if (!file) return reply.code(404).send({ error: "File not found" });

    // In production: stream file from storage (local/S3)
    reply.header("Content-Disposition", `attachment; filename="${file.name}"`);
    reply.send(Buffer.from("placeholder"));
  });

  // GET /api/contacts/:contactId/files
  app.get("/api/contacts/:contactId/files", async (request: any, reply: any) => {
    const { contactId } = request.params as { contactId: string };
    const files = await app.prisma.file.findMany({ where: { contactId }, orderBy: { createdAt: "desc" } });
    return reply.send(files);
  });

  // GET /api/companies/:companyId/files
  app.get("/api/companies/:companyId/files", async (request: any, reply: any) => {
    const { companyId } = request.params as { companyId: string };
    const files = await app.prisma.file.findMany({ where: { companyId }, orderBy: { createdAt: "desc" } });
    return reply.send(files);
  });

  // GET /api/deals/:dealId/files
  app.get("/api/deals/:dealId/files", async (request: any, reply: any) => {
    const { dealId } = request.params as { dealId: string };
    const files = await app.prisma.file.findMany({ where: { dealId }, orderBy: { createdAt: "desc" } });
    return reply.send(files);
  });

  // DELETE /api/files/:id
  app.delete("/api/files/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    await app.prisma.file.delete({ where: { id } });
    return reply.send({ message: "File deleted" });
  });
}
