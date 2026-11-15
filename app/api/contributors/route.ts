import { logActivity } from "@/lib/server/activity-log";
import { requireApiAdmin } from "@/lib/server/api-auth";
import { createContributor, listContributors } from "@/lib/server/contributors";
import { jsonError, toErrorResponse } from "@/lib/server/http";
import { broadcastRealtime } from "@/lib/server/realtime";
import { contributorSchema } from "@/lib/server/schemas";

export async function GET() {
  try {
    const contributors = await listContributors();
    return Response.json({ contributors });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const admin = await requireApiAdmin();
  if (admin instanceof Response) return admin;

  const body = await request.json().catch(() => null);
  const parsed = contributorSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid contributor input.", 400);
  }

  try {
    const contributor = await createContributor({
      name: parsed.data.name,
      role: parsed.data.role,
      group_label: parsed.data.group_label,
      sub_role: parsed.data.sub_role,
      sort_order: parsed.data.sort_order,
    });

    broadcastRealtime({ type: "contributors_changed", action: "create" });

    await logActivity({
      actorId: admin.id,
      actorName: admin.name,
      action: "contributor_created",
      targetType: "contributor",
      targetId: contributor.id,
      targetName: contributor.name,
      details: {
        role: contributor.role,
        group_label: contributor.group_label,
        sub_role: contributor.sub_role,
      },
    });

    return Response.json({ contributor }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
