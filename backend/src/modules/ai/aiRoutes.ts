import { FastifyInstance } from "fastify";
import { getSmartSuggestions, autoCategorize } from "../../lib/ai";

export async function registerAIRoutes(app: FastifyInstance) {
  // GET /api/ai/suggestions — Get smart suggestions for the user
  app.get("/api/ai/suggestions", async (request: any, reply: any) => {
    try {
      const userId = request.user?.id;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const suggestions = await getSmartSuggestions(userId);
      return reply.send({ suggestions });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to get suggestions" });
    }
  });

  // POST /api/ai/categorize — Auto-categorize a contact or company
  app.post("/api/ai/categorize", async (request: any, reply: any) => {
    try {
      const userId = request.user?.id;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { entityType, entityId } = request.body as {
        entityType: "contact" | "company";
        entityId: string;
      };

      if (!entityType || !entityId) {
        return reply.code(400).send({ error: "entityType and entityId are required" });
      }

      const result = await autoCategorize(entityType, entityId);
      return reply.send(result);
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to categorize" });
    }
  });
}