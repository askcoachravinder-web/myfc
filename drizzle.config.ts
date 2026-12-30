import { defineConfig } from "drizzle-kit";

/**
 * Migrations against Neon Postgres. Needs DATABASE_URL in the environment:
 *   DATABASE_URL=postgresql://... npx drizzle-kit generate
 *   DATABASE_URL=postgresql://... npx drizzle-kit migrate
 */
export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});
