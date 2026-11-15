import { ChangePasswordForm } from "@/components/admin/change-password-form";
import { roleLabel } from "@/lib/auth/types";
import { requireUser } from "@/lib/server/current-user";

export default async function AdminAccountPage() {
  const user = await requireUser();

  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-8">
      <header>
        <p className="text-xs tracking-[0.16em] text-moss">MY ACCOUNT</p>
        <h1 className="mt-2 font-serif text-4xl">{user.name}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span>{user.email}</span>
          <span>·</span>
          <span>{roleLabel(user.role)}</span>
        </div>
      </header>

      <div className="space-y-6">
        <ChangePasswordForm />
      </div>
    </section>
  );
}
