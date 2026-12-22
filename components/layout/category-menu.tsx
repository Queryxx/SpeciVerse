"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { categorySlug, speciesCategories } from "@/data/species";

export function CategoryMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Browse categories" className="category-trigger">
        <Menu size={21} aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        collisionPadding={12}
        className="w-56 rounded-2xl p-2"
      >
        <DropdownMenuItem asChild>
          <Link href="/book" prefetch={false} className="min-h-11 cursor-pointer">
            Field book
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/#models" prefetch={false} className="min-h-11 cursor-pointer">
            3D specimens
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-medium tracking-widest text-moss uppercase">
          Categories
        </DropdownMenuLabel>
        {speciesCategories.map((category) => (
          <DropdownMenuItem key={category} asChild>
            <Link
              className="min-h-11 cursor-pointer"
              prefetch={false}
              href={category === "All species" ? "/species" : "/category/" + categorySlug(category)}
            >
              {category}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
