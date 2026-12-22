import { unlink } from "node:fs/promises";
import path from "node:path";

import { speciesCategories, speciesStatuses, type UploadedSpecies } from "@/lib/auth/types";
import { revalidatePath } from "next/cache";

import { categorySlug, speciesCategories as guideCategories, type Species } from "@/data/species";
import { ensureDatabaseSchema, pool } from "@/lib/server/db";
import { StoreError } from "@/lib/server/errors";
import {
  isCloudinaryConfigured,
  uploadToCloudinary,
  deleteFromCloudinary,
} from "@/lib/server/cloudinary";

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

export async function listSpecies(): Promise<UploadedSpecies[]> {
  await ensureDatabaseSchema();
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
  clearPublicSpeciesCache();
  await ensureDatabaseSchema();
  const extension = imageExtensions[input.image.type as keyof typeof imageExtensions];
  if (!extension) throw new StoreError("Upload a JPG, PNG, or WebP image.", 400);
  if (input.image.size > maxImageBytes) throw new StoreError("Images must be 10 MB or smaller.", 400);

  if (!isCloudinaryConfigured()) {
    throw new StoreError(
      "Species images are stored in Cloudinary. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
      500,
    );
  }

  const uploadResult = await uploadToCloudinary(input.image, {
    folder: "speciverse/species",
  });
  const imageUrl = uploadResult.secureUrl;
  const cloudinaryPublicId = uploadResult.publicId;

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
          record.image.startsWith("http") || record.image.startsWith("data:")
            ? record.image
            : `https://speciverse.local${record.image}`,
          1200,
          900,
          extension.replace(".", ""),
          record.createdBy,
        ],
      );
    } catch (error) {
      await deleteFromCloudinary(cloudinaryPublicId).catch(() => undefined);
      throw error;
    }

    revalidatePublicGuide();
    return record;
  });
}

export async function deleteSpecies(id: string) {
  clearPublicSpeciesCache();
  return withLock(async () => {
    let cloudinaryId: string | null = null;
    let localImage: string | null = null;

    await ensureDatabaseSchema();
    const existing = await pool.query<{ cloudinary_public_id: string | null; cloudinary_secure_url: string | null }>(
      "SELECT cloudinary_public_id, cloudinary_secure_url FROM species WHERE id = $1",
      [id],
    );
    if (!existing.rows[0]) throw new StoreError("Species not found.", 404);
    cloudinaryId = existing.rows[0].cloudinary_public_id;
    localImage = existing.rows[0].cloudinary_secure_url;
    await pool.query(`DELETE FROM species WHERE id = $1`, [id]);

    // 3. Clean up from Cloudinary if stored in the cloud
    if (cloudinaryId && !cloudinaryId.startsWith("local_")) {
      await deleteFromCloudinary(cloudinaryId).catch(() => undefined);
    } else if (localImage?.startsWith("/uploads/species/") && !process.env.VERCEL) {
      // Clean up local fallback file only in non-serverless environments
      try {
        const filename = path.basename(localImage);
        await unlink(path.join(uploadDirectory, filename)).catch(() => undefined);
      } catch {
        // Read-only filesystem or missing file is safe to ignore
      }
    }
    revalidatePublicGuide();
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

let publicSpeciesCache: { at: number; list: Species[] } | null = null;

function clearPublicSpeciesCache() {
  publicSpeciesCache = null;
}

function revalidatePublicGuide() {
  revalidatePath("/");
  revalidatePath("/species");
  for (const category of guideCategories) {
    if (category === "All species") continue;
    revalidatePath(`/category/${categorySlug(category)}`);
  }
}

export async function getPublicSpecies(): Promise<Species[]> {
  if (publicSpeciesCache && Date.now() - publicSpeciesCache.at < 15_000) {
    return publicSpeciesCache.list;
  }
  const dbSpecies = await listSpecies();
  const list = dbSpecies
    .filter((record) => record.createdBy !== "seed-btled")
    .map(toPublicGuideSpecies);
  publicSpeciesCache = { at: Date.now(), list };
  return list;
}

export function isSpeciesCategory(value: string): value is UploadedSpecies["category"] {
  return speciesCategories.some((category) => category === value);
}

export function isSpeciesStatus(value: string): value is UploadedSpecies["status"] {
  return speciesStatuses.some((status) => status === value);
}
