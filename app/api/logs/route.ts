import { listActivityLogs, type LogAction } from "@/lib/server/activity-log";
import { requireApiAdmin } from "@/lib/server/api-auth";
import { toErrorResponse } from "@/lib/server/http";

export async function GET(request: Request) {
  const admin = await requireApiAdmin();
  if (admin instanceof Response) return admin;

  try {
    const url = new URL(request.url);
    const limit = Math.min(Number(url.searchParams.get("limit") ?? "50"), 100);
    const offset = Math.max(Number(url.searchParams.get("offset") ?? "0"), 0);
    const action = (url.searchParams.get("action") ?? undefined) as LogAction | undefined;

    const result = await listActivityLogs({ limit, offset, action });
    return Response.json(result);
  } catch (error) {
    return toErrorResponse(error);
  }
}
