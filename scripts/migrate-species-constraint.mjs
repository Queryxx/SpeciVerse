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

async function updateConstraint(name, clientConfig) {
  console.log(`Updating constraint in ${name}...`);
  const client = new Client(clientConfig);
  try {
    await client.connect();
    // Drop existing strict constraint
    await client.query(`
      ALTER TABLE species DROP CONSTRAINT IF EXISTS species_cloudinary_secure_url_check;
      ALTER TABLE species ADD CONSTRAINT species_cloudinary_secure_url_check
        CHECK (cloudinary_secure_url ~* '^(https?://|data:image/|/uploads/)');
    `);
    console.log(`[${name}] Constraint successfully updated to allow https, data-uri, and /uploads.`);
  } catch (err) {
    console.error(`[${name}] error:`, err.message);
  } finally {
    await client.end().catch(() => {});
  }
}

if (envLocal.DATABASE_URL) {
  let url = envLocal.DATABASE_URL.replace(/([?&])channel_binding=[^&]*(&|$)/g, "$1").replace(/[?&]$/, "");
  await updateConstraint("local-url", { connectionString: url, ssl: url.includes("sslmode=require") ? { rejectUnauthorized: false } : false });
} else if (envLocal.DB_HOST) {
  await updateConstraint("local-config", {
    host: envLocal.DB_HOST,
    port: Number(envLocal.DB_PORT ?? 5432),
    user: envLocal.DB_USER,
    password: envLocal.DB_PASSWORD,
    database: envLocal.DB_NAME ?? "webspeci",
  });
}

if (envProd.DATABASE_URL) {
  let url = envProd.DATABASE_URL.replace(/([?&])channel_binding=[^&]*(&|$)/g, "$1").replace(/[?&]$/, "");
  await updateConstraint("neon-production", { connectionString: url, ssl: { rejectUnauthorized: false } });
}
