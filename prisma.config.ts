// Prisma 6+ config file. Replaces the deprecated `package.json#prisma` block.
// See: https://pris.ly/prisma-config
//
// - `schema` points the Prisma CLI at our data model.
// - `migrations.seed` tells `prisma db seed` how to invoke `prisma/seed.ts`.
//
// Note: Prisma 6 stops auto-loading `.env` when a config file is present.
// We use Node 22's built-in `process.loadEnvFile()` to keep DATABASE_URL
// available to the CLI without adding a `dotenv` dependency.
import path from "node:path";
import type { PrismaConfig } from "prisma";

try {
  process.loadEnvFile(".env");
} catch {
  // No .env file — that's fine in CI/prod where env vars are injected directly.
}

export default {
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
} satisfies PrismaConfig;
