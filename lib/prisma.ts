import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

function resolveDatabaseUrl(): string {
  const configured = process.env.DATABASE_URL?.trim();
  if (configured) {
    if (configured.startsWith("file:")) {
      const filePart = configured.slice("file:".length).split("?")[0];
      if (filePart && filePart !== ":memory:") {
        const absPath = path.isAbsolute(filePart) ? filePart : path.resolve(process.cwd(), filePart);
        fs.mkdirSync(path.dirname(absPath), { recursive: true });
      }
    }
    return configured;
  }

  let dataDir = path.join(process.cwd(), "data");
  try {
    if (fs.existsSync("/data") && fs.statSync("/data").isDirectory()) {
      fs.accessSync("/data", fs.constants.W_OK);
      dataDir = "/data";
    }
  } catch {
    // Fall back to ./data inside the working directory.
  }

  fs.mkdirSync(dataDir, { recursive: true });
  const fallbackUrl = `file:${path.join(dataDir, "linkpocket.db")}`;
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
