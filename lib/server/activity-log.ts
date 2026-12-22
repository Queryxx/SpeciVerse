import { ensureDatabaseSchema, pool } from "@/lib/server/db";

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

  await ensureDatabaseSchema();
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
}

export async function listActivityLogs(options?: {
  limit?: number;
  offset?: number;
  action?: LogAction;
}): Promise<{ logs: LogEntry[]; total: number }> {
  const limit = options?.limit ?? 50;
  const offset = options?.offset ?? 0;

  await ensureDatabaseSchema();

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
}
