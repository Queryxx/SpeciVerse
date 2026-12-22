"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Box } from "lucide-react";
import { memo, useState } from "react";

const plates = [
  {
    src: "red-fox",
    name: "Red fox",
    scientific: "Vulpes vulpes",
    alt: "A red fox in a sunlit woodland",
  },
  {
    src: "monarch-butterfly",
    name: "Monarch butterfly",
    scientific: "Danaus plexippus",
    alt: "A monarch butterfly resting on a coneflower",
  },
  {
    src: "sea-turtle",
    name: "Green sea turtle",
    scientific: "Chelonia mydas",
    alt: "A sea turtle swimming over a reef",
  },
  {
    src: "snow-leopard",
    name: "Snow leopard",
    scientific: "Panthera uncia",
    alt: "A snow leopard on a rocky ridge",
  },
];

export const GuideHero = memo(function GuideHero() {
  const [index, setIndex] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const plate = plates[index];

  function step(direction: 1 | -1) {
    if (pending || previous !== null) return;
    setPending(true);
    setPrevious(index);
    setIndex((current) => (current + direction + plates.length) % plates.length);
  }

  return (
    <section className="guide-hero" aria-labelledby="guide-hero-title">
      <div className="guide-hero-panel">
        {[previous, index].map((i) => {
          if (i === null) return null;
          const current = i === index;
          const item = plates[i];
          return (
            <div
              key={item.src}
              className="guide-photo"
              data-plate={item.src}
              data-incoming={
                current && previous !== null ? (pending ? "pending" : "ready") : undefined
              }
              onAnimationEnd={() => {
                if (current) setPrevious(null);
              }}
            >
              <Image
                src={"/images/" + item.src + ".jpg"}
                alt={current ? item.alt : ""}
                fill
                sizes="(max-width: 700px) 100vw, (min-width: 1440px) 1080px, 84vw"
                loading="eager"
                fetchPriority="high"
                onLoad={() => {
                  if (current) setPending(false);
                }}
                onError={() => {
                  if (current && previous !== null) {
                    setIndex(previous);
                    setPrevious(null);
                    setPending(false);
                  }
                }}
              />
            </div>
          );
        })}
        <div className="guide-copy">
          <span className="chapter-label">A living field guide</span>
          <h1 id="guide-hero-title">
            Turn the <em>living pages</em>
          </h1>
          <p>
            Meet the species that share our world through wildlife portraits, field notes and
            interactive 3D models.
          </p>
          <div className="guide-actions">
            <Link className="guide-hero-button" href="/book" prefetch={false}>
              <BookOpen size={18} aria-hidden="true" /> Open book
            </Link>
            <a href="#models">
              <Box size={18} aria-hidden="true" /> Explore 3D
            </a>
          </div>
        </div>
        <div className="plate-controls">
          <div aria-live="polite" aria-atomic="true" key={plate.src} className="plate-caption">
            <span>
              Fig. 0{index + 1} <span aria-hidden="true">/</span> {plate.name}
            </span>
            <em>{plate.scientific}</em>
          </div>
          <button type="button" aria-label="Previous photograph" onClick={() => step(-1)}>
            <ArrowLeft size={18} />
          </button>
          <button type="button" aria-label="Next photograph" onClick={() => step(1)}>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
});
