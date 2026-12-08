import Fastify from "fastify";
import { describe, it, expect, vi } from "vitest";
import { registerContactsRoutes } from "../src/modules/contacts/contactRoutes.js";

async function setup() {
  const app = Fastify();
  const contact = { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0) };
  app.decorate("prisma", { contact });
  await registerContactsRoutes(app);
  return { app, contact };
}

describe("contacts list query", () => {
  it("combines filters, search and pagination for rows and count", async () => {
    const { app, contact } = await setup();
    try {
      const response = await app.inject("/api/contacts?page=2&limit=10&search=Alice&status=active&lifecycleStage=customer&leadStatus=qualified&sort=firstName:asc");
      expect(response.statusCode).toBe(200);
      const args = contact.findMany.mock.calls[0][0];
      expect(args).toMatchObject({ where: { status: "active", lifecycleStage: "customer", leadStatus: "qualified" }, skip: 10, take: 10, orderBy: [{ firstName: "asc" }, { id: "asc" }] });
      expect(args.where.OR).toHaveLength(3);
      expect(contact.count).toHaveBeenCalledWith({ where: args.where });
      expect(response.json().pagination).toEqual({ page: 2, limit: 10, total: 0, totalPages: 1 });
    } finally { await app.close(); }
  });

  it.each(["createdAt:asc", "createdAt:desc", "firstName:asc", "firstName:desc"])("allows %s with a stable id tie breaker", async (sort) => {
    const { app, contact } = await setup();
    try {
      expect((await app.inject(`/api/contacts?sort=${sort}`)).statusCode).toBe(200);
      const [field, direction] = sort.split(":");
      expect(contact.findMany.mock.calls[0][0].orderBy).toEqual([{ [field]: direction }, { id: "asc" }]);
    } finally { await app.close(); }
  });

  it("preserves default sorting and caps page size", async () => {
    const { app, contact } = await setup();
    try {
      expect((await app.inject("/api/contacts?limit=200")).statusCode).toBe(200);
      expect(contact.findMany.mock.calls[0][0]).toMatchObject({ skip: 0, take: 100, orderBy: [{ createdAt: "desc" }, { id: "asc" }] });
    } finally { await app.close(); }
  });

  it.each(["sort=email:asc", "sort=createdAt:random", "lifecycleStage=invalid", "leadStatus=invalid", "page=0", "limit=-1", "page=abc"])("rejects invalid %s before querying", async (query) => {
    const { app, contact } = await setup();
    try {
      expect((await app.inject(`/api/contacts?${query}`)).statusCode).toBe(400);
      expect(contact.findMany).not.toHaveBeenCalled();
      expect(contact.count).not.toHaveBeenCalled();
    } finally { await app.close(); }
  });
});
