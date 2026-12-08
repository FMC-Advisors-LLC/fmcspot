/**
 * Field whitelisting for Prisma writes.
 *
 * Spreading a raw request body into a Prisma `create`/`update` lets a client
 * send any key it likes. An unknown key makes Prisma throw, which surfaces as a
 * 500 instead of a 400, and a known-but-unintended key (for example `id` or
 * `createdAt`) lets a client overwrite data it should not touch.
 *
 * `pick` copies only the keys you name, and only when the client actually sent
 * them, so a partial update stays partial.
 */

/**
 * Return a new object containing only `keys` that are present in `source`.
 * A key explicitly set to `null` is kept, so a field can be cleared.
 */
export function pick<T extends Record<string, any>>(
  source: unknown,
  keys: readonly string[]
): Partial<T> {
  const out: Record<string, any> = {};
  if (!source || typeof source !== "object") return out as Partial<T>;

  const src = source as Record<string, any>;
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(src, key)) {
      out[key] = src[key];
    }
  }
  return out as Partial<T>;
}

/**
 * Like `pick`, but throws a 400-shaped error when nothing usable was sent.
 * Use this on PATCH/PUT handlers so an empty update is rejected clearly.
 */
export function pickOrThrow<T extends Record<string, any>>(
  source: unknown,
  keys: readonly string[]
): Partial<T> {
  const picked = pick<T>(source, keys);
  if (Object.keys(picked).length === 0) {
    const err: any = new Error("No updatable fields provided");
    err.statusCode = 400;
    throw err;
  }
  return picked;
}

/**
 * Field whitelists, one per model, used by the route handlers.
 * Every key here must exist on the corresponding Prisma model.
 */
export const FIELDS = {
  contact: [
    "email", "firstName", "lastName", "phone", "company", "status", "properties",
  ],
  company: [
    "name", "domain", "industry", "size", "description", "city", "countryRegion",
    "phoneNumber", "lifecycleStage", "leadStatus", "ownerId", "properties",
  ],
  deal: [
    "title", "description", "amount", "currency", "stageId", "pipelineId",
    "contactId", "companyId", "closedAt", "properties",
  ],
  task: [
    "title", "description", "dueDate", "status", "priority", "assigneeId",
    "contactId", "dealId", "completedAt",
  ],
  note: ["title", "content", "contactId", "companyId", "dealId"],
  pipeline: ["name", "description", "isActive"],
  stage: ["name", "order", "metadata"],
  activity: [
    "type", "direction", "subject", "description",
    "contactId", "companyId", "dealId", "metadata",
  ],
  ticket: [
    "title", "description", "status", "priority",
    "contactId", "companyId", "dealId", "userId", "properties",
  ],
  campaign: [
    "name", "type", "status", "budget", "startDate", "endDate",
    "userId", "properties",
  ],
} as const;