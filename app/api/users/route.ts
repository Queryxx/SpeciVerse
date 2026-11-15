import { logActivity } from "@/lib/server/activity-log";
import { requireApiAdmin } from "@/lib/server/api-auth";
import { sendStaffPassword } from "@/lib/server/email";
import { jsonError, toErrorResponse } from "@/lib/server/http";
import { generatePassword } from "@/lib/server/passwords";
import { broadcastRealtime } from "@/lib/server/realtime";
import { createUserSchema } from "@/lib/server/schemas";
import { createStaffUser, deleteUser, listUsers } from "@/lib/server/users";

export async function GET() {
  const admin = await requireApiAdmin();
  if (admin instanceof Response) return admin;

  try {
    const users = await listUsers();
    return Response.json({ users });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const admin = await requireApiAdmin();
  if (admin instanceof Response) return admin;

  const body = await request.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid user.", 400);

  const password = parsed.data.passwordMode === "generate" ? generatePassword() : parsed.data.password;
  if (!password) return jsonError("Password must be at least 8 characters.", 400);

  try {
    const user = await createStaffUser({
      name: parsed.data.name,
      email: parsed.data.email,
      role: parsed.data.role,
      password,
    });

    const projectUrl = new URL("/", request.url).href;
    const loginUrl = new URL("/auth/login", request.url).href;

    try {
      await sendStaffPassword({
        toEmail: user.email,
        toName: user.name,
        role: user.role,
        password,
        loginUrl,
        projectUrl,
      });
    } catch (error) {
      await deleteUser(admin.id, user.id).catch(() => undefined);
      throw error;
    }

    broadcastRealtime({ type: "users_changed", action: "create" });
    await logActivity({
      actorId: admin.id,
      actorName: admin.name,
      action: "create_user",
      targetType: "user",
      targetId: user.id,
      targetName: user.name,
      details: {
        email: user.email,
        role: user.role,
      },
    });
    return Response.json({ user, emailSent: true }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
