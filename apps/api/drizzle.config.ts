import { defineConfig } from "drizzle-kit";

// Schema/migration parity checks for the D1 database (SQLite dialect).
// Wrangler owns applying `migrations/`; drizzle-kit is only used to verify the
// TypeScript schema against those SQL files.
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema.ts",
  out: "./migrations",
});
