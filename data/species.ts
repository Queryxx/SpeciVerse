export type Species = {
  id: string;
  name: string;
  scientific: string;
  category: string;
  region: string;
  image: string;
  imageWidth: number;
  imageHeight: number;
  imageAlt: string;
  status: string;
  statusTone: string;
  introduction: string;
  habitat: string;
  diet: string;
  wildPopulation: string;
  facts: [string, string, string] | string[];
  fieldNote: string;
  contributor?: string;
};

export const speciesPages = ["At a glance", "Range & habitat", "Field notes"] as const;
export type SpeciesPage = (typeof speciesPages)[number];

export const speciesCategories = [
  "All species",
  "Mammals",
  "Birds",
  "Reptiles",
  "Insects",
  "Plants",
  "Other",
] as const;
export type SpeciesCategory = (typeof speciesCategories)[number];

export function categorySlug(category: SpeciesCategory) {
  return category.toLowerCase().replace(/\s+/g, "-");
}

export function categoryFromSlug(slug: string): SpeciesCategory | null {
  return speciesCategories.find((category) => categorySlug(category) === slug) ?? null;
}
