import { logActivity } from "@/lib/server/activity-log";
import { credentialsSchema } from "@/lib/server/schemas";
import { setSessionCookie } from "@/lib/server/current-user";
import { jsonError, toErrorResponse } from "@/lib/server/http";
import { registerUser } from "@/lib/server/users";
import { sendAccountCreatedEmail } from "@/lib/server/email";
import { broadcastRealtime } from "@/lib/server/realtime";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = credentialsSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid registration.", 400);

  try {
    const user = await registerUser(parsed.data);
    await setSessionCookie(user);

    // If Brevo is configured, send the account created notification email
    if (process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL) {
      const projectUrl = new URL("/", request.url).href;
      const loginUrl = new URL("/auth/login", request.url).href;

      await sendAccountCreatedEmail({
        toEmail: user.email,
        toName: user.name,
        role: user.role,
        password: parsed.data.password,
        loginUrl,
        projectUrl,
      }).catch((err) => {
        console.warn("Brevo email notification failed during registration:", err);
      });
    }

    broadcastRealtime({ type: "users_changed", action: "create" });
    await logActivity({
      actorId: user.id,
      actorName: user.name,
      action: "create_user",
      targetType: "user",
      targetId: user.id,
      targetName: user.name,
      details: { registered: true, role: user.role },
    });
    return Response.json({ user }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
