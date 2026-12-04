import { FastifyInstance } from "fastify";
import { pick, FIELDS } from "../../lib/fields.js";

export async function registerTasksRoutes(app: FastifyInstance) {
  // GET /api/tasks
  app.get("/api/tasks", async (request: any, reply: any) => {
    const query = request.query as { page?: string; limit?: string; status?: string; assigneeId?: string; priority?: string };
    const page = parseInt(query.page || "1");
    const limit = Math.min(parseInt(query.limit || "20"), 100);
    const offset = (page - 1) * limit;

    let where: any = {};
    if (query.status) where.status = query.status;
    if (query.assigneeId) where.assigneeId = query.assigneeId;
    if (query.priority) where.priority = query.priority;

    const [tasks, total] = await Promise.all([
      app.prisma.task.findMany({
        where, orderBy: { dueDate: "asc" }, skip: offset, take: limit,
        include: { assignee: true, contact: true, deal: true },
      }),
      app.prisma.task.count({ where }),
    ]);

    return reply.send({ data: tasks, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  });

  // GET /api/tasks/:id
  app.get("/api/tasks/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const task = await app.prisma.task.findUnique({
      where: { id }, include: { assignee: true, contact: true, deal: true },
    });
    if (!task) return reply.code(404).send({ error: "Task not found" });
    return reply.send(task);
  });

  // POST /api/tasks
  app.post("/api/tasks", async (request: any, reply: any) => {
    const body = request.body as { title?: string; description?: string; dueDate?: string; priority?: string; assigneeId?: string; contactId?: string; dealId?: string };

    if (!body.title) return reply.code(400).send({ error: "Title is required" });

    const task = await app.prisma.task.create({
      data: {
        title: body.title, description: body.description,
        dueDate: body.dueDate ? new Date(body.dueDate) : null,
        priority: body.priority || "medium", assigneeId: body.assigneeId,
        contactId: body.contactId, dealId: body.dealId,
      },
      include: { assignee: true, contact: true, deal: true },
    });

    await app.prisma.activity.create({ data: { type: "task_created", subject: `Task created: ${body.title}`, dealId: task.dealId ?? undefined } });
    return reply.code(201).send(task);
  });

  // PATCH /api/tasks/:id/status
  app.patch("/api/tasks/:id/status", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as { status?: string; completedAt?: string };

    const task = await app.prisma.task.findUnique({ where: { id } });
    if (!task) return reply.code(404).send({ error: "Task not found" });

    const updated = await app.prisma.task.update({
      where: { id }, data: { status: body.status || task.status, completedAt: body.status === "completed" ? new Date() : null },
    });

    return reply.send(updated);
  });

  // PUT /api/tasks/:id — full update
  app.put("/api/tasks/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Partial<{ title: string; description: string; status: string; priority: string; dueDate: string; assigneeId: string; contactId: string; companyId: string; dealId: string }>;

    const task = await app.prisma.task.findUnique({ where: { id } });
    if (!task) return reply.code(404).send({ error: "Task not found" });

    // Validate assigneeId if provided
    if (body.assigneeId) {
      const user = await app.prisma.user.findUnique({ where: { id: body.assigneeId } });
      if (!user) return reply.code(404).send({ error: "Assignee not found" });
    }

    const updateData: any = pick(body, FIELDS.task);
    if (updateData.dueDate !== undefined && updateData.dueDate !== null) {
      updateData.dueDate = new Date(updateData.dueDate);
    }
    // Auto-set completedAt when status changes to completed
    if (body.status === "completed") {
      updateData.completedAt = new Date();
    } else if (body.status && body.status !== "completed" && task.status === "completed") {
      updateData.completedAt = null;
    }

    const updated = await app.prisma.task.update({ where: { id }, data: updateData, include: { assignee: true, contact: true, deal: true } });
    return reply.send(updated);
  });

  // DELETE /api/tasks/:id
  app.delete("/api/tasks/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    await app.prisma.task.delete({ where: { id } });
    return reply.send({ message: "Task deleted" });
  });

  // GET /api/contacts/:contactId/activity-timeline — unified activity feed
  app.get("/api/contacts/:contactId/activity-timeline", async (request: any, reply: any) => {
    const { contactId } = request.params as { contactId: string };

    const [activities, tasks, notes] = await Promise.all([
      app.prisma.activity.findMany({ where: { contactId }, orderBy: { createdAt: "desc" }, take: 50 }),
      app.prisma.task.findMany({ where: { contactId }, orderBy: { dueDate: "asc" }, take: 20 }),
      app.prisma.note.findMany({ where: { contactId }, orderBy: { createdAt: "desc" }, take: 20 }),
    ]);

    const timeline = [
      ...activities.map((a) => ({ ...a, source: "activity", displayDate: a.createdAt })),
      ...tasks.map((t) => ({ ...t, source: "task", displayDate: t.dueDate ?? t.createdAt })),
      ...notes.map((n) => ({ ...n, source: "note", displayDate: n.createdAt })),
    ].sort((a: any, b: any) => new Date(b.displayDate).getTime() - new Date(a.displayDate).getTime());

    return reply.send({ contactId, timeline });
  });

  // GET /api/companies/:companyId/activity-timeline
  app.get("/api/companies/:companyId/activity-timeline", async (request: any, reply: any) => {
    const { companyId } = request.params as { companyId: string };

    const [activities, deals] = await Promise.all([
      app.prisma.activity.findMany({ where: { companyId }, orderBy: { createdAt: "desc" }, take: 50 }),
      app.prisma.deal.findMany({ where: { companyId }, orderBy: { createdAt: "desc" }, take: 20 }),
    ]);

    const timeline = [
      ...activities.map((a) => ({ ...a, source: "activity", displayDate: a.createdAt })),
      ...deals.map((d) => ({ ...d, source: "deal", displayDate: d.createdAt })),
    ].sort((a: any, b: any) => new Date(b.displayDate).getTime() - new Date(a.displayDate).getTime());

    return reply.send({ companyId, timeline });
  });

  // GET /api/deals/:dealId/activity-timeline
  app.get("/api/deals/:dealId/activity-timeline", async (request: any, reply: any) => {
    const { dealId } = request.params as { dealId: string };

    const [activities, tasks, notes] = await Promise.all([
      app.prisma.activity.findMany({ where: { dealId }, orderBy: { createdAt: "desc" }, take: 50 }),
      app.prisma.task.findMany({ where: { dealId }, orderBy: { dueDate: "asc" }, take: 20 }),
      app.prisma.note.findMany({ where: { dealId }, orderBy: { createdAt: "desc" }, take: 20 }),
    ]);

    const timeline = [
      ...activities.map((a) => ({ ...a, source: "activity", displayDate: a.createdAt })),
      ...tasks.map((t) => ({ ...t, source: "task", displayDate: t.dueDate ?? t.createdAt })),
      ...notes.map((n) => ({ ...n, source: "note", displayDate: n.createdAt })),
    ].sort((a: any, b: any) => new Date(b.displayDate).getTime() - new Date(a.displayDate).getTime());

    return reply.send({ dealId, timeline });
  });
}
