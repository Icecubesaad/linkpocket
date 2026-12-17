import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

function ensureWritableDir(dir: string): boolean {
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.accessSync(dir, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

function resolveDatabaseUrl(): string {
  const configured = process.env.DATABASE_URL?.trim();
  if (configured) {
    if (configured.startsWith("file:")) {
      const filePart = configured.slice("file:".length).split("?")[0];
      if (filePart && filePart !== ":memory:") {
        const absPath = path.isAbsolute(filePart) ? filePart : path.resolve(process.cwd(), filePart);
        ensureWritableDir(path.dirname(absPath));
      }
    }
    return configured;
  }

  const candidates = ["/data", path.join(process.cwd(), "data")];
  for (const dir of candidates) {
    if (dir === "/data" && !fs.existsSync("/data")) continue;
    if (ensureWritableDir(dir)) {
      const url = `file:${path.join(dir, "linkpocket.db")}`;
      process.env.DATABASE_URL = url;
      return url;
    }
  }

  const tmpDir = path.join(os.tmpdir(), "linkpocket-data");
  ensureWritableDir(tmpDir);
  const fallbackUrl = `file:${path.join(tmpDir, "linkpocket.db")}`;
  process.env.DATABASE_URL = fallbackUrl;
  return fallbackUrl;
}

const databaseUrl = resolveDatabaseUrl();

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  schemaReady?: Promise<void>;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: { db: { url: databaseUrl } },
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export function ensureSchema(): Promise<void> {
  if (!globalForPrisma.schemaReady) {
    globalForPrisma.schemaReady = (async () => {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "Bookmark" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "title" TEXT NOT NULL,
          "url" TEXT NOT NULL,
          "description" TEXT NOT NULL DEFAULT "",
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL
        )
      `);
      await prisma.$executeRawUnsafe(
        `CREATE UNIQUE INDEX IF NOT EXISTS "Bookmark_url_key" ON "Bookmark"("url")`
      );
    })().catch((err) => {
      globalForPrisma.schemaReady = undefined;
      throw err;
    });
  }
  return globalForPrisma.schemaReady;
}
