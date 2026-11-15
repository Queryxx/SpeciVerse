import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pool } from "@/lib/server/db";

export type LogAction =
  | "create_species"
  | "delete_species"
  | "create_user"
  | "delete_user"
  | "update_role"
  | "change_password"
  | "login"
  | "contributor_created"
  | "contributor_updated"
  | "contributor_deleted";

export type LogTargetType = "species" | "user" | "self" | "contributor";

export type LogEntry = {
  id: string;
  actorId: string | null;
  actorName: string;
  action: LogAction;
  targetType: LogTargetType;
  targetId: string | null;
  targetName: string | null;
  details: Record<string, unknown>;
  createdAt: string;
};

type LogRow = {
  id: string;
  actor_id: string | null;
  actor_name: string;
  action: LogAction;
  target_type: LogTargetType;
  target_id: string | null;
  target_name: string | null;
  details: Record<string, unknown>;
  created_at: Date;
};

const fileDbPath = path.join(process.cwd(), "data", "db", "activity-logs.json");

let ensuredTable = false;
async function ensureTable() {
  if (ensuredTable) return;
  try {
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
    `);
    ensuredTable = true;
  } catch (err) {
    // DB might be down or file-based mode
    console.warn("Could not ensure activity_logs table in Postgres:", err);
  }
}

async function readFileLogs(): Promise<LogEntry[]> {
  try {
    const raw = await readFile(fileDbPath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function appendFileLog(entry: LogEntry) {
  try {
    await mkdir(path.dirname(fileDbPath), { recursive: true });
    const logs = await readFileLogs();
    logs.unshift(entry);
    // Keep last 500 logs in JSON fallback
    if (logs.length > 500) logs.length = 500;
    await writeFile(fileDbPath, JSON.stringify(logs, null, 2));
  } catch (err) {
    console.error("Failed to write to fallback activity-logs.json:", err);
  }
}

function toLogEntry(row: LogRow): LogEntry {
  return {
    id: row.id,
    actorId: row.actor_id,
    actorName: row.actor_name,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id,
    targetName: row.target_name,
    details: row.details ?? {},
    createdAt: row.created_at.toISOString(),
  };
}

export async function logActivity(input: {
  actorId: string;
  actorName: string;
  action: LogAction;
  targetType: LogTargetType;
  targetId?: string;
  targetName?: string;
  details?: Record<string, unknown>;
}) {
  const entry: LogEntry = {
    id: crypto.randomUUID(),
    actorId: input.actorId,
    actorName: input.actorName,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId ?? null,
    targetName: input.targetName ?? null,
    details: input.details ?? {},
    createdAt: new Date().toISOString(),
  };

  try {
    await ensureTable();
    await pool.query(
      `INSERT INTO activity_logs (id, actor_id, actor_name, action, target_type, target_id, target_name, details)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        entry.id,
        entry.actorId,
        entry.actorName,
        entry.action,
        entry.targetType,
        entry.targetId,
        entry.targetName,
        JSON.stringify(entry.details),
      ],
    );
  } catch {
    // Fallback to JSON file if Postgres fails
    await appendFileLog(entry);
  }
}

export async function listActivityLogs(options?: {
  limit?: number;
  offset?: number;
  action?: LogAction;
}): Promise<{ logs: LogEntry[]; total: number }> {
  const limit = options?.limit ?? 50;
  const offset = options?.offset ?? 0;

  try {
    await ensureTable();

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (options?.action) {
      conditions.push(`action = $${params.length + 1}`);
      params.push(options.action);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countResult = await pool.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM activity_logs ${where}`,
      params,
    );
    const total = countResult.rows[0]?.count ?? 0;

    const dataParams = [...params, limit, offset];
    const result = await pool.query<LogRow>(
      `SELECT * FROM activity_logs ${where} ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      dataParams,
    );

    return { logs: result.rows.map(toLogEntry), total };
  } catch {
    // Fallback to file logs
    const fileLogs = await readFileLogs();
    const filtered = options?.action
      ? fileLogs.filter((l) => l.action === options.action)
      : fileLogs;
    const paginated = filtered.slice(offset, offset + limit);
    return { logs: paginated, total: filtered.length };
  }
}
