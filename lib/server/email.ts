import { roleLabel, type Role } from "@/lib/auth/types";
import { StoreError } from "@/lib/server/errors";

export type UserAccountEmail = {
  toEmail: string;
  toName: string;
  role: Role;
  password: string;
  loginUrl: string;
  projectUrl: string;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function sendAccountCreatedEmail(input: UserAccountEmail) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || "SpeciVerse";

  if (!apiKey || !senderEmail) {
    throw new StoreError(
      "Brevo is not configured. Please add BREVO_API_KEY and BREVO_SENDER_EMAIL to your environment variables.",
      500,
    );
  }

  const role = roleLabel(input.role);

  const text = [
    `Hello ${input.toName},`,
    "",
    `Your account for SpeciVerse has been successfully created!`,
    "",
    `Here are your account credentials:`,
    `Role: ${role}`,
    `Email: ${input.toEmail}`,
    `Password: ${input.password}`,
    "",
    `Sign in to Staff Portal: ${input.loginUrl}`,
    `SpeciVerse Project Link: ${input.projectUrl}`,
    "",
    `Please keep your credentials secure.`,
    "",
    `--`,
    `SpeciVerse — The Living Species Guide`,
    `University of Abra`,
  ].join("\n");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to SpeciVerse</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f7f6f0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #233129;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f7f6f0; padding: 36px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e2ded4; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
          <!-- Header with SpeciVerse branding -->
          <tr>
            <td style="background-color: #24382c; padding: 28px 32px; text-align: center;">
              <h1 style="margin: 0; color: #f4f0e8; font-family: Georgia, serif; font-size: 28px; font-weight: normal; letter-spacing: 0.03em;">
                Speci<em style="color: #9cb396; font-style: italic;">Verse</em>
              </h1>
              <p style="margin: 8px 0 0 0; color: #a9bea8; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase;">
                The Living Species Guide • University of Abra
              </p>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding: 32px 32px 24px 32px;">
              <h2 style="margin: 0 0 12px 0; color: #1e2c22; font-size: 20px; font-weight: 600;">
                Hello ${escapeHtml(input.toName)},
              </h2>
              <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #475a4e;">
                Your account for <strong>SpeciVerse</strong> has been successfully created. You can now access the staff portal to manage species records, upload portraits, and collaborate with the team.
              </p>

              <!-- Credentials Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f6f8f5; border: 1px solid #d8e2d6; border-radius: 8px; margin: 0 0 24px 0;">
                <tr>
                  <td style="padding: 20px;">
                    <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #3b5b45; font-weight: 700; margin-bottom: 14px;">
                      Your Login Credentials
                    </div>
                    <table width="100%" cellpadding="6" cellspacing="0" style="font-size: 14px;">
                      <tr>
                        <td width="90" style="color: #637769; font-weight: 500;">Role:</td>
                        <td style="color: #1a281e; font-weight: 600;">${escapeHtml(role)}</td>
                      </tr>
                      <tr>
                        <td style="color: #637769; font-weight: 500;">Email:</td>
                        <td style="color: #1a281e; font-weight: 600;">${escapeHtml(input.toEmail)}</td>
                      </tr>
                      <tr>
                        <td style="color: #637769; font-weight: 500;">Password:</td>
                        <td style="color: #1a281e; font-family: 'Courier New', Courier, monospace; font-size: 15px; font-weight: bold; background-color: #e8efe6; padding: 4px 8px; border-radius: 4px; display: inline-block;">${escapeHtml(input.password)}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Action Links -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin: 0 0 24px 0;">
                <tr>
                  <td align="center" style="padding: 6px 0 12px 0;">
                    <a href="${escapeHtml(input.loginUrl)}" style="display: inline-block; background-color: #31513b; color: #ffffff; text-decoration: none; padding: 13px 30px; border-radius: 6px; font-size: 14px; font-weight: 600; letter-spacing: 0.02em;">
                      Sign in to Staff Portal
                    </a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top: 6px;">
                    <a href="${escapeHtml(input.projectUrl)}" style="color: #3b5b45; font-size: 13px; text-decoration: underline;">
                      Visit SpeciVerse Project Website (${escapeHtml(input.projectUrl)})
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #7f8e83; border-top: 1px solid #e6ebe4; padding-top: 16px;">
                <em>Security reminder: Keep your credentials safe and do not share your password with anyone.</em>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #eef2ec; padding: 18px 32px; text-align: center; border-top: 1px solid #e2ded4;">
              <p style="margin: 0; font-size: 11px; color: #637769; line-height: 1.4;">
                SpeciVerse — The Living Species Guide<br />
                BSIT 4 Developers &amp; BTLED 3 Contributors • University of Abra
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: input.toEmail, name: input.toName }],
      subject: `Your SpeciVerse Account Details (${role})`,
      textContent: text,
      htmlContent: html,
    }),
  });

  if (response.ok) return;

  const body = (await response.json().catch(() => null)) as { message?: string } | null;
  throw new StoreError(body?.message ?? "Brevo could not send the account creation email.", 502);
}

// Alias for backwards compatibility with existing imports
export const sendStaffPassword = sendAccountCreatedEmail;
