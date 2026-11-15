import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import { speciesCategories, speciesStatuses, type UploadedSpecies } from "@/lib/auth/types";
import { type Species } from "@/data/species";
import { ensureDatabaseSchema, pool } from "@/lib/server/db";
import { StoreError } from "@/lib/server/errors";
import {
  isCloudinaryConfigured,
  uploadToCloudinary,
  deleteFromCloudinary,
} from "@/lib/server/cloudinary";

type SpeciesDatabase = {
  species: UploadedSpecies[];
};

const databasePath = path.join(process.cwd(), "data", "db", "species.json");
const uploadDirectory = path.join(process.cwd(), "public", "uploads", "species");
const maxImageBytes = 10 * 1024 * 1024; // 10 MB

const imageExtensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
} as const;

let writeQueue = Promise.resolve();

function withLock<T>(task: () => Promise<T>) {
  const run = writeQueue.then(task, task);
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function readDatabase(): Promise<SpeciesDatabase> {
  try {
    const raw = await readFile(databasePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<SpeciesDatabase>;
    return { species: Array.isArray(parsed.species) ? parsed.species : [] };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { species: [] };
    throw error;
  }
}

async function writeDatabase(database: SpeciesDatabase) {
  await mkdir(path.dirname(databasePath), { recursive: true });
  await writeFile(databasePath, JSON.stringify(database, null, 2));
}

export async function listSpecies(): Promise<UploadedSpecies[]> {
  await ensureDatabaseSchema();
  // 1. Try querying PostgreSQL species table if available
  try {
    const pgResult = await pool.query<{
      id: string;
      name: string;
      scientific_name: string;
      category: UploadedSpecies["category"];
      region: string;
      status: UploadedSpecies["status"];
      introduction: string;
      cloudinary_secure_url: string;
      cloudinary_public_id: string;
      created_at: Date;
      created_by: string;
      created_by_name: string | null;
    }>(`
      SELECT s.id, s.name, s.scientific_name, s.category::text AS category,
             s.region, s.status::text AS status, s.introduction,
             COALESCE(s.cloudinary_secure_url, '') AS cloudinary_secure_url,
             s.cloudinary_public_id, s.created_at,
             s.created_by, COALESCE(u.name, 'Staff') AS created_by_name
      FROM species s
      LEFT JOIN users u ON u.id = s.created_by
      ORDER BY s.created_at DESC
    `);

    if (pgResult.rows.length > 0) {
      return pgResult.rows.map((row) => ({
        id: row.id,
        name: row.name,
        scientific: row.scientific_name,
        category: row.category,
        region: row.region,
        status: row.status,
        introduction: row.introduction,
        image: row.cloudinary_secure_url.replace("https://speciverse.local", ""),
        cloudinaryPublicId: row.cloudinary_public_id,
        createdAt: row.created_at.toISOString(),
        createdBy: row.created_by,
        createdByName: row.created_by_name || "Staff",
      }));
    }
  } catch {
    // If Postgres table doesn't exist yet or connection fails, fall back to species.json
  }

  // 2. Fall back to JSON database
  const database = await readDatabase();
  return [...database.species].sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export async function getSpeciesById(id: string): Promise<UploadedSpecies | null> {
  const all = await listSpecies();
  return all.find((item) => item.id === id) ?? null;
}

export async function createSpecies(input: {
  name: string;
  scientific: string;
  category: UploadedSpecies["category"];
  region: string;
  status: UploadedSpecies["status"];
  introduction: string;
  image: File;
  createdBy: string;
  createdByName: string;
}) {
  await ensureDatabaseSchema();
  const extension = imageExtensions[input.image.type as keyof typeof imageExtensions];
  if (!extension) throw new StoreError("Upload a JPG, PNG, or WebP image.", 400);
  if (input.image.size > maxImageBytes) throw new StoreError("Images must be 10 MB or smaller.", 400);

  let imageUrl: string;
  let cloudinaryPublicId: string | undefined;

  // Upload to Cloudinary when configured
  if (isCloudinaryConfigured()) {
    try {
      const uploadResult = await uploadToCloudinary(input.image, {
        folder: "speciverse/species",
      });
      imageUrl = uploadResult.secureUrl;
      cloudinaryPublicId = uploadResult.publicId;
    } catch (error) {
      console.warn("Cloudinary upload failed, falling back to local file storage:", error);
      // Fallback to local storage so user record is never lost
      const id = crypto.randomUUID();
      const filename = `${id}${extension}`;
      await mkdir(uploadDirectory, { recursive: true });
      await writeFile(path.join(uploadDirectory, filename), Buffer.from(await input.image.arrayBuffer()));
      imageUrl = `/uploads/species/${filename}`;
    }
  } else {
    // Local storage fallback if Cloudinary credentials are not yet added
    const id = crypto.randomUUID();
    const filename = `${id}${extension}`;
    await mkdir(uploadDirectory, { recursive: true });
    await writeFile(path.join(uploadDirectory, filename), Buffer.from(await input.image.arrayBuffer()));
    imageUrl = `/uploads/species/${filename}`;
  }

  return withLock(async () => {
    const id = crypto.randomUUID();
    const record: UploadedSpecies = {
      id,
      name: input.name.trim(),
      scientific: input.scientific.trim(),
      category: input.category,
      region: input.region.trim(),
      status: input.status,
      introduction: input.introduction.trim(),
      image: imageUrl,
      cloudinaryPublicId,
      createdAt: new Date().toISOString(),
      createdBy: input.createdBy,
      createdByName: input.createdByName,
    };

    // 1. Try persisting to PostgreSQL
    try {
      await pool.query(
        `INSERT INTO species (
          id, name, scientific_name, category, region, status, status_tone,
          introduction, habitat, diet, wild_population, field_note,
          fact_1, fact_2, fact_3, image_alt,
          cloudinary_public_id, cloudinary_secure_url,
          image_width, image_height, image_format, created_by
        ) VALUES (
          $1, $2, $3, $4::species_category, $5, $6::conservation_status, $7::status_tone,
          $8, $9, $10, $11, $12,
          $13, $14, $15, $16,
          $17, $18,
          $19, $20, $21, $22
        )`,
        [
          record.id,
          record.name,
          record.scientific,
          record.category,
          record.region,
          record.status,
          record.status === "Least concern" ? "safe" : "watch",
          record.introduction,
          record.region,
          "Wild flora/fauna",
          record.status === "Least concern" ? "Stable" : "Protected",
          record.introduction,
          `Category: ${record.category}`,
          `Region: ${record.region}`,
          `Contributed by ${record.createdByName}`,
          record.name,
          record.cloudinaryPublicId || `local_${record.id}`,
          record.image.startsWith("http") ? record.image : `https://speciverse.local${record.image}`,
          1200,
          900,
          extension.replace(".", ""),
          record.createdBy,
        ],
      );
    } catch {
      // Postgres insert optional; species.json is maintained as durable source
    }

    // 2. Persist to species.json
    const database = await readDatabase();
    database.species.push(record);
    await writeDatabase(database);
    return record;
  });
}

export async function deleteSpecies(id: string) {
  return withLock(async () => {
    // 1. Try deleting from PostgreSQL
    try {
      await pool.query(`DELETE FROM species WHERE id = $1`, [id]);
    } catch {
      // ignore postgres error
    }

    // 2. Delete from species.json
    const database = await readDatabase();
    const record = database.species.find((item) => item.id === id);
    if (!record) {
      // If not in json, check if it was only in postgres
      return;
    }

    database.species = database.species.filter((item) => item.id !== id);
    await writeDatabase(database);

    // Clean up from Cloudinary if stored in the cloud
    if (record.cloudinaryPublicId) {
      await deleteFromCloudinary(record.cloudinaryPublicId).catch(() => undefined);
    } else if (record.image?.startsWith("/uploads/species/")) {
      // Clean up local fallback file
      const filename = path.basename(record.image);
      await unlink(path.join(uploadDirectory, filename)).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
      });
    }
  });
}

export function toPublicGuideSpecies(record: UploadedSpecies): Species {
  const statusTone = record.status === "Least concern" ? "safe" : "watch";
  return {
    id: record.id,
    name: record.name,
    scientific: record.scientific,
    category: record.category,
    region: record.region,
    image: record.image,
    imageWidth: 1200,
    imageHeight: 900,
    imageAlt: `${record.name} portrait`,
    status: record.status,
    statusTone,
    introduction: record.introduction,
    habitat: record.region,
    diet: "Observed in native wild habitat",
    wildPopulation: record.status === "Least concern" ? "Stable population" : "Protected / Under watch",
    facts: [
      `Taxon: ${record.category}`,
      `Region: ${record.region}`,
      `Contributed by: ${record.createdByName || "Staff"}`,
    ],
    fieldNote: record.introduction,
  };
}

export async function getPublicSpecies(): Promise<Species[]> {
  const dbSpecies = await listSpecies();
  return dbSpecies.map(toPublicGuideSpecies);
}

export function isSpeciesCategory(value: string): value is UploadedSpecies["category"] {
  return speciesCategories.some((category) => category === value);
}

export function isSpeciesStatus(value: string): value is UploadedSpecies["status"] {
  return speciesStatuses.some((status) => status === value);
}
