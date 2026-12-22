"use client";

import { useState } from "react";

import { SpeciesFlipDialog } from "@/components/guide/species-flip-dialog";
import Masonry, { type MasonryItem } from "@/components/ui/Masonry";
import { speciesImage } from "@/lib/species-image";
import type { Species } from "@/data/species";

const FRAMES = [
  { width: 800, height: 560 },
  { width: 600, height: 860 },
  { width: 700, height: 700 },
  { width: 640, height: 900 },
];

export function CategoryWall({ speciesList }: { speciesList: Species[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = speciesList.find((item) => item.id === selectedId) ?? null;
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
    <>
      <div className="category-wall">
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
      </div>

      <SpeciesFlipDialog species={selected} onOpenChange={(open) => !open && setSelectedId(null)} />
    </>
  );
}
