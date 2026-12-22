import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

// Jednostavan migrator: izvrsava .sql fajlove iz src/db/migrations redom,
// a primenjene migracije belezi u tabeli __migrations.
async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS __migrations (
      name varchar(255) PRIMARY KEY,
      applied_at timestamp NOT NULL DEFAULT now()
    )`);

  const dir = path.join(process.cwd(), "src", "db", "migrations");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  const applied = new Set(
    (await pool.query<{ name: string }>("SELECT name FROM __migrations")).rows.map((r) => r.name),
  );

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`- preskacem ${file} (vec primenjena)`);
      continue;
    }
    const sqlText = fs.readFileSync(path.join(dir, file), "utf8");
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(sqlText);
      await client.query("INSERT INTO __migrations (name) VALUES ($1)", [file]);
      await client.query("COMMIT");
      console.log(`+ primenjena ${file}`);
    } catch (err) {
      await client.query("ROLLBACK");
      console.error(`Greska u migraciji ${file}`);
      throw err;
    } finally {
      client.release();
    }
  }

  await pool.end();
  console.log("Migracije zavrsene.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
