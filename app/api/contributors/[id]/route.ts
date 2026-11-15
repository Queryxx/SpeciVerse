import { logActivity } from "@/lib/server/activity-log";
import { requireApiAdmin } from "@/lib/server/api-auth";
import { deleteContributor, updateContributor } from "@/lib/server/contributors";
import { jsonError, toErrorResponse } from "@/lib/server/http";
import { broadcastRealtime } from "@/lib/server/realtime";
import { updateContributorSchema } from "@/lib/server/schemas";

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteParams) {
  const admin = await requireApiAdmin();
  if (admin instanceof Response) return admin;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateContributorSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid update input.", 400);
  }

  try {
    const updated = await updateContributor(id, parsed.data);
    if (!updated) {
      return jsonError("Contributor not found.", 404);
    }

    broadcastRealtime({ type: "contributors_changed", action: "update" });

    await logActivity({
      actorId: admin.id,
      actorName: admin.name,
      action: "contributor_updated",
      targetType: "contributor",
      targetId: id,
      targetName: updated.name,
      details: parsed.data,
    });

    return Response.json({ contributor: updated });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(_request: Request, context: RouteParams) {
  const admin = await requireApiAdmin();
  if (admin instanceof Response) return admin;

  const { id } = await context.params;

  try {
    const deleted = await deleteContributor(id);
    if (!deleted) {
      return jsonError("Contributor not found or could not be deleted.", 404);
    }

    broadcastRealtime({ type: "contributors_changed", action: "delete" });

    await logActivity({
      actorId: admin.id,
      actorName: admin.name,
      action: "contributor_deleted",
      targetType: "contributor",
      targetId: id,
    });

    return Response.json({ success: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
