"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Pause, Play } from "lucide-react";

import { speciesImage } from "@/lib/species-image";
import { Button } from "@/components/ui/button";
import CardSwap, { type CardSwapHandle } from "@/components/ui/CardSwap";
import { SpeciesPageContent } from "@/components/guide/species-page";
import { speciesPages, type Species, type SpeciesPage } from "@/data/species";

type SpeciesReaderProps = {
  speciesList: Species[];
  selected: Species;
  activePage: SpeciesPage;
  onSelectPage: (page: SpeciesPage) => void;
  onSelect: (species: Species) => void;
  onPrevious: () => void;
  onNext: () => void;
  onInspect: (species: Species) => void;
};

export function SpeciesReader({
  speciesList,
  selected,
  activePage,
  onSelectPage,
  onSelect,
  onPrevious,
  onNext,
  onInspect,
}: SpeciesReaderProps) {
  const [playing, setPlaying] = useState(false);
  const swapRef = useRef<CardSwapHandle>(null);
  const skipSync = useRef(false);

  const plateItems = useMemo(
    () =>
      speciesList.map((item) => ({
        title: item.name,
        image: speciesImage(item.image, 828),
        alt: item.imageAlt || item.name,
      })),
    [speciesList],
  );

  const currentIndex = speciesList.findIndex((item) => item.id === selected.id);
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;
  const plateNumber = String(safeIndex + 1).padStart(3, "0");
  const totalCount = String(speciesList.length).padStart(2, "0");

  function handleSwap(index: number) {
    const next = speciesList[index];
    if (!next || next.id === selected.id) return;
    skipSync.current = true;
    onSelect(next);
  }

  useEffect(() => {
    if (skipSync.current) {
      skipSync.current = false;
      return;
    }
    const index = speciesList.findIndex((item) => item.id === selected.id);
    if (index >= 0) swapRef.current?.show(index);
  }, [selected.id, speciesList]);

  return (
    <section className="reader-section" aria-label="Species reading experience">
      <div className="book-spread">
        <div className="book-page text-page" aria-live="polite">
          <div className="page-topline">
            <span>THE WILD, OBSERVED</span>
            <span>
              {String(safeIndex + 1).padStart(2, "0")} <span className="topline-dash">—</span>{" "}
              {totalCount}
            </span>
          </div>
          <button type="button" className="animal-heading" onClick={() => onInspect(selected)}>
            <span className="species-category">
              {selected.category.toUpperCase()} <span>·</span> {selected.status.toUpperCase()}
            </span>
            <span className="species-name">{selected.name}</span>
            <span className="scientific-name">{selected.scientific}</span>
          </button>

          <nav className="page-tabs" aria-label="Species information pages">
            {speciesPages.map((page, index) => (
              <Button
                key={page}
                variant="ghost"
                size="sm"
                className={`page-tab ${activePage === page ? "active" : ""}`}
                onClick={() => {
                  setPlaying(false);
                  onSelectPage(page);
                }}
                aria-current={activePage === page ? "page" : undefined}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                {page}
              </Button>
            ))}
          </nav>

          <SpeciesPageContent
            key={`${selected.id}-${activePage}`}
            species={selected}
            page={activePage}
          />

          {speciesList.length > 1 && (
            <div className="page-footer">
              <Button
                variant="ghost"
                size="icon"
                className="page-arrow"
                onClick={() => {
                  setPlaying(false);
                  if (swapRef.current) swapRef.current.prev();
                  else onPrevious();
                }}
                aria-label="Previous species"
                title="Previous species"
              >
                <ArrowLeft size={17} />
              </Button>
              <span>
                TURN THE PAGE <BookOpen size={14} />
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="page-arrow"
                onClick={() => {
                  setPlaying(false);
                  if (swapRef.current) swapRef.current.next();
                  else onNext();
                }}
                aria-label="Next species"
                title="Next species"
              >
                <ArrowRight size={17} />
              </Button>
            </div>
          )}
        </div>

        <div className="book-page image-page">
          <div className="species-card-swap">
            <CardSwap
              ref={swapRef}
              items={plateItems}
              width={560}
              height={400}
              cardDistance={54}
              verticalDistance={58}
              depth={90}
              skewAmount={-3}
              visibleCards={3}
              cardRadius={18}
              delay={7500}
              speed={1.35}
              bounce={0.15}
              parallax={0.5}
              hoverSpread={0.12}
              dim={0.5}
              autoplay={playing}
              intro={false}
              pauseOnHover
              draggable
              theme="light"
              onChange={handleSwap}
              onCardClick={(index) => {
                setPlaying(false);
                const next = speciesList[index];
                if (next) onInspect(next);
              }}
            />
          </div>
          <div className="image-page-footer">
            <span>
              SpeciVerse <span>BOTANICAL & ZOOLOGICAL RECORD</span>
            </span>
            {speciesList.length > 1 && (
              <button className="reader-play" type="button" onClick={() => setPlaying(!playing)}>
                {playing ? <Pause size={14} /> : <Play size={14} />}
                {playing ? "Pause" : "Slideshow"}
              </button>
            )}
            <span>NO. {plateNumber}</span>
          </div>
        </div>
      </div>
      <p className="reader-caption">
        <span>◦</span> HAND-BOUND STORIES FROM THE NATURAL WORLD <span>◦</span>
      </p>
    </section>
  );
}
