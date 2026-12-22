"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { GuideHero } from "@/components/guide/guide-hero";
import { LivingModels } from "@/components/guide/living-models";
import { SpeciesCollection } from "@/components/guide/species-collection";
import { SpeciesReader } from "@/components/guide/species-reader";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { type Species, type SpeciesPage } from "@/data/species";

const SpeciesFlipDialog = dynamic(() =>
  import("@/components/guide/species-flip-dialog").then((module) => module.SpeciesFlipDialog),
);

type FieldGuideProps = {
  speciesList?: Species[];
  initialSpeciesId?: string;
};

export function FieldGuide({ speciesList = [], initialSpeciesId }: FieldGuideProps) {
  const activeList = speciesList;

  const initial = activeList.find((item) => item.id === initialSpeciesId) ?? activeList[0] ?? null;
  const [selected, setSelected] = useState<Species | null>(initial);
  const [activePage, setActivePage] = useState<SpeciesPage>("At a glance");
  const [inspected, setInspected] = useState<Species | null>(null);

  // Update selected if initialSpeciesId or activeList changes
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("species") ?? initialSpeciesId;
    const match = fromUrl ? activeList.find((item) => item.id === fromUrl) : undefined;
    if (match) {
      setSelected((current) => (current?.id === match.id ? current : match));
      return;
    }
    setSelected((current) => {
      if (current && activeList.some((item) => item.id === current.id)) return current;
      return activeList[0] ?? null;
    });
  }, [initialSpeciesId, activeList]);

  function turnTo(next: Species, page: SpeciesPage = "At a glance") {
    if (selected && next.id === selected.id && page === activePage) return;
    setSelected(next);
    setActivePage(page);
  }

  function showPrevious() {
    if (!selected || activeList.length === 0) return;
    const index = activeList.findIndex((item) => item.id === selected.id);
    const previous = activeList[(index - 1 + activeList.length) % activeList.length];
    if (previous) turnTo(previous, activePage);
  }

  function showNext() {
    if (!selected || activeList.length === 0) return;
    const index = activeList.findIndex((item) => item.id === selected.id);
    const next = activeList[(index + 1) % activeList.length];
    if (next) turnTo(next, activePage);
  }

  useEffect(() => {
    if (!initialSpeciesId) return;
    document.querySelector(".reader-section")?.scrollIntoView({ block: "start" });
  }, [initialSpeciesId]);

  function openSpecies(item: Species) {
    setInspected(item);
  }

  return (
    <main className="field-guide min-h-screen">
      <SiteHeader />
      <GuideHero />
      {selected ? (
        <SpeciesReader
          speciesList={activeList}
          selected={selected}
          activePage={activePage}
          onSelectPage={(page) => turnTo(selected, page)}
          onSelect={(next) => {
            if (next.id !== selected.id) setSelected(next);
          }}
          onPrevious={showPrevious}
          onNext={showNext}
          onInspect={openSpecies}
        />
      ) : (
        <section className="reader-section" aria-label="Species reading experience">
          <p className="empty-result">No species have been added yet.</p>
        </section>
      )}
      <LivingModels />
      <SpeciesCollection speciesList={activeList} onOpen={openSpecies} />
      {inspected && (
        <SpeciesFlipDialog
          species={inspected}
          onOpenChange={(open) => !open && setInspected(null)}
        />
      )}
      <SiteFooter />
    </main>
  );
}
