import "dotenv/config";
import { Pool } from "pg";

// Brise sve tabele i tipove (samo za razvoj!)
async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query(`
    DROP TABLE IF EXISTS grades, plagiarism_reports, submissions, assignments,
      enrollments, courses, users, __migrations CASCADE;
    DROP TYPE IF EXISTS submission_status;
    DROP TYPE IF EXISTS user_role;
  `);
  await pool.end();
  console.log("Baza je ociscena. Pokrenite: npm run db:migrate && npm run db:seed");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
