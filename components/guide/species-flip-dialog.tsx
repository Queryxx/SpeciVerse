"use client";

import { speciesImage } from "@/lib/species-image";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import FlipCard from "@/components/ui/FlipCard";
import type { Species } from "@/data/species";

type SpeciesFlipDialogProps = {
  species: Species | null;
  onOpenChange: (open: boolean) => void;
};

export function SpeciesFlipDialog({ species, onOpenChange }: SpeciesFlipDialogProps) {
  return (
    <Dialog open={Boolean(species)} onOpenChange={onOpenChange}>
      <DialogContent className="w-fit max-w-[calc(100%-2rem)] border-0 bg-transparent p-0 shadow-none sm:rounded-none">
        {species ? (
          <>
            <DialogTitle className="sr-only">{species.name}</DialogTitle>
            <FlipCard
              ariaLabel={`Flip ${species.name}`}
              className="max-h-[85dvh] max-w-[calc(100vw-2rem)]"
              width={340}
              height={460}
              radius={22}
              background="#f7f4ec"
              color="#1c3a2e"
              shadowColor="#1c3a2e"
              shadowOpacity={0.28}
              front={
                <span className="relative block h-full w-full">
                  <img
                    className="h-full w-full object-cover"
                    src={speciesImage(species.image, 828)}
                    alt={species.imageAlt}
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-5 pt-16 pb-5 text-white">
                    <span className="block font-serif text-3xl leading-none">{species.name}</span>
                    <span className="mt-2 block text-sm italic opacity-80">
                      {species.scientific}
                    </span>
                  </span>
                </span>
              }
              back={
                <span className="flex h-full flex-col gap-3 overflow-auto px-5 py-6 text-left">
                  <span className="text-[10px] font-semibold tracking-[0.16em] text-[#4e7a5c] uppercase">
                    {species.category} · {species.status}
                  </span>
                  <span className="font-serif text-3xl leading-none">{species.name}</span>
                  <span className="text-sm italic text-[#4e7a5c]">{species.scientific}</span>
                  <span className="text-sm leading-6">{species.introduction}</span>
                  <span className="text-sm leading-6">
                    <strong className="font-medium">Habitat. </strong>
                    {species.habitat}
                  </span>
                  <span className="text-sm leading-6">
                    <strong className="font-medium">Diet. </strong>
                    {species.diet}
                  </span>
                  <span className="text-sm leading-6">
                    <strong className="font-medium">Range. </strong>
                    {species.region}
                  </span>
                  <span className="text-sm leading-6">
                    <strong className="font-medium">In the wild. </strong>
                    {species.wildPopulation}
                  </span>
                </span>
              }
            />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
