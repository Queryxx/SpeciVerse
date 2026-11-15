import type { Metadata } from "next";

import { ContributorManager } from "@/components/admin/contributors/contributor-manager";
import { listContributors } from "@/lib/server/contributors";
import { requireAdmin } from "@/lib/server/current-user";

export const metadata: Metadata = {
  title: "Contributors — SpeciVerse",
};

export default async function AdminContributorsPage() {
  await requireAdmin();
  const contributors = await listContributors();
  return <ContributorManager initialContributors={contributors} />;
}
