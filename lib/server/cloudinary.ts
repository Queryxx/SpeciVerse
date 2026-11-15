import crypto from "node:crypto";
import { StoreError } from "@/lib/server/errors";

export type CloudinaryUploadResult = {
  publicId: string;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
  resourceType: string;
};

/**
 * Checks whether Cloudinary environment variables are configured.
 */
export function isCloudinaryConfigured(): boolean {
  return Boolean(
    (process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET) ||
      (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_UPLOAD_PRESET),
  );
}

/**
 * Uploads an image or file buffer/blob directly to Cloudinary.
 */
export async function uploadToCloudinary(
  file: File | Blob | Buffer,
  options: {
    folder?: string;
    publicId?: string;
    resourceType?: "image" | "raw" | "video" | "auto";
  } = {},
): Promise<CloudinaryUploadResult> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName) {
    throw new StoreError("CLOUDINARY_CLOUD_NAME is not set in .env.local.", 500);
  }

  const folder = options.folder ?? "speciverse/species";
  const resourceType = options.resourceType ?? "image";
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

  const formData = new FormData();
  if (file instanceof File || file instanceof Blob) {
    formData.append("file", file);
  } else {
    const blob = new Blob([file as unknown as BlobPart]);
    formData.append("file", blob);
  }

  // Option A: Unsigned upload via upload preset if configured
  if (uploadPreset) {
    formData.append("upload_preset", uploadPreset);
    if (folder) formData.append("folder", folder);
  } else {
    // Option B: Signed upload using API Key & Secret
    if (!apiKey || !apiSecret) {
      throw new StoreError(
        "Cloudinary credentials missing: please set CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in .env.local.",
        500,
      );
    }

    if (apiKey.trim() === apiSecret.trim()) {
      throw new StoreError(
        "CLOUDINARY_API_SECRET in .env.local is currently identical to CLOUDINARY_API_KEY. Cloudinary API Secret is a separate secret key (revealed by clicking the eye icon next to 'API Secret' in your Cloudinary Dashboard).",
        400,
      );
    }

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const paramsToSign: Record<string, string> = {
      folder,
      timestamp,
    };

    if (options.publicId) {
      paramsToSign.public_id = options.publicId;
    }

    const sortedKeys = Object.keys(paramsToSign).sort();
    const stringToSign =
      sortedKeys.map((key) => `${key}=${paramsToSign[key]}`).join("&") + apiSecret.trim();

    const signature = crypto.createHash("sha1").update(stringToSign).digest("hex");

    formData.append("api_key", apiKey.trim());
    formData.append("timestamp", timestamp);
    formData.append("signature", signature);
    formData.append("folder", folder);

    if (options.publicId) {
      formData.append("public_id", options.publicId);
    }
  }

  const response = await fetch(endpoint, {
    method: "POST",
    body: formData,
  });

  const body = (await response.json().catch(() => null)) as {
    public_id?: string;
    secure_url?: string;
    width?: number;
    height?: number;
    format?: string;
    bytes?: number;
    resource_type?: string;
    error?: { message?: string };
  } | null;

  if (!response.ok || !body?.secure_url) {
    const message = body?.error?.message ?? "Cloudinary upload failed.";
    throw new StoreError(
      `Cloudinary error: ${message}`,
      response.status >= 400 && response.status < 500 ? 400 : 502,
    );
  }

  return {
    publicId: body.public_id ?? "",
    secureUrl: body.secure_url,
    width: body.width ?? 0,
    height: body.height ?? 0,
    format: body.format ?? "",
    bytes: body.bytes ?? 0,
    resourceType: body.resource_type ?? resourceType,
  };
}

/**
 * Removes an asset from Cloudinary using its publicId.
 */
export async function deleteFromCloudinary(
  publicId: string,
  resourceType: "image" | "raw" | "video" = "image",
): Promise<void> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret || !publicId) {
    return;
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const stringToSign = `public_id=${publicId}&timestamp=${timestamp}${apiSecret.trim()}`;
  const signature = crypto.createHash("sha1").update(stringToSign).digest("hex");

  const formData = new FormData();
  formData.append("public_id", publicId);
  formData.append("api_key", apiKey.trim());
  formData.append("timestamp", timestamp);
  formData.append("signature", signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`;

  await fetch(endpoint, {
    method: "POST",
    body: formData,
  }).catch(() => undefined);
}
