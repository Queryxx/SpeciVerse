import { readFileSync, existsSync } from "node:fs";
import { Client } from "pg";

function loadEnv(filepath) {
  if (!existsSync(filepath)) return {};
  const env = {};
  for (const line of readFileSync(filepath, "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator === -1) continue;
    env[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
  }
  return env;
}

const envLocal = loadEnv(new URL("../.env.local", import.meta.url));
const envProd = loadEnv(new URL("../.env.production", import.meta.url));

async function migrateTarget(name, clientConfig) {
  console.log(`Migrating ${name}...`);
  const client = new Client(clientConfig);
  try {
    await client.connect();
    await client.query(`
      CREATE TABLE IF NOT EXISTS contributors (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL,
        role text NOT NULL DEFAULT 'contributor',
        group_label text NOT NULL DEFAULT 'BTLED 3',
        sub_role text NOT NULL DEFAULT '',
        sort_order integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS contributors_role_sort_idx ON contributors (role, sort_order ASC, created_at ASC);
    `);

    const countRes = await client.query("SELECT count(*)::text AS count FROM contributors");
    if (Number(countRes.rows[0]?.count ?? 0) === 0) {
      await client.query(`
        INSERT INTO contributors (name, role, group_label, sub_role, sort_order) VALUES
          ('John Rix Domaoal', 'developer', 'BSIT 4', 'Lead Developer', 1),
          ('BSIT Developer Student 2', 'developer', 'BSIT 4', 'Developer', 2),
          ('BSIT Developer Student 3', 'developer', 'BSIT 4', 'Developer', 3),
          ('BTLED Contributor Student 1', 'contributor', 'BTLED 3', 'Field Researcher', 1),
          ('BTLED Contributor Student 2', 'contributor', 'BTLED 3', 'Data Curator', 2),
          ('BTLED Contributor Student 3', 'contributor', 'BTLED 3', 'Content Reviewer', 3),
          ('BTLED Contributor Student 4', 'contributor', 'BTLED 3', 'Species Documentation', 4);
      `);
      console.log(`[${name}] contributors table created and seeded.`);
    } else {
      console.log(`[${name}] contributors table exists with ${countRes.rows[0].count} records.`);
    }
  } catch (err) {
    console.error(`[${name}] migration error:`, err.message);
  } finally {
    await client.end().catch(() => {});
  }
}

// 1. Local Postgres from .env.local
if (envLocal.DATABASE_URL) {
  let url = envLocal.DATABASE_URL.replace(/([?&])channel_binding=[^&]*(&|$)/g, "$1").replace(/[?&]$/, "");
  await migrateTarget("local-url", { connectionString: url, ssl: url.includes("sslmode=require") ? { rejectUnauthorized: false } : false });
} else if (envLocal.DB_HOST) {
  await migrateTarget("local-config", {
    host: envLocal.DB_HOST,
    port: Number(envLocal.DB_PORT ?? 5432),
    user: envLocal.DB_USER,
    password: envLocal.DB_PASSWORD,
    database: envLocal.DB_NAME ?? "webspeci",
  });
}

// 2. Production Neon from .env.production
if (envProd.DATABASE_URL) {
  let url = envProd.DATABASE_URL.replace(/([?&])channel_binding=[^&]*(&|$)/g, "$1").replace(/[?&]$/, "");
  await migrateTarget("neon-production", { connectionString: url, ssl: { rejectUnauthorized: false } });
}
