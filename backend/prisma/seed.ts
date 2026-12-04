/**
 * Seed script — gives a fresh database a usable starting state.
 *
 * Without this, a new install has no pipeline, so the Deals board renders
 * empty and there is no way to fix it from the UI. Run with:
 *
 *   npm run db:seed
 *
 * The script is idempotent: running it twice does not duplicate anything.
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_PIPELINE = {
  id: "pipe_default_sales",
  name: "Sales Pipeline",
  description: "Default sales pipeline",
  isActive: true,
};

const DEFAULT_STAGES = [
  { id: "stage_lead", name: "Lead", order: 0 },
  { id: "stage_qualified", name: "Qualified", order: 1 },
  { id: "stage_proposal", name: "Proposal", order: 2 },
  { id: "stage_negotiation", name: "Negotiation", order: 3 },
  { id: "stage_won", name: "Closed Won", order: 4 },
  { id: "stage_lost", name: "Closed Lost", order: 5 },
];

async function main() {
  console.log("Seeding database…");

  // ─── Default pipeline ──────────────────────────────────
  const pipeline = await prisma.pipeline.upsert({
    where: { id: DEFAULT_PIPELINE.id },
    update: {
      name: DEFAULT_PIPELINE.name,
      description: DEFAULT_PIPELINE.description,
      isActive: DEFAULT_PIPELINE.isActive,
    },
    create: DEFAULT_PIPELINE,
  });
  console.log(`  pipeline: ${pipeline.name}`);

  // ─── Stages ────────────────────────────────────────────
  for (const stage of DEFAULT_STAGES) {
    await prisma.stage.upsert({
      where: { id: stage.id },
      update: { name: stage.name, order: stage.order },
      create: { ...stage, pipelineId: pipeline.id },
    });
  }
  console.log(`  stages: ${DEFAULT_STAGES.map((s) => s.name).join(", ")}`);

  console.log("Seed complete.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
