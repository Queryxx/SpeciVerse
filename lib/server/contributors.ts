import { randomUUID } from "node:crypto";

import { ensureDatabaseSchema, pool } from "@/lib/server/db";

export type ContributorRole = "developer" | "contributor";

export type Contributor = {
  id: string;
  name: string;
  role: ContributorRole;
  group_label: string;
  sub_role: string;
  sort_order: number;
  created_at: string;
};

const contributorColumns = `id, name, role, group_label, sub_role, sort_order, created_at::text AS created_at`;

/**
 * List all contributors ordered by role and sort order.
 */
export async function listContributors(): Promise<Contributor[]> {
  await ensureDatabaseSchema();
  const result = await pool.query<Contributor>(
    `SELECT ${contributorColumns}
     FROM contributors
     ORDER BY role ASC, sort_order ASC, created_at ASC`,
  );
  return result.rows;
}

/**
 * Create a new contributor.
 */
export async function createContributor(data: {
  name: string;
  role: ContributorRole;
  group_label: string;
  sub_role?: string;
  sort_order?: number;
}): Promise<Contributor> {
  await ensureDatabaseSchema();
  const result = await pool.query<Contributor>(
    `INSERT INTO contributors (id, name, role, group_label, sub_role, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${contributorColumns}`,
    [
      randomUUID(),
      data.name.trim(),
      data.role,
      data.group_label.trim(),
      data.sub_role?.trim() ?? "",
      typeof data.sort_order === "number" ? data.sort_order : 0,
    ],
  );
  return result.rows[0];
}

/**
 * Update an existing contributor.
 */
export async function updateContributor(
  id: string,
  updates: Partial<Omit<Contributor, "id" | "created_at">>,
): Promise<Contributor | null> {
  await ensureDatabaseSchema();
  const existing = await pool.query<Contributor>(
    `SELECT ${contributorColumns} FROM contributors WHERE id = $1`,
    [id],
  );
  if (existing.rows.length === 0) return null;

  const current = existing.rows[0];
  const result = await pool.query<Contributor>(
    `UPDATE contributors
     SET name = $1, role = $2, group_label = $3, sub_role = $4, sort_order = $5
     WHERE id = $6
     RETURNING ${contributorColumns}`,
    [
      updates.name !== undefined ? updates.name.trim() : current.name,
      updates.role !== undefined ? updates.role : current.role,
      updates.group_label !== undefined ? updates.group_label.trim() : current.group_label,
      updates.sub_role !== undefined ? updates.sub_role.trim() : current.sub_role,
      typeof updates.sort_order === "number" ? updates.sort_order : current.sort_order,
      id,
    ],
  );
  return result.rows[0] ?? null;
}

/**
 * Delete a contributor by ID.
 */
export async function deleteContributor(id: string): Promise<boolean> {
  await ensureDatabaseSchema();
  const result = await pool.query("DELETE FROM contributors WHERE id = $1 RETURNING id", [id]);
  return (result.rowCount ?? 0) > 0;
}
