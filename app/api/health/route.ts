import { testDatabaseConnection } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const dbHealth = await testDatabaseConnection();

  return Response.json(
    {
      status: dbHealth.connected ? "healthy" : "database_unreachable",
      environment: process.env.NODE_ENV || "development",
      usingDatabaseUrl: Boolean(process.env.DATABASE_URL),
      database: dbHealth,
      timestamp: new Date().toISOString(),
    },
    { status: dbHealth.connected ? 200 : 503 },
  );
}
