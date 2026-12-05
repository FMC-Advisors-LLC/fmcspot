import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database with test data...\n");

  // Create 100 contacts
  console.log("Creating 100 contacts...");
  const firstNames = ["John", "Jane", "Bob", "Alice", "Charlie", "Diana", "Eve", "Frank", "Grace", "Henry"];
  const lastNames = ["Smith", "Johnson", "Brown", "Davis", "Miller", "Wilson", "Moore", "Taylor", "Anderson", "Thomas"];
  const cities = ["New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Philadelphia", "San Antonio", "San Diego", "Dallas", "San Jose"];
  
  for (let i = 0; i < 100; i++) {
    await prisma.contact.create({
      data: {
        firstName: firstNames[i % firstNames.length],
        lastName: lastNames[i % lastNames.length],
        email: `contact${i}@example.com`,
        phone: `+1-555-${String(1000 + i).slice(-4)}`,
        company: `Company ${i % 10}`,
        status: ["active", "lead", "customer", "prospect"][i % 4],
      },
    });
    
    if ((i + 1) % 20 === 0) {
      console.log(`  Created ${i + 1}/100 contacts`);
    }
  }
  console.log("✅ Created 100 contacts\n");

  // Create 100 companies
  console.log("Creating 100 companies...");
  const companies = ["Acme Corp", "Tech Solutions", "Global Industries", "Innovation Labs", "Digital Dynamics", "Cloud Systems", "Data Works", "Smart Analytics", "Future Tech", "Prime Solutions"];
  const industries = ["Technology", "Finance", "Healthcare", "Retail", "Manufacturing", "Education", "Energy", "Real Estate", "Consulting", "Marketing"];
  
  for (let i = 0; i < 100; i++) {
    await prisma.company.create({
      data: {
        name: `${companies[i % companies.length]} ${i + 1}`,
        industry: industries[i % industries.length],
        size: ["1-10", "11-50", "51-200", "201-1000", "1000+"][i % 5],
        description: `A leading company in the ${industries[i % industries.length]} industry`,
      },
    });
    
    if ((i + 1) % 20 === 0) {
      console.log(`  Created ${i + 1}/100 companies`);
    }
  }
  console.log("✅ Created 100 companies\n");

  // Create 50 deals
  console.log("Creating 50 deals...");
  const dealStages = ["prospecting", "qualification", "proposal", "negotiation", "closed_won", "closed_lost"];
  
  for (let i = 0; i < 50; i++) {
    await prisma.deal.create({
      data: {
        name: `Deal ${i + 1}`,
        value: Math.floor(Math.random() * 1000000) + 10000,
        stage: dealStages[i % dealStages.length],
        closeDate: new Date(Date.now() + Math.random() * 90 * 24 * 60 * 60 * 1000),
      },
    });
    
    if ((i + 1) % 10 === 0) {
      console.log(`  Created ${i + 1}/50 deals`);
    }
  }
  console.log("✅ Created 50 deals\n");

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
  const dealCount = await prisma.deal.count();
  const taskCount = await prisma.task.count();
  const noteCount = await prisma.note.count();

  console.log("=".repeat(50));
  console.log("📊 Database Summary:");
  console.log("=".repeat(50));
  console.log(`Contacts: ${contactCount}`);
  console.log(`Companies: ${companyCount}`);
  console.log(`Deals: ${dealCount}`);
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