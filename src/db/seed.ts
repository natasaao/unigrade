import "dotenv/config";
import bcrypt from "bcrypt";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { assignments, courses, enrollments, grades, submissions, users } from "@/db/schema";
import { runPlagiarismCheck } from "@/lib/plagiarism";
import { UPLOAD_DIR } from "@/lib/upload";
import { DEFAULT_PASSWORD } from "@/lib/defaults";

const PASSWORD = "Test1234!";

const TEXT_ORIGINAL =
  "Elektronsko poslovanje obuhvata kupovinu i prodaju proizvoda i usluga putem interneta, kao i razmenu podataka izmedju poslovnih partnera. " +
  "Najvazniji modeli su B2C, B2B i C2C, a svaki od njih ima sopstvene zahteve u pogledu bezbednosti placanja i logistike isporuke. " +
  "Razvoj mobilnih uredjaja dodatno je ubrzao rast online trgovine, jer kupci mogu da naruce proizvod u bilo kom trenutku. " +
  "Uspesna prodavnica mora da obezbedi pouzdan sistem placanja, jasnu politiku povracaja robe i brzu korisnicku podrsku.";

// Gotovo identican tekst (simulacija prepisivanja) - interna provera treba da ga oznaci
const TEXT_COPIED =
  "Elektronsko poslovanje obuhvata kupovinu i prodaju proizvoda i usluga putem interneta, kao i razmenu podataka izmedju poslovnih partnera. " +
  "Najvazniji modeli su B2C, B2B i C2C, a svaki od njih ima sopstvene zahteve u pogledu bezbednosti placanja i logistike isporuke. " +
  "Razvoj mobilnih uredjaja dodatno je ubrzao rast online trgovine, jer kupci mogu da naruce proizvod u bilo kom trenutku. " +
  "Zakljucak je da je poverenje kupaca kljucni faktor uspeha.";

const TEXT_DIFFERENT =
  "Sistemi za upravljanje odnosima sa klijentima omogucavaju kompaniji da prati celokupnu komunikaciju sa kupcima na jednom mestu. " +
  "Analiza ponasanja korisnika pomaze u segmentaciji trzista i u personalizaciji ponude, sto direktno utice na lojalnost i na ponovnu kupovinu. " +
  "Integracija CRM sistema sa e-mail marketingom i drustvenim mrezama smanjuje troskove akvizicije novih klijenata.";

async function writeFile(text: string) {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const storedName = `${crypto.randomUUID()}.txt`;
  await fs.writeFile(path.join(UPLOAD_DIR, storedName), text, "utf8");
  return { storedName, size: Buffer.byteLength(text) };
}

async function main() {
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, "admin@fon.rs"));
  if (existing) {
    console.log("Seed je vec izvrsen (admin@fon.rs postoji). Za cist start: npm run db:reset");
    process.exit(0);
  }

  const passHash = await bcrypt.hash(PASSWORD, 10);
  const defaultHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  await db.insert(users).values({ name: "Administrator", email: "admin@fon.rs", passHash, role: "ADMIN", mustChangePassword: false });
  const [prof1, prof2] = await db.insert(users).values([
    { name: "Prof. Marko Petrovic", email: "marko.petrovic@fon.rs", passHash, role: "PROFESOR", mustChangePassword: false },
    { name: "Prof. Ivana Jovanovic", email: "ivana.jovanovic@fon.rs", passHash, role: "PROFESOR", mustChangePassword: false },
  ]).returning();
  const students = await db.insert(users).values([
    { name: "Jana Radivojević", email: "jana.radivojevic@student.fon.rs", passHash, role: "STUDENT", mustChangePassword: false, indexNumber: "2022/0101" },
    { name: "Nataša Ostojić", email: "natasa.ostojic@student.fon.rs", passHash, role: "STUDENT", mustChangePassword: false, indexNumber: "2022/0102" },
    { name: "Nikola Djordjevic", email: "nikola.djordjevic@student.fon.rs", passHash, role: "STUDENT", mustChangePassword: false, indexNumber: "2022/0103" },
    // Demo: nalog sa generickom lozinkom (obavezna promena pri prvoj prijavi)
    { name: "Milica Stankovic", email: "milica.stankovic@student.fon.rs", passHash: defaultHash, role: "STUDENT", indexNumber: "2022/0104", mustChangePassword: true },
  ]).returning();

  const [c1, c2, c3] = await db.insert(courses).values([
    { code: "EP", name: "Elektronsko poslovanje", description: "Osnove e-commerce sistema, modela poslovanja i placanja.", semester: "5", professorId: prof1.id },
    { code: "CRM", name: "Upravljanje odnosima sa klijentima", description: "CRM strategije i alati.", semester: "6", professorId: prof1.id },
    { code: "UIS", name: "Upravljanje informacionim sistemima", description: "Planiranje i upravljanje IS u organizaciji.", semester: "5", professorId: prof2.id },
  ]).returning();

  await db.insert(enrollments).values([
    ...students.map((s) => ({ courseId: c1.id, studentId: s.id })),
    { courseId: c2.id, studentId: students[0].id },
    { courseId: c2.id, studentId: students[1].id },
    { courseId: c3.id, studentId: students[0].id },
  ]);

  const day = 24 * 60 * 60 * 1000;
  const [a1] = await db.insert(assignments).values([
    { courseId: c1.id, title: "Seminarski rad: modeli e-poslovanja", description: "Opisati B2B, B2C i C2C modele sa primerima. Format: PDF, DOCX ili TXT.", deadline: new Date(Date.now() + 14 * day), maxPoints: 100 },
    { courseId: c1.id, title: "Domaci zadatak 1: sistemi placanja", description: "Uporediti tri sistema online placanja.", deadline: new Date(Date.now() + 3 * day), maxPoints: 20 },
    { courseId: c2.id, title: "Studija slucaja: CRM implementacija", description: "Analizirati jedan primer uvodjenja CRM-a.", deadline: new Date(Date.now() + 21 * day), maxPoints: 50 },
  ]).returning();

  // Predati radovi (fajlovi se stvarno upisuju u UPLOAD_DIR)
  const inputs = [
    { student: students[0], text: TEXT_ORIGINAL, name: "seminarski_jana.txt" },
    { student: students[1], text: TEXT_COPIED, name: "seminarski_natasa.txt" },
    { student: students[2], text: TEXT_DIFFERENT, name: "seminarski_nikola.txt" },
  ];
  const created: { id: string }[] = [];
  for (const i of inputs) {
    const f = await writeFile(i.text);
    const [s] = await db.insert(submissions).values({
      assignmentId: a1.id, studentId: i.student.id, fileName: i.name, storedName: f.storedName,
      mimeType: "text/plain", fileSize: f.size, extractedText: i.text,
    }).returning({ id: submissions.id });
    created.push(s);
  }
  for (const s of created) await runPlagiarismCheck(s.id);

  // Jedna ocena za demonstraciju
  await db.insert(grades).values({ submissionId: created[0].id, points: 86, comment: "Dobar rad, nedostaje vise primera.", gradedBy: prof1.id });
  await db.update(submissions).set({ status: "GRADED" }).where(eq(submissions.id, created[0].id));

  console.log("Seed zavrsen.");
  console.log(`  ADMIN:     admin@fon.rs / ${PASSWORD}`);
  console.log(`  PROFESOR: marko.petrovic@fon.rs / ${PASSWORD}`);
  console.log(`  STUDENT:   jana.radivojevic@student.fon.rs / ${PASSWORD}`);
  console.log(`  STUDENT (prva prijava, mora promeniti lozinku): milica.stankovic@student.fon.rs / ${DEFAULT_PASSWORD}`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
