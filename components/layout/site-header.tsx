import Link from "next/link";
import { Search } from "lucide-react";

import { SpeciverseMark } from "@/components/brand/speciverse-mark";
import { CategoryMenu } from "@/components/layout/category-menu";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand-mark" href="/" aria-label="SpeciVerse home">
        <SpeciverseMark className="brand-icon" animated />
        <span className="brand-word">
          Speci<em>Verse</em>
        </span>
      </Link>
      <nav className="guide-nav" aria-label="Main navigation">
        <Link href="/book" prefetch={false}>
          Field book
        </Link>
        <Link href="/#models" prefetch={false}>
          3D specimens
        </Link>
        <Link href="/species" prefetch={false}>
          All species
        </Link>
        <Link
          href="/#collection"
          prefetch={false}
          className="guide-search"
          aria-label="Search the guide"
        >
          <Search size={20} aria-hidden="true" />
        </Link>
        <CategoryMenu />
      </nav>
    </header>
  );
}
