import type { Metadata } from "next";

import { FieldGuide } from "@/components/guide/field-guide";
import { getPublicSpecies } from "@/lib/server/species-records";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "SpeciVerse — The Living Species Guide",
  description: "Turn the pages of a living field guide to discover the remarkable lives of wild species.",
  openGraph: {
    title: "SpeciVerse — The Living Species Guide",
    description:
      "A beautifully illustrated, page-turning guide to the wild species we share this planet with.",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default async function HomePage() {
  const speciesList = await getPublicSpecies();
  return <FieldGuide speciesList={speciesList} />;
}
