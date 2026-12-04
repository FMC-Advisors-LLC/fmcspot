import { FastifyInstance } from "fastify";
import { pick, FIELDS } from "../../lib/fields.js";

export async function registerDealsRoutes(app: FastifyInstance) {
  // GET /api/deals
  app.get("/api/deals", async (request: any, reply: any) => {
    const query = request.query as { page?: string; limit?: string; pipelineId?: string; stageId?: string; search?: string };
    const page = parseInt(query.page || "1");
    const limit = Math.min(parseInt(query.limit || "20"), 100);
    const offset = (page - 1) * limit;

    let where: any = {};
    if (query.pipelineId) where.pipelineId = query.pipelineId;
    if (query.stageId) where.stageId = query.stageId;
    if (query.search) {
      where.OR = [{ title: { contains: query.search, mode: "insensitive" } }];
    }

    const [deals, total] = await Promise.all([
      app.prisma.deal.findMany({
        where, orderBy: { createdAt: "desc" }, skip: offset, take: limit,
        include: { stage: true, pipeline: true, contact: true, company: true },
      }),
      app.prisma.deal.count({ where }),
    ]);

    return reply.send({ data: deals, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  });

  // GET /api/deals/:id
  app.get("/api/deals/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const deal = await app.prisma.deal.findUnique({
      where: { id },
      include: { stage: true, pipeline: true, contact: true, company: true, tasks: true, activities: true, notes: true },
    });
    if (!deal) return reply.code(404).send({ error: "Deal not found" });
    return reply.send(deal);
  });

  // POST /api/deals
  app.post("/api/deals", async (request: any, reply: any) => {
    const body = request.body as { title?: string; description?: string; amount?: number; stageId?: string; pipelineId?: string; contactId?: string; companyId?: string; properties?: Record<string, any> };

    if (!body.title) return reply.code(400).send({ error: "Title is required" });
    if (!body.pipelineId) return reply.code(400).send({ error: "Pipeline ID is required" });

    const pipeline = await app.prisma.pipeline.findUnique({ where: { id: body.pipelineId } });
    if (!pipeline) return reply.code(404).send({ error: "Pipeline not found" });

    // Default to first stage
    const firstStage = await app.prisma.stage.findFirst({ where: { pipelineId: body.pipelineId }, orderBy: { order: "asc" } });

    const deal = await app.prisma.deal.create({
      data: {
        title: body.title, description: body.description,
        amount: body.amount ? String(body.amount) : null,
        stageId: body.stageId || firstStage?.id, pipelineId: body.pipelineId,
        contactId: body.contactId, companyId: body.companyId, properties: body.properties,
      },
      include: { stage: true, pipeline: true },
    });

    await app.prisma.activity.create({ data: { type: "deal_created", subject: `Deal created: ${body.title}`, dealId: deal.id } });
    return reply.code(201).send(deal);
  });

  // PUT /api/deals/:id — full update
  app.put("/api/deals/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Partial<{ title: string; description: string; amount: number; stageId: string; pipelineId: string; contactId: string; companyId: string; properties: Record<string, any> }>;

    const deal = await app.prisma.deal.findUnique({ where: { id } });
    if (!deal) return reply.code(404).send({ error: "Deal not found" });

    // Validate pipelineId if provided
    if (body.pipelineId) {
      const pipeline = await app.prisma.pipeline.findUnique({ where: { id: body.pipelineId } });
      if (!pipeline) return reply.code(404).send({ error: "Pipeline not found" });
    }

    // Validate stageId if provided
    if (body.stageId) {
      const stage = await app.prisma.stage.findUnique({ where: { id: body.stageId } });
      if (!stage) return reply.code(404).send({ error: "Stage not found" });
    }

    // Whitelist fields so unknown keys can never reach Prisma
    const updateData: any = pick(body, FIELDS.deal);
    if (updateData.amount !== undefined && updateData.amount !== null) {
      updateData.amount = String(updateData.amount);
    }
    if (updateData.closedAt !== undefined && updateData.closedAt !== null) {
      updateData.closedAt = new Date(updateData.closedAt);
    }

    if (Object.keys(updateData).length === 0) {
      return reply.code(400).send({ error: "No updatable fields provided" });
    }

    const updated = await app.prisma.deal.update({ where: { id }, data: updateData, include: { stage: true, pipeline: true } });
    return reply.send(updated);
  });

  // DELETE /api/deals/:id
  app.delete("/api/deals/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const deal = await app.prisma.deal.findUnique({ where: { id } });
    if (!deal) return reply.code(404).send({ error: "Deal not found" });

    await app.prisma.deal.delete({ where: { id } });
    return reply.send({ message: "Deal deleted" });
  });

  // PATCH /api/deals/:id
  app.patch("/api/deals/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Partial<{ title: string; description: string; amount: number; stageId: string; closedAt: string; properties: Record<string, any> }>;

    const deal = await app.prisma.deal.findUnique({ where: { id } });
    if (!deal) return reply.code(404).send({ error: "Deal not found" });

    // Log stage change
    if (body.stageId && body.stageId !== deal.stageId) {
      await app.prisma.activity.create({ data: { type: "deal_stage_changed", subject: `Stage changed`, dealId: id } });
    }

    const updated = await app.prisma.deal.update({
      where: { id },
      data: pick(body, FIELDS.deal),
      include: { stage: true, pipeline: true },
    });
    return reply.send(updated);
  });

  // PATCH /api/deals/:id/stage — explicit stage change endpoint
  app.patch("/api/deals/:id/stage", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as { stageId: string };

    if (!body.stageId) return reply.code(400).send({ error: "stageId is required" });

    const deal = await app.prisma.deal.findUnique({ where: { id } });
    if (!deal) return reply.code(404).send({ error: "Deal not found" });

    const updated = await app.prisma.deal.update({
      where: { id }, data: { stageId: body.stageId, closedAt: deal.stageId !== body.stageId ? new Date() : null },
      include: { stage: true, pipeline: true },
    });

    await app.prisma.activity.create({ data: { type: "deal_stage_changed", subject: `Deal "${updated.title}" moved to ${updated.stage.name}`, dealId: id } });
    return reply.send(updated);
  });
}