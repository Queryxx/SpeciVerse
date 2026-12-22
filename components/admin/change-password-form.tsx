"use client";

import { useRef, useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";

import { ActionProgress } from "@/components/admin/action-progress";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type PasswordDraft = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export function ChangePasswordForm() {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState<PasswordDraft | null>(null);
  const [updateError, setUpdateError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setError("");
    setSuccess("");
    setUpdateError("");

    const form = new FormData(formElement);
    const currentPassword = String(form.get("currentPassword") ?? "");
    const newPassword = String(form.get("newPassword") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    setDraft({ currentPassword, newPassword, confirmPassword });
  }

  async function confirmUpdate() {
    if (!draft) return;
    setUpdateError("");
    setPending(true);
    const response = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    setPending(false);

    if (!response.ok) {
      setUpdateError(body?.error ?? "Unable to change password.");
      return;
    }

    formRef.current?.reset();
    setDraft(null);
    setSuccess("Password updated successfully.");
  }

  return (
    <form
      ref={formRef}
      className="grid gap-4 rounded-md border border-border bg-card p-6 sm:max-w-md"
      onSubmit={onSubmit}
    >
      <div className="flex items-center gap-2 text-sm font-medium text-foreground">
        <KeyRound size={18} className="text-moss" />
        Change Password
      </div>
      <p className="text-xs text-muted-foreground">
        Choose a strong password with at least 8 characters.
      </p>

      <div className="space-y-2">
        <Label htmlFor="currentPassword">Current password</Label>
        <Input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="newPassword">New password</Label>
        <Input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {success ? (
        <div className="flex items-center gap-2 text-sm text-moss">
          <ShieldCheck size={16} />
          {success}
        </div>
      ) : null}

      {pending ? <ActionProgress label="Updating password…" /> : null}

      <Button type="submit" disabled={pending} className="w-fit">
        {pending ? "Updating…" : "Update password"}
      </Button>

      <ConfirmAction
        open={Boolean(draft)}
        title="Update password?"
        description="Your current password will be replaced. Use the new one the next time you sign in."
        confirmLabel="Update password"
        pendingLabel="Updating…"
        pending={pending}
        error={updateError}
        onOpenChange={(open) => {
          if (!open) setDraft(null);
        }}
        onConfirm={confirmUpdate}
      />
    </form>
  );
}
