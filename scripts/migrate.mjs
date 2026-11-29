// Applies prisma/migrations/*/migration.sql in order, once each.
// Runs without Prisma's schema-engine binary, so it works in any build
// environment (Vercel, Docker, CI). Safe to run on every deploy.
import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.warn("[migrate] DATABASE_URL is not set, skipping migrations.");
  process.exit(0);
}

const dir = path.resolve("prisma/migrations");
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query(`CREATE TABLE IF NOT EXISTS "_nx_migrations" (name TEXT PRIMARY KEY, applied_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
  await client.query("SELECT pg_advisory_lock(727274)");
  const done = new Set((await client.query(`SELECT name FROM "_nx_migrations"`)).rows.map((r) => r.name));
  const names = (await readdir(dir, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  for (const name of names) {
    if (done.has(name)) continue;
    const sql = await readFile(path.join(dir, name, "migration.sql"), "utf8");
    console.log(`[migrate] applying ${name}`);
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query(`INSERT INTO "_nx_migrations"(name) VALUES ($1)`, [name]);
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    }
  }
  console.log("[migrate] database is up to date");
} finally {
  await client.query("SELECT pg_advisory_unlock(727274)").catch(() => {});
  await client.end();
}
