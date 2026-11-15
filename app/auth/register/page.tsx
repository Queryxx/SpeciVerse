import type { Metadata } from "next";

import { RegisterForm } from "@/components/auth/register-form";
import { listUsers } from "@/lib/server/users";

export const metadata: Metadata = {
  title: "Register — SpeciVerse",
};

export default async function RegisterPage() {
  let isFirstUser = true;

  try {
    const users = await listUsers();
    isFirstUser = !users || users.length === 0;
  } catch {
    // If the database has no users yet or is being initialized
    isFirstUser = true;
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs tracking-[0.16em] text-moss">SPECIVERSE STAFF</p>
        <h1 className="mt-2 font-serif text-4xl">Register</h1>
      </header>
      <RegisterForm registrationOpen={true} isFirstUser={isFirstUser} />
    </div>
  );
}
