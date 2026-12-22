import { readFileSync } from "node:fs";

function readEnvValue(filename: string, key: string) {
  try {
    // Local fallbacks are resolved relative to the working directory at runtime.
    // Keep them outside the deployment trace, which otherwise includes the entire project.
    const raw = readFileSync(/* turbopackIgnore: true */ filename, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const separator = trimmed.indexOf("=");
      if (separator === -1 || trimmed.slice(0, separator).trim() !== key) continue;
      let value = trimmed.slice(separator + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      return value;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL =
    readEnvValue(".env", "DATABASE_URL") ||
    readEnvValue(".env.local", "DATABASE_URL") ||
    readEnvValue(".env.production", "DATABASE_URL");
}

export const databaseUrl = process.env.DATABASE_URL || "";
export const dbHost = process.env.DB_HOST || "localhost";
export const dbPort = Number(process.env.DB_PORT ?? 5432);
export const dbUser = process.env.DB_USER || "postgres";
export const dbPassword = process.env.DB_PASSWORD || "";
export const dbName = process.env.DB_NAME || "webspeci";
export const dbSsl = process.env.DB_SSL === "true";
