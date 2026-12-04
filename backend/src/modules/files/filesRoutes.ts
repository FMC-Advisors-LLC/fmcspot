import { FastifyInstance } from "fastify";
import { createWriteStream } from "node:fs";
import { mkdir, unlink, stat } from "node:fs/promises";
import { pipeline as streamPipeline } from "node:stream/promises";
import { createReadStream } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";

/**
 * File attachments.
 *
 * Files are written to STORAGE_DIR (default: <backend>/storage). The name on
 * disk is always generated server-side, so a hostile filename cannot escape the
 * storage directory. The original name is kept in the database for display and
 * is sanitised again when it is sent back in Content-Disposition.
 */

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

function storageDir(): string {
  return process.env.STORAGE_DIR || path.join(process.cwd(), "storage");
}

/** Strip any directory component and control characters from a client filename. */
function safeDisplayName(name: string): string {
  const base = path.basename(name || "file");
  // Remove anything that could break a header or a filesystem path.
  return base.replace(/[\u0000-\u001f\u007f"\\/]/g, "_").slice(0, 200) || "file";
}

/** Build a Content-Disposition value that is safe for non-ASCII names. */
function contentDisposition(filename: string): string {
  const ascii = filename.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "'");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

export async function registerFilesRoutes(app: FastifyInstance) {
  const dir = storageDir();
  await mkdir(dir, { recursive: true });

  // ─── Upload ────────────────────────────────────────────
  app.post("/api/files", async (request: any, reply: any) => {
    const data = await request.file();
    if (!data) {
      return reply.code(400).send({ error: "No file provided" });
    }

    const originalName = safeDisplayName(data.filename);
    const storedName = `${randomUUID()}${path.extname(originalName)}`;
    const destination = path.join(dir, storedName);

    // Stream to disk, enforcing the size limit as we go.
    let size = 0;
    let tooLarge = false;
    data.file.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_FILE_SIZE) tooLarge = true;
    });

    try {
      await streamPipeline(data.file, createWriteStream(destination));
    } catch (err) {
      await unlink(destination).catch(() => {});
      return reply.code(500).send({ error: "Failed to store file" });
    }

    if (tooLarge || data.file.truncated) {
      await unlink(destination).catch(() => {});
      return reply.code(413).send({
        error: `File exceeds the ${MAX_FILE_SIZE / (1024 * 1024)}MB limit`,
      });
    }

    // Optional links come in as multipart fields alongside the file.
    const fields = (data.fields || {}) as Record<string, any>;
    const fieldValue = (key: string): string | null => {
      const f = fields[key];
      if (!f) return null;
      const v = Array.isArray(f) ? f[0]?.value : f.value;
      return v ? String(v) : null;
    };

    const file = await app.prisma.file.create({
      data: {
        name: originalName,
        storedName,
        path: destination,
        mimeType: data.mimetype || "application/octet-stream",
        size: BigInt(size),
        uploadedBy: (request.user as any)?.id ?? null,
        contactId: fieldValue("contactId"),
        companyId: fieldValue("companyId"),
        dealId: fieldValue("dealId"),
      },
    });

    // BigInt is not JSON-serialisable, so send size as a number.
    return reply.code(201).send({ ...file, size: Number(file.size) });
  });

  // ─── List ──────────────────────────────────────────────
  app.get("/api/files", async (request: any, reply: any) => {
    const { contactId, companyId, dealId } = request.query as Record<string, string>;
    const where: Record<string, string> = {};
    if (contactId) where.contactId = contactId;
    if (companyId) where.companyId = companyId;
    if (dealId) where.dealId = dealId;

    const files = await app.prisma.file.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
    return reply.send(files.map((f: any) => ({ ...f, size: Number(f.size) })));
  });

  // ─── Download ──────────────────────────────────────────
  app.get("/api/files/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const file = await app.prisma.file.findUnique({ where: { id } });
    if (!file) {
      return reply.code(404).send({ error: "File not found" });
    }

    // storedName is generated server-side, but re-resolve and confirm the
    // result stays inside the storage directory before opening it.
    const filePath = path.resolve(dir, file.storedName);
    if (!filePath.startsWith(path.resolve(dir) + path.sep)) {
      return reply.code(400).send({ error: "Invalid file path" });
    }

    try {
      await stat(filePath);
    } catch {
      return reply.code(404).send({ error: "File is missing from storage" });
    }

    reply
      .header("Content-Type", file.mimeType)
      .header("Content-Length", String(file.size))
      .header("Content-Disposition", contentDisposition(file.name));

    return reply.send(createReadStream(filePath));
  });

  // ─── Delete ────────────────────────────────────────────
  app.delete("/api/files/:id", async (request: any, reply: any) => {
    const { id } = request.params as { id: string };
    const file = await app.prisma.file.findUnique({ where: { id } });
    if (!file) {
      return reply.code(404).send({ error: "File not found" });
    }

    const filePath = path.resolve(dir, file.storedName);
    if (filePath.startsWith(path.resolve(dir) + path.sep)) {
      await unlink(filePath).catch(() => {});
    }
    await app.prisma.file.delete({ where: { id } });

    return reply.send({ message: "File deleted" });
  });
}
