"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { BookOpen, Code2, GraduationCap, Sparkles } from "lucide-react";

import { SpeciverseMark } from "@/components/brand/speciverse-mark";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useRealtime } from "@/hooks/use-realtime";
import type { Contributor } from "@/lib/server/contributors";

// Initial fallback students while loading or offline
const DEFAULT_DEVELOPERS: Partial<Contributor>[] = [
  { id: "1", name: "John Rix Domaoal", sub_role: "Lead Developer", group_label: "BSIT 4" },
  { id: "2", name: "BSIT Developer Student 2", sub_role: "Developer", group_label: "BSIT 4" },
  { id: "3", name: "BSIT Developer Student 3", sub_role: "Developer", group_label: "BSIT 4" },
];

const DEFAULT_CONTRIBUTORS: Partial<Contributor>[] = [
  {
    id: "4",
    name: "BTLED Contributor Student 1",
    sub_role: "Field Researcher",
    group_label: "BTLED 3",
  },
  {
    id: "5",
    name: "BTLED Contributor Student 2",
    sub_role: "Data Curator",
    group_label: "BTLED 3",
  },
  {
    id: "6",
    name: "BTLED Contributor Student 3",
    sub_role: "Content Reviewer",
    group_label: "BTLED 3",
  },
  {
    id: "7",
    name: "BTLED Contributor Student 4",
    sub_role: "Species Documentation",
    group_label: "BTLED 3",
  },
];

export function SiteFooter() {
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);

  async function loadContributors() {
    try {
      const res = await fetch("/api/contributors");
      const body = (await res.json().catch(() => null)) as { contributors?: Contributor[] } | null;
      if (res.ok && body?.contributors && body.contributors.length > 0) {
        setContributors(body.contributors);
      }
    } catch {
      // Fallback in place
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    if (creditsOpen) loadContributors();
  }, [creditsOpen]);

  useRealtime({
    enabled: creditsOpen,
    onEvent: (event) => {
      if (event.type === "contributors_changed") loadContributors();
    },
  });

  const developers =
    loaded && contributors.length > 0
      ? contributors.filter((c) => c.role === "developer")
      : DEFAULT_DEVELOPERS;

  const dataContributors =
    loaded && contributors.length > 0
      ? contributors.filter((c) => c.role === "contributor")
      : DEFAULT_CONTRIBUTORS;

  return (
    <footer className="site-footer">
      <a className="brand-mark" href="/" aria-label="SpeciVerse home">
        <SpeciverseMark className="brand-icon" />
        <span className="brand-word">
          Speci<em>Verse</em>
        </span>
      </a>

      <span>Keep a little wonder close.</span>

      {/* UA Developer & Contributor Credits Link & Logo */}
      <Dialog open={creditsOpen} onOpenChange={setCreditsOpen}>
        <DialogTrigger asChild>
          <button
            type="button"
            className="footer-dev-trigger group cursor-pointer inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/70 px-3 py-1.5 text-xs text-muted-foreground transition-all hover:border-moss/60 hover:bg-moss/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="View developers and data contributors"
          >
            <Image
              width={20}
              height={20}
              src="/images/ua.png"
              alt="University of Abra Logo"
              className="h-5 w-5 rounded-full object-contain transition-transform group-hover:scale-110"
            />
            <span className="font-sans text-[11px] tracking-wide">
              Developed by:{" "}
              <span className="font-semibold text-foreground underline decoration-moss/50 underline-offset-2 transition-colors group-hover:text-moss group-hover:decoration-moss">
                UA student
              </span>
            </span>
          </button>
        </DialogTrigger>

        <DialogContent className="max-w-lg border-border bg-card text-card-foreground shadow-2xl sm:rounded-2xl p-0 overflow-hidden">
          {/* Dialog Header with University Branding */}
          <div className="border-b border-border/70 bg-muted/40 px-6 pt-6 pb-5 text-center">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-background p-1.5 shadow-xs ring-2 ring-moss/30">
              <Image
                width={52}
                height={52}
                src="/images/ua.png"
                alt="University of Abra"
                className="h-full w-full rounded-full object-contain"
              />
            </div>
            <DialogTitle className="font-serif text-lg font-bold tracking-tight text-foreground sm:text-xl">
              University of Abra
            </DialogTitle>
            <DialogDescription className="mt-1 text-xs text-muted-foreground">
              SpeciVerse — The Living Species Guide Project Team
            </DialogDescription>
          </div>

          {/* Dialog Body with BSIT 4 and BTLED 3 sections */}
          <div className="space-y-4 px-6 py-5 max-h-[60vh] overflow-y-auto">
            {/* BSIT 4 Developers Section */}
            <div className="rounded-xl border border-border/80 bg-background/60 p-4 transition-colors hover:border-moss/40">
              <div className="mb-3 flex items-center justify-between border-b border-border/60 pb-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-moss/15 text-moss">
                    <Code2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-serif text-sm font-bold tracking-wide text-foreground">
                      BSIT 4 Developers students
                    </h3>
                  </div>
                </div>
                <span className="rounded-full bg-moss/15 px-2.5 py-0.5 font-sans text-[10px] font-semibold text-moss">
                  BSIT 4
                </span>
              </div>

              <div className="space-y-2">
                {developers.map((dev, index) => (
                  <div
                    key={dev.id || index}
                    className="flex items-center justify-between rounded-lg border border-border/40 bg-muted/30 px-3 py-2 text-xs transition-colors hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-3.5 w-3.5 text-moss/70" />
                      <span className="font-medium text-foreground">{dev.name}</span>
                    </div>
                    <span className="rounded-md bg-background/80 px-2 py-0.5 text-[10px] text-muted-foreground border border-border/40">
                      {dev.sub_role || "Developer"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Data contributors BTLED 3 students Section */}
            <div className="rounded-xl border border-border/80 bg-background/60 p-4 transition-colors hover:border-moss/40">
              <div className="mb-3 flex items-center justify-between border-b border-border/60 pb-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-moss/15 text-moss">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-serif text-sm font-bold tracking-wide text-foreground">
                      Data contributors BTLED 3 students
                    </h3>
                  </div>
                </div>
                <span className="rounded-full bg-moss/15 px-2.5 py-0.5 font-sans text-[10px] font-semibold text-moss">
                  BTLED 3
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {dataContributors.map((contributor, index) => (
                  <div
                    key={contributor.id || index}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border/40 bg-muted/30 px-3 py-2 text-xs transition-colors hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="h-3 w-3 text-moss/70 shrink-0" />
                      <span className="font-medium text-foreground truncate">
                        {contributor.name}
                      </span>
                    </div>
                    {contributor.sub_role ? (
                      <span className="shrink-0 text-[10px] text-muted-foreground/80">
                        {contributor.sub_role}
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer Note */}
          <div className="border-t border-border/70 bg-muted/30 px-6 py-3 text-center">
            <p className="font-sans text-[10px] text-muted-foreground tracking-wider uppercase">
              Academic Collaboration • University of Abra
            </p>
          </div>
        </DialogContent>
      </Dialog>

      <span>AN OPEN BOOK ON THE NATURAL WORLD</span>
    </footer>
  );
}
