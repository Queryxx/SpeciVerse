"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type RegisterFormProps = {
  registrationOpen?: boolean;
  isFirstUser?: boolean;
};

export function RegisterForm({ registrationOpen = true, isFirstUser = false }: RegisterFormProps) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  if (!registrationOpen) {
    return (
      <div className="space-y-4">
        <p className="text-sm leading-6 text-muted-foreground">
          New staff accounts are managed by administrators in the SpeciVerse staff directory.
        </p>
        <Button asChild className="w-full">
          <Link href="/auth/login">Go to login</Link>
        </Button>
      </div>
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);

    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
      }),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;

    if (!response.ok) {
      setPending(false);
      setError(body?.error ?? "Unable to register.");
      return;
    }

    window.location.assign("/admin");
  }

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <p className="text-sm leading-6 text-muted-foreground">
        {isFirstUser
          ? "This first account becomes the administrator. You will be able to manage species, users, and staff."
          : "Register your SpeciVerse staff account to manage species records and contribute."}
      </p>
      <div className="space-y-2">
        <Label htmlFor="name">Full Name</Label>
        <Input id="name" name="name" autoComplete="name" placeholder="Juan Dela Cruz" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email Address</Label>
        <Input id="email" name="email" type="email" autoComplete="email" placeholder="user@example.com" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          placeholder="At least 8 characters"
          required
        />
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button className="w-full" type="submit" disabled={pending}>
        {pending ? "Creating account…" : isFirstUser ? "Create administrator" : "Register account"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link className="text-foreground underline-offset-4 hover:underline" href="/auth/login">
          Sign in
        </Link>
      </p>
    </form>
  );
}
