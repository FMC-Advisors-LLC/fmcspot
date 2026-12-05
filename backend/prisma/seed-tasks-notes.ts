import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding tasks and notes...\n");

  // Create 50 tasks
  console.log("Creating 50 tasks...");
  const taskStatuses = ["pending", "in_progress", "completed", "cancelled"];
  const priorities = ["low", "medium", "high", "urgent"];
  
  for (let i = 0; i < 50; i++) {
    await prisma.task.create({
      data: {
        title: `Task ${i + 1}`,
        description: `This is task number ${i + 1}`,
        status: taskStatuses[i % taskStatuses.length],
        priority: priorities[i % priorities.length],
        dueDate: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000),
      },
    });
    
    if ((i + 1) % 10 === 0) {
      console.log(`  Created ${i + 1}/50 tasks`);
    }
  }
  console.log("✅ Created 50 tasks\n");

  // Create 50 notes
  console.log("Creating 50 notes...");
  for (let i = 0; i < 50; i++) {
    await prisma.note.create({
      data: {
        title: `Test Note ${i + 1}`,
        content: `Note ${i + 1}: This is a test note created for bulk testing purposes. It contains sample data for testing the CRM features.`,
      },
    });
    
    if ((i + 1) % 10 === 0) {
      console.log(`  Created ${i + 1}/50 notes`);
    }
  }
  console.log("✅ Created 50 notes\n");

  // Summary
  const contactCount = await prisma.contact.count();
  const companyCount = await prisma.company.count();
  const taskCount = await prisma.task.count();
  const noteCount = await prisma.note.count();

  console.log("=".repeat(50));
  console.log("📊 Final Database Summary:");
  console.log("=".repeat(50));
  console.log(`Contacts: ${contactCount}`);
  console.log(`Companies: ${companyCount}`);
  console.log(`Tasks: ${taskCount}`);
  console.log(`Notes: ${noteCount}`);
  console.log("=".repeat(50));
  console.log("\n✅ Seeding complete!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });