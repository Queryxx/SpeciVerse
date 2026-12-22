"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Globe, HeartPulse, Info, MapPin, Sparkles, Utensils } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import Masonry, { type MasonryItem } from "@/components/ui/Masonry";
import { speciesImage } from "@/lib/species-image";
import type { Species } from "@/data/species";

const FRAMES = [
  { width: 800, height: 560 },
  { width: 600, height: 860 },
  { width: 700, height: 700 },
  { width: 640, height: 900 },
];

export function SpeciesWall({ speciesList }: { speciesList: Species[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = speciesList.find((item) => String(item.id) === selectedId) ?? null;

  const items: MasonryItem[] = speciesList.map((item, index) => {
    const frame = FRAMES[index % FRAMES.length] ?? FRAMES[0];
    return {
      id: item.id,
      img: speciesImage(item.image, 640),
      width: frame.width,
      height: frame.height,
      title: item.name,
      description: item.scientific,
      alt: item.imageAlt,
    };
  });

  return (
    <section className="species-wall" aria-labelledby="species-wall-title">
      <span className="chapter-label">THE FIELD GUIDE INDEX</span>
      <h1 id="species-wall-title">All species</h1>
      <p>
        Every record in the guide, laid out to wander through. Click any species to view its field
        file.
      </p>
      {items.length === 0 ? (
        <p className="empty-result">No species have been recorded yet.</p>
      ) : (
        <Masonry
          items={items}
          columnWidth={260}
          gap={14}
          radius={14}
          animateFrom="bottom"
          hoverEffect="zoom"
          captions="hover"
          draggable
          columns="auto"
          stagger={0.028}
          duration={0.42}
          bounce={0.15}
          blurToFocus={false}
          focusOnHover={false}
          parallax={0}
          revealOnScroll
          onItemClick={(item, _index, event) => {
            event.preventDefault();
            setSelectedId(String(item.id));
          }}
        />
      )}

      {/* Species Detail Dialog */}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0 border-border bg-card text-card-foreground shadow-2xl sm:rounded-2xl">
          {selected ? (
            <div>
              {/* Header Image with Gradient Overlay */}
              <div className="relative aspect-video w-full overflow-hidden bg-muted">
                <img
                  src={speciesImage(selected.image, 1080)}
                  alt={selected.imageAlt || selected.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold backdrop-blur-md uppercase tracking-wider">
                      {selected.category}
                    </span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-semibold backdrop-blur-md"
                      style={{
                        backgroundColor: selected.statusTone
                          ? `${selected.statusTone}33`
                          : "rgba(255,255,255,0.2)",
                        color: selected.statusTone || "#fff",
                        border: `1px solid ${selected.statusTone || "rgba(255,255,255,0.3)"}`,
                      }}
                    >
                      {selected.status}
                    </span>
                  </div>
                  <DialogTitle className="font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
                    {selected.name}
                  </DialogTitle>
                  <DialogDescription className="mt-1 font-serif text-base italic text-white/80">
                    {selected.scientific}
                  </DialogDescription>
                </div>
              </div>

              {/* Content Body */}
              <div className="space-y-6 p-6">
                {/* Introduction */}
                <div>
                  <h4 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-moss">
                    <Info className="h-4 w-4" /> Overview & Characteristics
                  </h4>
                  <p className="text-sm leading-relaxed text-foreground/90">
                    {selected.introduction}
                  </p>
                </div>

                {/* Quick Info Grid */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border/80 bg-muted/40 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-moss">
                      <MapPin className="h-4 w-4" /> Habitat
                    </div>
                    <p className="mt-1 text-xs text-foreground/90">{selected.habitat}</p>
                  </div>

                  <div className="rounded-xl border border-border/80 bg-muted/40 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-moss">
                      <Utensils className="h-4 w-4" /> Diet
                    </div>
                    <p className="mt-1 text-xs text-foreground/90">{selected.diet}</p>
                  </div>

                  <div className="rounded-xl border border-border/80 bg-muted/40 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-moss">
                      <Globe className="h-4 w-4" /> Geographic Range
                    </div>
                    <p className="mt-1 text-xs text-foreground/90">{selected.region}</p>
                  </div>

                  <div className="rounded-xl border border-border/80 bg-muted/40 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-moss">
                      <HeartPulse className="h-4 w-4" /> Wild Population
                    </div>
                    <p className="mt-1 text-xs text-foreground/90">{selected.wildPopulation}</p>
                  </div>
                </div>

                {/* Key Facts */}
                {selected.facts && selected.facts.length > 0 && (
                  <div>
                    <h4 className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-moss">
                      <Sparkles className="h-4 w-4" /> Notable Field Facts
                    </h4>
                    <ul className="space-y-2">
                      {selected.facts.map((fact, index) => (
                        <li
                          key={index}
                          className="flex items-start gap-2.5 rounded-lg border border-border/60 bg-background/50 p-3 text-xs text-foreground/90"
                        >
                          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-moss/20 font-mono text-[10px] font-bold text-moss">
                            {index + 1}
                          </span>
                          <span className="leading-relaxed">{fact}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Field Note */}
                {selected.fieldNote && (
                  <div className="rounded-xl border border-moss/30 bg-moss/5 p-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-moss">
                      Field Notes & Observations
                    </div>
                    <p className="mt-1.5 font-serif text-sm italic leading-relaxed text-foreground/85">
                      &ldquo;{selected.fieldNote}&rdquo;
                    </p>
                  </div>
                )}

                {/* Contributor Credit if present */}
                {selected.contributor && (
                  <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 px-3.5 py-2 text-xs text-muted-foreground">
                    <span>Field data contributor:</span>
                    <span className="font-semibold text-foreground">{selected.contributor}</span>
                  </div>
                )}

                {/* Action Footer */}
                <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
                  <Link
                    href={`/?species=${selected.id}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-moss px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-moss/90"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Open in Field Guide Reader
                  </Link>
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
