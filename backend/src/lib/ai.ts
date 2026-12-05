/**
 * AI Assistant Service
 * 
 * Provides smart suggestions, auto-categorization, and intelligent insights
 * using local Ollama model on Mac Mini.
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Configuration - Use local Ollama model
const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:51672";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen3.8:27b-mlx";

export interface Suggestion {
  type: "contact" | "company" | "deal" | "task";
  title: string;
  description: string;
  priority: "low" | "medium" | "high";
  action?: string;
}

export interface CategorizationResult {
  category: string;
  confidence: number;
  tags: string[];
}

/**
 * Get smart suggestions for a user based on their CRM data
 */
export async function getSmartSuggestions(userId: string): Promise<Suggestion[]> {
  const suggestions: Suggestion[] = [];

  // Get recent contacts without recent activity
  const staleContacts = await prisma.contact.findMany({
    where: {
      userId,
      updatedAt: {
        lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
      },
    },
    take: 5,
  });

  if (staleContacts.length > 0) {
    suggestions.push({
      type: "contact",
      title: "Re-engage with stale contacts",
      description: `${staleContacts.length} contacts haven't been contacted in 30+ days`,
      priority: "high",
      action: "review_contacts",
    });
  }

  // Get deals closing soon
  const closingDeals = await prisma.deal.findMany({
    where: {
      userId,
      expectedCloseDate: {
        gte: new Date(),
        lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Next 7 days
      },
      stage: { not: "closed_won" },
    },
    take: 5,
  });

  if (closingDeals.length > 0) {
    suggestions.push({
      type: "deal",
      title: "Deals closing this week",
      description: `${closingDeals.length} deals expected to close in the next 7 days`,
      priority: "high",
      action: "review_deals",
    });
  }

  // Get overdue tasks
  const overdueTasks = await prisma.task.findMany({
    where: {
      userId,
      dueDate: { lt: new Date() },
      status: { not: "completed" },
    },
    take: 5,
  });

  if (overdueTasks.length > 0) {
    suggestions.push({
      type: "task",
      title: "Overdue tasks",
      description: `You have ${overdueTasks.length} overdue tasks`,
      priority: "high",
      action: "complete_tasks",
    });
  }

  // Use AI to generate additional insights
  const aiSuggestions = await generateAISuggestions(userId, suggestions);
  suggestions.push(...aiSuggestions);

  return suggestions;
}

/**
 * Auto-categorize a contact or company based on their data
 */
export async function autoCategorize(
  entityType: "contact" | "company",
  entityId: string
): Promise<CategorizationResult> {
  // Get the entity data
  const entity =
    entityType === "contact"
      ? await prisma.contact.findUnique({ where: { id: entityId } })
      : await prisma.company.findUnique({ where: { id: entityId } });

  if (!entity) {
    throw new Error("Entity not found");
  }

  // Use AI to categorize
  return await categorizeWithAI(entityType, entity);
}

/**
 * Generate AI-powered suggestions using local Ollama model
 */
async function generateAISuggestions(
  userId: string,
  existingSuggestions: Suggestion[]
): Promise<Suggestion[]> {
  try {
    // Get user's CRM summary
    const [contactCount, companyCount, dealCount, taskCount] = await Promise.all([
      prisma.contact.count({ where: { userId } }),
      prisma.company.count({ where: { userId } }),
      prisma.deal.count({ where: { userId } }),
      prisma.task.count({ where: { userId, status: { not: "completed" } } }),
    ]);

    const prompt = `
As a CRM assistant, analyze this user's data and provide 2-3 actionable suggestions:
- Contacts: ${contactCount}
- Companies: ${companyCount}
- Deals: ${dealCount}
- Open Tasks: ${taskCount}

Existing suggestions: ${existingSuggestions.map(s => s.title).join(", ")}

Provide suggestions in JSON format:
[
  {
    "type": "contact|company|deal|task",
    "title": "Brief title",
    "description": "Detailed description",
    "priority": "low|medium|high",
    "action": "action_key"
  }
]
`;

    const response = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt: prompt,
        stream: false,
        format: "json",
      }),
    });

    if (!response.ok) {
      console.error("Ollama API error:", response.statusText);
      return [];
    }

    const data = await response.json();
    const content = data.response;

    if (!content) return [];

    // Parse the JSON response
    const aiSuggestions = JSON.parse(content);
    return aiSuggestions.map((s: any) => ({
      type: s.type || "contact",
      title: s.title || "Suggestion",
      description: s.description || "",
      priority: s.priority || "medium",
      action: s.action,
    }));
  } catch (error) {
    console.error("Error generating AI suggestions:", error);
    return [];
  }
}

/**
 * Categorize entity using local Ollama model
 */
async function categorizeWithAI(
  entityType: "contact" | "company",
  entity: any
): Promise<CategorizationResult> {
  try {
    const prompt = `
Categorize this ${entityType}:
${JSON.stringify(entity, null, 2)}

Provide a category, confidence (0-1), and relevant tags in JSON format:
{
  "category": "category_name",
  "confidence": 0.95,
  "tags": ["tag1", "tag2"]
}
`;

    const response = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt: prompt,
        stream: false,
        format: "json",
      }),
    });

    if (!response.ok) {
      return ruleBasedCategorization(entityType, entity);
    }

    const data = await response.json();
    const content = data.response;

    if (!content) {
      return ruleBasedCategorization(entityType, entity);
    }

    const result = JSON.parse(content);
    return {
      category: result.category || "uncategorized",
      confidence: result.confidence || 0.5,
      tags: result.tags || [],
    };
  } catch (error) {
    console.error("Error categorizing with AI:", error);
    return ruleBasedCategorization(entityType, entity);
  }
}

/**
 * Rule-based categorization fallback
 */
function ruleBasedCategorization(
  entityType: "contact" | "company",
  entity: any
): CategorizationResult {
  const tags: string[] = [];
  let category = "uncategorized";
  let confidence = 0.5;

  if (entityType === "contact") {
    // Categorize by email domain
    if (entity.email) {
      const domain = entity.email.split("@")[1];
      if (domain.includes("gmail") || domain.includes("yahoo")) {
        category = "personal";
        tags.push("personal-email");
      } else if (domain.includes("outlook") || domain.includes("hotmail")) {
        category = "professional";
        tags.push("microsoft-user");
      } else {
        category = "business";
        tags.push("business-email");
      }
      confidence = 0.7;
    }

    // Categorize by title/role
    if (entity.title) {
      const title = entity.title.toLowerCase();
      if (title.includes("ceo") || title.includes("founder")) {
        tags.push("executive");
        category = "decision-maker";
        confidence = 0.9;
      } else if (title.includes("manager") || title.includes("director")) {
        tags.push("manager");
        category = "manager";
        confidence = 0.8;
      }
    }
  } else {
    // Company categorization
    if (entity.industry) {
      const industry = entity.industry.toLowerCase();
      if (industry.includes("tech") || industry.includes("software")) {
        category = "technology";
        tags.push("tech-industry");
      } else if (industry.includes("finance") || industry.includes("banking")) {
        category = "finance";
        tags.push("finance-industry");
      } else if (industry.includes("health") || industry.includes("medical")) {
        category = "healthcare";
        tags.push("healthcare-industry");
      }
      confidence = 0.8;
    }

    // Categorize by size
    if (entity.employees) {
      if (entity.employees > 1000) {
        tags.push("enterprise");
        confidence = Math.max(confidence, 0.9);
      } else if (entity.employees > 100) {
        tags.push("mid-market");
        confidence = Math.max(confidence, 0.8);
      } else {
        tags.push("small-business");
        confidence = Math.max(confidence, 0.7);
      }
    }
  }

  return { category, confidence, tags };
}