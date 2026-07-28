// Prisma client singleton.
//
// In Next.js dev mode, every hot reload re-evaluates modules. Naively
// constructing `new PrismaClient()` at module scope would spawn a fresh
// connection pool on every save, exhausting Postgres in minutes. The standard
// fix is to stash the client on `globalThis` so hot reloads reuse it.
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    // Log slow queries in dev. Silent in prod to keep App Service logs clean.
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}