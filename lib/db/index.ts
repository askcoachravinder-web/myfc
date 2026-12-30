import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Database = NeonHttpDatabase<typeof schema>;

let cached: Database | null = null;

/**
 * Lazy DB client. Throws a clear error when DATABASE_URL is not configured yet
 * (Neon project not created) so callers can fall back to the MVP localStorage mode
 * instead of crashing at import/build time.
 */
export function getDb(): Database {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Create the Neon (Singapore) project, put its connection string in .dev.vars (local) / wrangler secret (prod), then run migrations. See .dev.vars.example."
    );
  }
  cached = drizzle(neon(url), { schema });
  return cached;
}

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export { schema };
