import { FastifyInstance } from "fastify";
import { pick, FIELDS } from "../../lib/fields.js";

export async function registerPipelinesRoutes(app: FastifyInstance) {
  // GET /api/pipelines
  app.get("/api/pipelines", async (_request: any, reply: any) => {
    const pipelines = await app.prisma.pipeline.findMany({
      orderBy: { createdAt: "desc" },
      include: { stages: { orderBy: { order: "asc" } } },
    });
    return reply.send(pipelines);
  });

  // GET /api/pipelines/:id
  app.get("/api/pipelines/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const pipeline = await app.prisma.pipeline.findUnique({
      where: { id },
      include: { stages: { orderBy: { order: "asc" } }, deals: true },
    });
    if (!pipeline) return reply.code(404).send({ error: "Pipeline not found" });
    return reply.send(pipeline);
  });

  // POST /api/pipelines
  app.post("/api/pipelines", async (request: any, reply: any) => {
    const body = request.body as { name?: string; description?: string };
    if (!body.name) return reply.code(400).send({ error: "Name is required" });

    // Default stages for sales pipeline
    const defaultStages = [
      { name: "New", order: 0 },
      { name: "Qualified", order: 1 },
      { name: "Proposal Sent", order: 2 },
      { name: "Negotiation", order: 3 },
      { name: "Closed Won", order: 4 },
      { name: "Closed Lost", order: 5 },
    ];

    const pipeline = await app.prisma.pipeline.create({
      data: { name: body.name, description: body.description, stages: { create: defaultStages } },
      include: { stages: true },
    });

    return reply.code(201).send(pipeline);
  });

  // PUT /api/pipelines/:id
  app.put("/api/pipelines/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as Partial<{ name: string; description: string; isActive: boolean }>;

    const pipeline = await app.prisma.pipeline.update({ where: { id }, data: pick(body, FIELDS.pipeline) });
    return reply.send(pipeline);
  });

  // DELETE /api/pipelines/:id
  app.delete("/api/pipelines/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const dealCount = await app.prisma.deal.count({ where: { pipelineId: id } });
    if (dealCount > 0) return reply.code(409).send({ error: "Cannot delete pipeline with active deals" });

    await app.prisma.pipeline.delete({ where: { id } });
    return reply.send({ message: "Pipeline deleted" });
  });

  // PATCH /api/pipelines/:id/stages — reorder or rename stages
  app.patch("/api/pipelines/:id/stages", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as { stages: Array<{ id?: string; name: string; order: number }> };

    const pipeline = await app.prisma.pipeline.findUnique({ where: { id }, include: { stages: true } });
    if (!pipeline) return reply.code(404).send({ error: "Pipeline not found" });

    const updatedStages = await Promise.all(
      body.stages.map((s) =>
        s.id
          ? app.prisma.stage.update({ where: { id: s.id }, data: { name: s.name, order: s.order } })
          : app.prisma.stage.create({ data: { pipelineId: id, name: s.name, order: s.order } })
      )
    );

    return reply.send(updatedStages);
  });

  // POST /api/pipelines/:pipelineId/stages
  app.post("/api/pipelines/:pipelineId/stages", async (request: any, reply: any) => {
    const { pipelineId } = request.params as { pipelineId: string };
    const body = request.body as { name?: string; order?: number };

    const pipeline = await app.prisma.pipeline.findUnique({ where: { id: pipelineId } });
    if (!pipeline) return reply.code(404).send({ error: "Pipeline not found" });

    if (!body.name) return reply.code(400).send({ error: "Name is required" });

    const maxOrder = await app.prisma.stage.findFirst({
      where: { pipelineId },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    const stage = await app.prisma.stage.create({
      data: {
        pipelineId,
        name: body.name,
        order: body.order ?? (maxOrder?.order ?? -1) + 1,
      },
    });

    return reply.code(201).send(stage);
  });

  // PUT /api/pipelines/:pipelineId/stages/:id
  app.put("/api/pipelines/:pipelineId/stages/:id", async (request: any, reply: any) => {
    const { pipelineId, id } = request.params as { pipelineId: string; id: string };
    const body = request.body as Partial<{ name: string; order: number }>;

    const stage = await app.prisma.stage.findFirst({ where: { id, pipelineId } });
    if (!stage) return reply.code(404).send({ error: "Stage not found" });

    const updated = await app.prisma.stage.update({ where: { id }, data: pick(body, FIELDS.stage) });
    return reply.send(updated);
  });

  // DELETE /api/pipelines/:pipelineId/stages/:id
  app.delete("/api/pipelines/:pipelineId/stages/:id", async (request: any, reply: any) => {
    const { pipelineId, id } = request.params as { pipelineId: string; id: string };

    const stage = await app.prisma.stage.findFirst({ where: { id, pipelineId } });
    if (!stage) return reply.code(404).send({ error: "Stage not found" });

    await app.prisma.stage.delete({ where: { id } });
    return reply.send({ message: "Stage deleted" });
  });
}
