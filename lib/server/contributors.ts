import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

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

const JSON_FILE_PATH = path.join(process.cwd(), "data", "db", "contributors.json");

async function readFallbackFile(): Promise<Contributor[]> {
  try {
    const raw = await readFile(JSON_FILE_PATH, "utf8");
    return JSON.parse(raw) as Contributor[];
  } catch {
    return [];
  }
}

async function writeFallbackFile(items: Contributor[]): Promise<void> {
  try {
    await mkdir(path.dirname(JSON_FILE_PATH), { recursive: true });
    await writeFile(JSON_FILE_PATH, JSON.stringify(items, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to write contributors fallback JSON:", err);
  }
}

/**
 * List all contributors ordered by role and sort order.
 */
export async function listContributors(): Promise<Contributor[]> {
  try {
    await ensureDatabaseSchema();
    const result = await pool.query<Contributor>(
      `SELECT
        id,
        name,
        role,
        group_label,
        sub_role,
        sort_order,
        created_at::text AS created_at
      FROM contributors
      ORDER BY role ASC, sort_order ASC, created_at ASC`,
    );

    if (result.rows.length > 0) {
      return result.rows;
    }
  } catch (error) {
    console.warn("Falling back to contributors.json due to DB error:", error);
  }

  // Fallback to JSON
  const fallback = await readFallbackFile();
  return fallback.sort((a, b) => {
    if (a.role !== b.role) return a.role.localeCompare(b.role);
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.name.localeCompare(b.name);
  });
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
  const newId = randomUUID();
  const subRole = data.sub_role?.trim() ?? "";
  const sortOrder = typeof data.sort_order === "number" ? data.sort_order : 0;
  const now = new Date().toISOString();

  const record: Contributor = {
    id: newId,
    name: data.name.trim(),
    role: data.role,
    group_label: data.group_label.trim(),
    sub_role: subRole,
    sort_order: sortOrder,
    created_at: now,
  };

  try {
    await ensureDatabaseSchema();
    const result = await pool.query<Contributor>(
      `INSERT INTO contributors (id, name, role, group_label, sub_role, sort_order, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, role, group_label, sub_role, sort_order, created_at::text AS created_at`,
      [record.id, record.name, record.role, record.group_label, record.sub_role, record.sort_order, now],
    );

    if (result.rows[0]) {
      // Also sync to JSON fallback
      const current = await readFallbackFile();
      current.push(result.rows[0]);
      await writeFallbackFile(current);
      return result.rows[0];
    }
  } catch (error) {
    console.warn("Failed to create contributor in DB, saving to fallback JSON:", error);
  }

  // Fallback JSON write
  const current = await readFallbackFile();
  current.push(record);
  await writeFallbackFile(current);
  return record;
}

/**
 * Update an existing contributor.
 */
export async function updateContributor(
  id: string,
  updates: Partial<Omit<Contributor, "id" | "created_at">>,
): Promise<Contributor | null> {
  try {
    await ensureDatabaseSchema();
    const existing = await pool.query<Contributor>(
      "SELECT id, name, role, group_label, sub_role, sort_order, created_at::text AS created_at FROM contributors WHERE id = $1",
      [id],
    );

    if (existing.rows.length > 0) {
      const current = existing.rows[0];
      const name = updates.name !== undefined ? updates.name.trim() : current.name;
      const role = updates.role !== undefined ? updates.role : current.role;
      const groupLabel = updates.group_label !== undefined ? updates.group_label.trim() : current.group_label;
      const subRole = updates.sub_role !== undefined ? updates.sub_role.trim() : current.sub_role;
      const sortOrder = typeof updates.sort_order === "number" ? updates.sort_order : current.sort_order;

      const result = await pool.query<Contributor>(
        `UPDATE contributors
         SET name = $1, role = $2, group_label = $3, sub_role = $4, sort_order = $5
         WHERE id = $6
         RETURNING id, name, role, group_label, sub_role, sort_order, created_at::text AS created_at`,
        [name, role, groupLabel, subRole, sortOrder, id],
      );

      if (result.rows[0]) {
        // Sync JSON fallback
        const items = await readFallbackFile();
        const index = items.findIndex((i) => i.id === id);
        if (index >= 0) {
          items[index] = result.rows[0];
        } else {
          items.push(result.rows[0]);
        }
        await writeFallbackFile(items);
        return result.rows[0];
      }
    }
  } catch (error) {
    console.warn("DB update error on contributor, attempting JSON fallback:", error);
  }

  // JSON fallback
  const items = await readFallbackFile();
  const index = items.findIndex((i) => i.id === id);
  if (index === -1) return null;

  items[index] = {
    ...items[index],
    name: updates.name !== undefined ? updates.name.trim() : items[index].name,
    role: updates.role !== undefined ? updates.role : items[index].role,
    group_label: updates.group_label !== undefined ? updates.group_label.trim() : items[index].group_label,
    sub_role: updates.sub_role !== undefined ? updates.sub_role.trim() : items[index].sub_role,
    sort_order: typeof updates.sort_order === "number" ? updates.sort_order : items[index].sort_order,
  };
  await writeFallbackFile(items);
  return items[index];
}

/**
 * Delete a contributor by ID.
 */
export async function deleteContributor(id: string): Promise<boolean> {
  let deleted = false;

  try {
    await ensureDatabaseSchema();
    const result = await pool.query("DELETE FROM contributors WHERE id = $1 RETURNING id", [id]);
    if ((result.rowCount ?? 0) > 0) {
      deleted = true;
    }
  } catch (error) {
    console.warn("DB delete error on contributor, attempting JSON fallback:", error);
  }

  const items = await readFallbackFile();
  const filtered = items.filter((i) => i.id !== id);
  if (filtered.length !== items.length) {
    await writeFallbackFile(filtered);
    deleted = true;
  }

  return deleted;
}
