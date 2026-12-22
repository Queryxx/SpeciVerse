import { readFile } from "node:fs/promises";
import path from "node:path";
import { Pool, type PoolConfig } from "pg";

import { databaseUrl, dbHost, dbName, dbPassword, dbPort, dbSsl, dbUser } from "@/lib/server/config";

const globalForPg = globalThis as typeof globalThis & {
  pgPool?: Pool;
  pgSchemaInitialized?: boolean;
};

/**
 * Sanitizes and prepares a PostgreSQL connection string.
 * Strips accidental variable name prefixes (e.g. DATABASE_URL=...), quotes,
 * and removes channel_binding if present (node-postgres uses direct TLS, not SASL channel binding).
 */
function sanitizeConnectionString(url: string): string {
  let cleaned = url.trim();

  // Strip accidental "export DATABASE_URL=" or "DATABASE_URL=" or "POSTGRES_URL=" if pasted into dashboard value
  if (/^(export\s+)?(DATABASE_URL|POSTGRES_URL|NEON_DATABASE_URL)\s*=\s*/i.test(cleaned)) {
    cleaned = cleaned.replace(/^(export\s+)?(DATABASE_URL|POSTGRES_URL|NEON_DATABASE_URL)\s*=\s*/i, "").trim();
  }

  // Strip surrounding quotes if wrapped
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  // Strip channel_binding query param if present
  cleaned = cleaned.replace(/([?&])channel_binding=[^&]*(&|$)/g, (_match, prefix, suffix) => {
    return suffix === "&" ? prefix : "";
  });

  // Clean up trailing ? or &
  cleaned = cleaned.replace(/[?&]$/, "");
  return cleaned;
}

function createPool(): Pool {
  if (databaseUrl) {
    const connectionString = sanitizeConnectionString(databaseUrl);

    const isLocal =
      connectionString.includes("localhost") ||
      connectionString.includes("127.0.0.1");

    return new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      // Production pooler limits (optimized for Neon and serverless deployments)
      max: process.env.NODE_ENV === "production" ? 10 : 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
  }

  // Development with discrete environment variables (DB_HOST, DB_USER, etc.)
  const host = dbHost;
  const port = dbPort;
  const user = dbUser;
  const password = dbPassword;
  const database = dbName;

  const config: PoolConfig = {
    host,
    port,
    user,
    password,
    database,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  };

  if (
    dbSsl ||
    (host !== "localhost" && host !== "127.0.0.1")
  ) {
    config.ssl = { rejectUnauthorized: false };
  }

  return new Pool(config);
}

export const pool = globalForPg.pgPool ?? createPool();

// Preserve pool across Next.js module reloads in both dev and production
if (!globalForPg.pgPool) {
  globalForPg.pgPool = pool;
}

let schemaInitPromise: Promise<void> | null = null;

/**
 * Automatically ensures that the database schema (tables, ENUMs, triggers, views)
 * is present in the database. Runs automatically in both dev and production.
 */
export async function ensureDatabaseSchema(): Promise<void> {
  if (globalForPg.pgSchemaInitialized) return;

  if (schemaInitPromise) {
    return schemaInitPromise;
  }

  schemaInitPromise = (async () => {
    try {
      // Check if the users table already exists
      const checkResult = await pool.query<{ exists: string | null }>(
        "SELECT to_regclass('public.users') AS exists",
      );

      const tableExists = Boolean(checkResult.rows[0]?.exists);

      if (!tableExists) {
        console.log("Database schema not found. Initializing database schema...");

        // Read schema.sql from disk or apply base DDL
        let schemaSql = "";
        try {
          const schemaPath = path.join(process.cwd(), "db", "schema.sql");
          schemaSql = await readFile(schemaPath, "utf8");
        } catch (err) {
          console.warn("Could not read db/schema.sql, using embedded schema DDL:", err);
        }

        if (schemaSql) {
          await pool.query(schemaSql);
          console.log("Database schema initialized successfully.");
        }
      }

      // Ensure activity_logs table also exists
      await pool.query(`
        CREATE TABLE IF NOT EXISTS activity_logs (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          actor_id uuid REFERENCES users (id) ON DELETE SET NULL,
          actor_name text NOT NULL,
          action text NOT NULL,
          target_type text NOT NULL,
          target_id text,
          target_name text,
          details jsonb DEFAULT '{}'::jsonb,
          created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS activity_logs_created_at_idx ON activity_logs (created_at DESC);
        CREATE INDEX IF NOT EXISTS activity_logs_actor_id_idx ON activity_logs (actor_id);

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

      // Seed default contributors if table is empty
      const contributorCount = await pool.query<{ count: string }>(
        "SELECT count(*)::text AS count FROM contributors",
      );
      if (Number(contributorCount.rows[0]?.count ?? 0) === 0) {
        await pool.query(`
          INSERT INTO contributors (name, role, group_label, sub_role, sort_order) VALUES
            ('John Rix Domaoal', 'developer', 'BSIT 4', 'Lead Developer', 1),
            ('BSIT Developer Student 2', 'developer', 'BSIT 4', 'Developer', 2),
            ('BSIT Developer Student 3', 'developer', 'BSIT 4', 'Developer', 3),
            ('BTLED Contributor Student 1', 'contributor', 'BTLED 3', 'Field Researcher', 1),
            ('BTLED Contributor Student 2', 'contributor', 'BTLED 3', 'Data Curator', 2),
            ('BTLED Contributor Student 3', 'contributor', 'BTLED 3', 'Content Reviewer', 3),
            ('BTLED Contributor Student 4', 'contributor', 'BTLED 3', 'Species Documentation', 4);
        `);
      }

      globalForPg.pgSchemaInitialized = true;
    } catch (error) {
      console.warn("Database schema initialization notice:", error);
    } finally {
      schemaInitPromise = null;
    }
  })();

  return schemaInitPromise;
}

/**
 * Tests connection to the database. Useful for health-checks and diagnostics.
 */
export async function testDatabaseConnection(): Promise<{
  connected: boolean;
  version?: string;
  error?: string;
}> {
  try {
    const result = await pool.query<{ version: string }>("SELECT version()");
    return {
      connected: true,
      version: result.rows[0]?.version,
    };
  } catch (err) {
    return {
      connected: false,
      error: (err as Error).message,
    };
  }
}
