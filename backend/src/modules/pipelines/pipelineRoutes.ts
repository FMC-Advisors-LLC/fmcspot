import { FastifyInstance } from "fastify";

export async function registerPipelinesRoutes(app: FastifyInstance) {
  // GET /api/pipelines
  app.get("/api/pipelines", async (request: any, reply: any) => {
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

    // Create pipeline with default stages (like HubSpot's default deal pipeline)
    const defaultStages = ["New", "Qualified", "Proposal", "Negotiation", "Closed Won", "Closed Lost"];

    const pipeline = await app.prisma.pipeline.create({
      data: {
        name: body.name,
        description: body.description,
        stages: {
          create: defaultStages.map((name, order) => ({ name, order })),
        },
      },
      include: { stages: true },
    });

    return reply.code(201).send(pipeline);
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
}
