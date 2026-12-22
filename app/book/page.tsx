import type { Metadata } from "next";

import { SpeciesBook } from "@/components/guide/species-book";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getPublicSpecies } from "@/lib/server/species-records";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Field book — SpeciVerse",
  description: "Open the living field book and turn through the species that have been recorded.",
};

export default async function BookPage() {
  const speciesList = await getPublicSpecies();

  return (
    <main className="field-guide min-h-screen">
      <SiteHeader />
      <SpeciesBook species={speciesList} />
      <SiteFooter />
    </main>
  );
}
