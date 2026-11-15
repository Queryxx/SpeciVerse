import type { Metadata } from "next";

import { SpeciesWall } from "@/components/guide/species-wall";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getPublicSpecies } from "@/lib/server/species-records";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All species — SpeciVerse",
  description: "Every species recorded in the living field guide.",
};

export default async function AllSpeciesPage() {
  const speciesList = await getPublicSpecies();

  return (
    <main className="field-guide min-h-screen">
      <SiteHeader />
      <SpeciesWall speciesList={speciesList} />
      <SiteFooter />
    </main>
  );
}
