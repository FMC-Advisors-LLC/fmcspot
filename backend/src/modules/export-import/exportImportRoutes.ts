import { FastifyInstance } from "fastify";
import { PrismaClient } from "@prisma/client";
import * as XLSX from "xlsx";

const prisma = new PrismaClient();

export async function registerExportImportRoutes(app: FastifyInstance) {
  // GET /api/export/contacts — Export contacts to CSV/Excel
  app.get("/api/export/contacts", async (request: any, reply: any) => {
    try {
      const userId = request.user?.id;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const format = (request.query.format as string) || "csv";
      const contacts = await prisma.contact.findMany({ where: { userId } });

      if (format === "excel") {
        const worksheet = XLSX.utils.json_to_sheet(contacts);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Contacts");
        const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

        reply.header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        reply.header("Content-Disposition", "attachment; filename=contacts.xlsx");
        return reply.send(buffer);
      } else {
        const csv = convertToCSV(contacts);
        reply.header("Content-Type", "text/csv");
        reply.header("Content-Disposition", "attachment; filename=contacts.csv");
        return reply.send(csv);
      }
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Export failed" });
    }
  });

  // GET /api/export/companies — Export companies to CSV/Excel
  app.get("/api/export/companies", async (request: any, reply: any) => {
    try {
      const userId = request.user?.id;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const format = (request.query.format as string) || "csv";
      const companies = await prisma.company.findMany({ where: { userId } });

      if (format === "excel") {
        const worksheet = XLSX.utils.json_to_sheet(companies);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Companies");
        const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

        reply.header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        reply.header("Content-Disposition", "attachment; filename=companies.xlsx");
        return reply.send(buffer);
      } else {
        const csv = convertToCSV(companies);
        reply.header("Content-Type", "text/csv");
        reply.header("Content-Disposition", "attachment; filename=companies.csv");
        return reply.send(csv);
      }
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Export failed" });
    }
  });

  // GET /api/export/deals — Export deals to CSV/Excel
  app.get("/api/export/deals", async (request: any, reply: any) => {
    try {
      const userId = request.user?.id;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const format = (request.query.format as string) || "csv";
      const deals = await prisma.deal.findMany({ where: { userId } });

      if (format === "excel") {
        const worksheet = XLSX.utils.json_to_sheet(deals);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Deals");
        const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

        reply.header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        reply.header("Content-Disposition", "attachment; filename=deals.xlsx");
        return reply.send(buffer);
      } else {
        const csv = convertToCSV(deals);
        reply.header("Content-Type", "text/csv");
        reply.header("Content-Disposition", "attachment; filename=deals.csv");
        return reply.send(csv);
      }
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Export failed" });
    }
  });

  // POST /api/import/contacts — Import contacts from CSV/Excel
  app.post("/api/import/contacts", async (request: any, reply: any) => {
    try {
      const userId = request.user?.id;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const data = request.body as any[];
      
      if (!Array.isArray(data) || data.length === 0) {
        return reply.code(400).send({ error: "Invalid data format" });
      }

      const contacts = data.map((row: any) => ({
        ...row,
        userId,
      }));

      const result = await prisma.contact.createMany({
        data: contacts,
        skipDuplicates: true,
      });

      return reply.send({
        success: true,
        imported: result.count,
        message: `Imported ${result.count} contacts`,
      });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Import failed" });
    }
  });

  // POST /api/import/companies — Import companies from CSV/Excel
  app.post("/api/import/companies", async (request: any, reply: any) => {
    try {
      const userId = request.user?.id;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const data = request.body as any[];
      
      if (!Array.isArray(data) || data.length === 0) {
        return reply.code(400).send({ error: "Invalid data format" });
      }

      const companies = data.map((row: any) => ({
        ...row,
        userId,
      }));

      const result = await prisma.company.createMany({
        data: companies,
        skipDuplicates: true,
      });

      return reply.send({
        success: true,
        imported: result.count,
        message: `Imported ${result.count} companies`,
      });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Import failed" });
    }
  });
}

function convertToCSV(data: any[]): string {
  if (data.length === 0) return "";

  const headers = Object.keys(data[0]);
  const csvRows = [headers.join(",")];

  for (const row of data) {
    const values = headers.map((header) => {
      const value = row[header];
      // Escape commas and quotes
      if (typeof value === "string" && (value.includes(",") || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    });
    csvRows.push(values.join(","));
  }

  return csvRows.join("\n");
}