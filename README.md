# SpeciVerse

SpeciVerse is an interactive field guide to wildlife. Browse the species gallery, pick a category, or turn the pages of an animated field book. Each profile pairs a portrait with field notes about where the species lives, what it eats, and how its population is doing in the wild.

## Explore the guide

| Page | What you can do |
| --- | --- |
| [Home](http://localhost:3000/) | Explore the guide and discover species by category. |
| [Species gallery](http://localhost:3000/species) | Browse the collection and open individual profiles. |
| [Field book](http://localhost:3000/book) | Read through the collection with animated page turns. |

These links open your local copy once the development server is running.

## Run locally

You’ll need Node.js 22, npm, and a running PostgreSQL server. From the project root, install dependencies and create a local configuration file if you don’t already have one.

```powershell
npm ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Edit `.env.local` using the variable names in [`.env.example`](.env.example). Keep credentials out of Git.

- **Database** — Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`. Use lowercase letters, digits, and underscores for the database name. Set `DATABASE_URL` to the same local database so the app and setup script use the same data.
- **Staff sessions** — Set `AUTH_SECRET` to a long, random value unique to this installation.
- **Portrait uploads** — Fill in the `CLOUDINARY_*` settings with your Cloudinary account details.
- **Staff email** — Configure `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, and `BREVO_SENDER_NAME` so new staff members can receive their sign-in details.

Initialize the database and start the development server.

```sh
node db/apply.mjs
npm run dev
```

The setup script reads the individual `DB_*` values from `.env.local`. It creates the database if needed and applies [the schema](db/schema.sql) when the `users` table is absent. The PostgreSQL role needs permission to create a database if one doesn’t already exist.

## Add your first species

1. Open [staff registration](http://localhost:3000/auth/register) on a fresh installation. The first account becomes the administrator.
2. [Sign in](http://localhost:3000/auth/login) and open [species management](http://localhost:3000/admin/species).
3. Add a species profile and upload its portrait. Open the [gallery](http://localhost:3000/species) to see the entry.

Administrators can add staff through [user management](http://localhost:3000/admin/users). Media managers can upload species. Only administrators can manage staff accounts.

## Development

SpeciVerse uses the Next.js App Router, React, TypeScript, and Tailwind CSS. PostgreSQL stores staff accounts and species records. Cloudinary hosts portraits, and Brevo delivers account emails.

- [`app/`](app/) contains public pages, staff pages, and API routes.
- [`components/guide/`](components/guide/) contains the gallery, book, and species profiles.
- [`lib/server/`](lib/server/) handles database access, authentication, uploads, and email.
- [`server.mjs`](server.mjs) runs Next.js and handles WebSocket updates.

Run `npm run lint` to check the code. For a production build, run `npm run build` followed by `npm start`.
