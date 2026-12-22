# UniGrade

Veb aplikacija (MVP) za evidenciju radova: predaju, proveru plagijarizma i ocenjivanje studentskih radova.
Projekat iz predmeta na Katedri za elektronsko poslovanje, FON.

**Tehnologije:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL 17 · Drizzle ORM · JWT (httpOnly cookie) · bcrypt · zod

## Pokretanje

```bash
npm install                 # 1. zavisnosti
docker compose up -d        # 2. baza (Docker)
cp .env.example .env        # 3. konfiguracija (Windows: copy .env.example .env); promeniti JWT_SECRET
npm run db:migrate          # 4. migracije
npm run db:seed             #    pocetni podaci
npm run dev                 # 5. http://localhost:3000
```

Dodatne komande: `npm run db:reset` (brise sve tabele), `npm run build`, `npm start`.

## Test nalozi (posle `npm run db:seed`)

| Uloga | E-mail | Lozinka |
|---|---|---|
| Administrator | admin@fon.rs | Test1234! |
| Profesor | marko.petrovic@fon.rs | Test1234! |
| Student | jana.radivojevic@student.fon.rs | Test1234! |
| Student (prva prijava) | milica.stankovic@student.fon.rs | UniGrade#2026 (genericka lozinka, aplikacija traži promenu) |

## Nalozi i prva prijava

Nema samoregistracije. Nalog kreira administrator (stranica *Korisnici*); novi nalog dobija genericku lozinku iz `DEFAULT_PASSWORD` (`.env`) i korisnik je mora promeniti pri prvoj prijavi. Studente na predmete upisuje profesor predmeta ili administrator, a predmete kreira samo administrator. Administrator moze da vrati lozinku na genericku (*Reset lozinke*).

## Provera plagijarizma

Aplikacija kombinuje dve provere i prikazuje vecu vrednost:

1. **Eksterni API** – [Winston AI Plagiarism API](https://docs.gowinston.ai) (`POST /v2/plagiarism`).
   Aktivira se postavljanjem `PLAGIARISM_API_KEY` u `.env`. Provera trazi najmanje 100 karaktera teksta.
2. **Interno poredjenje** – shingle (5-gram) poredjenje sa radovima ostalih studenata na istom predmetu.
   Radi uvek, i kada eksterni API nije podesen ili nije dostupan.

## REST API (pregled)

| Metoda | Ruta | Pristup |
|---|---|---|
| POST | `/api/auth/login` · `/api/auth/logout` | javno / prijavljen |
| GET | `/api/auth/me` | javno |
| PUT | `/api/auth/change-password` | prijavljen (radi i dok je lozinka genericka) |
| GET, POST | `/api/users` | ADMIN (GET: i PROFESOR za studente) |
| PATCH, DELETE | `/api/users/:id` | ADMIN |
| GET | `/api/courses` | prijavljen (student: samo upisani predmeti) |
| POST | `/api/courses` | ADMIN |
| GET | `/api/courses/:id` | admin / profesor predmeta / upisani student |
| PUT, DELETE | `/api/courses/:id` | ADMIN |
| GET, POST | `/api/courses/:id/enrollments` | upravljac predmeta (profesor predmeta, ADMIN) |
| DELETE | `/api/courses/:id/enrollments/:studentId` | upravljac predmeta |
| GET, POST | `/api/assignments` | clan predmeta / upravljac |
| GET, PUT, DELETE | `/api/assignments/:id` | clan predmeta / upravljac |
| GET, POST | `/api/submissions` | zavisno od role / STUDENT |
| GET, DELETE | `/api/submissions/:id` | vlasnik / upravljac |
| GET | `/api/submissions/:id/file` | vlasnik / upravljac |
| GET, POST | `/api/submissions/:id/plagiarism` | upravljac |
| GET | `/api/submissions/:id/plagiarism/report` | upravljac (HTML izvestaj) |
| PUT, DELETE | `/api/submissions/:id/grade` | upravljac |
| GET | `/api/stats` | prijavljen |

*Upravljac* = ADMIN ili profesor koji predaje dati predmet. Sve greske se vracaju kao JSON `{ "error": "...", "details": ... }`.
