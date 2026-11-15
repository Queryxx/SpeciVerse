import { logActivity } from "@/lib/server/activity-log";
import { requireApiUser } from "@/lib/server/api-auth";
import { jsonError, toErrorResponse } from "@/lib/server/http";
import { changePasswordSchema } from "@/lib/server/schemas";
import { changePassword } from "@/lib/server/users";

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (user instanceof Response) return user;

  const body = await request.json().catch(() => null);
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid password request.", 400);

  try {
    await changePassword(user.id, parsed.data.currentPassword, parsed.data.newPassword);
    await logActivity({
      actorId: user.id,
      actorName: user.name,
      action: "change_password",
      targetType: "self",
      targetId: user.id,
      targetName: user.name,
    });
    return Response.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
