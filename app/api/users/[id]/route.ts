import { logActivity } from "@/lib/server/activity-log";
import { requireApiAdmin } from "@/lib/server/api-auth";
import { jsonError, toErrorResponse } from "@/lib/server/http";
import { broadcastRealtime } from "@/lib/server/realtime";
import { updateRoleSchema } from "@/lib/server/schemas";
import { deleteUser, findUserById, updateUserRole } from "@/lib/server/users";

type UserRouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: UserRouteContext) {
  const admin = await requireApiAdmin();
  if (admin instanceof Response) return admin;

  const body = await request.json().catch(() => null);
  const parsed = updateRoleSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid role.", 400);

  try {
    const { id } = await context.params;
    const user = await updateUserRole(admin.id, id, parsed.data.role);
    broadcastRealtime({ type: "users_changed", action: "update" });
    await logActivity({
      actorId: admin.id,
      actorName: admin.name,
      action: "update_role",
      targetType: "user",
      targetId: id,
      targetName: user.name,
      details: { newRole: parsed.data.role },
    });
    return Response.json({ user });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(_request: Request, context: UserRouteContext) {
  const admin = await requireApiAdmin();
  if (admin instanceof Response) return admin;

  try {
    const { id } = await context.params;
    const target = await findUserById(id);
    await deleteUser(admin.id, id);
    broadcastRealtime({ type: "users_changed", action: "delete" });
    await logActivity({
      actorId: admin.id,
      actorName: admin.name,
      action: "delete_user",
      targetType: "user",
      targetId: id,
      targetName: target?.name ?? id,
    });
    return Response.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
