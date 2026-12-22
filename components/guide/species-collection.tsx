"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Search } from "lucide-react";

import { speciesImage } from "@/lib/species-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { speciesCategories, type Species, type SpeciesCategory } from "@/data/species";

const InfiniteMenu = dynamic(() => import("@/components/ui/InfiniteMenu"), { ssr: false });

type SpeciesCollectionProps = {
  speciesList: Species[];
  onOpen: (species: Species) => void;
};

export function SpeciesCollection({ speciesList, onOpen }: SpeciesCollectionProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [category, onCategoryChange] = useState<SpeciesCategory>("All species");
  const [searchTerm, onSearchChange] = useState("");
  const query = useDeferredValue(searchTerm.trim().toLowerCase());
  const visible = useMemo(
    () =>
      speciesList.filter(
        (item) =>
          (category === "All species" || item.category === category) &&
          (!query ||
            [item.name, item.scientific, item.region, item.category]
              .join(" ")
              .toLowerCase()
              .includes(query)),
      ),
    [speciesList, category, query],
  );
  const menuItems = useMemo(
    () =>
      visible.map((item) => ({
        image: speciesImage(item.image, 640),
        title: item.name,
        description: item.scientific,
      })),
    [visible],
  );

  useEffect(() => {
    if (showMenu) return;
    const node = stageRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShowMenu(true);
          observer.disconnect();
        }
      },
      { rootMargin: "280px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [showMenu, menuItems.length]);

  return (
    <section className="collection-section" id="collection" aria-labelledby="collection-title">
      <div className="collection-heading">
        <div>
          <span className="chapter-label">THE FIELD GUIDE INDEX</span>
          <h2 id="collection-title">
            Wander <em>a little further</em>
          </h2>
        </div>
        <label className="search-field">
          <Search size={16} />
          <Input
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Find a species…"
            aria-label="Search species"
          />
        </label>
      </div>
      <div className="collection-toolbar">
        <div className="category-tabs" aria-label="Filter species by type">
          {speciesCategories.map((item) => (
            <Button
              key={item}
              variant="ghost"
              size="sm"
              className={`category-tab ${category === item ? "active" : ""}`}
              onClick={() => onCategoryChange(item)}
              aria-pressed={category === item}
            >
              {item}
            </Button>
          ))}
        </div>
        <div className="collection-actions">
          <span className="species-count">
            {visible.length} <span>SPECIES IN VIEW</span>
          </span>
          <Link href="/species" className="see-all-button">
            See all
          </Link>
        </div>
      </div>

      {menuItems.length === 0 ? (
        <p className="empty-result">No species found. Try another name or region.</p>
      ) : (
        <div className="infinite-stage" ref={stageRef}>
          {showMenu ? (
            <InfiniteMenu
              items={menuItems}
              count={Math.min(160, Math.max(48, visible.length * 3))}
              tileSize={0.63}
              roundness={0.2}
              zoom={1.38}
              pullBack={1}
              stretch={0.25}
              inertia={0.6}
              autoplay={0}
              grayscale={false}
              dim={0.5}
              intro
              showInfo
              theme="dark"
              accentColor="#ffffff"
              backgroundColor="#14261e"
              onItemClick={(_, index) => {
                const match = visible[index];
                if (match) onOpen(match);
              }}
            />
          ) : (
            <p className="book-loading">Loading portraits…</p>
          )}
        </div>
      )}
    </section>
  );
}
