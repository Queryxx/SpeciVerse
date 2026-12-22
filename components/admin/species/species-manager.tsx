"use client";

import { useState } from "react";

import { ActionProgress } from "@/components/admin/action-progress";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { SpeciesDropzone } from "@/components/admin/species/species-dropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useRealtime } from "@/hooks/use-realtime";
import { speciesCategories, speciesStatuses, type UploadedSpecies } from "@/lib/auth/types";

type SpeciesManagerProps = {
  initialSpecies: UploadedSpecies[];
};

export function SpeciesManager({ initialSpecies }: SpeciesManagerProps) {
  const [species, setSpecies] = useState(initialSpecies);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<UploadedSpecies | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useRealtime((event) => {
    if (event.type === "species_changed") {
      refresh();
    }
  });

  async function refresh() {
    const response = await fetch("/api/species");
    const body = (await response.json().catch(() => null)) as { species?: UploadedSpecies[]; error?: string } | null;
    if (!response.ok || !body?.species) {
      setError(body?.error ?? "Unable to load species.");
      return;
    }
    setSpecies(body.species);
  }

  async function onCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setError("");
    setNotice("");
    setPending(true);
    const response = await fetch("/api/species", {
      method: "POST",
      body: new FormData(formElement),
    });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    setPending(false);
    if (!response.ok) {
      setError(body?.error ?? "Unable to upload that species.");
      return;
    }
    formElement.reset();
    setResetKey((k) => k + 1);
    setNotice("Species uploaded.");
    await refresh();
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleteError("");
    setDeleting(true);
    const response = await fetch(`/api/species/${pendingDelete.id}`, { method: "DELETE" });
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    setDeleting(false);
    if (!response.ok) {
      setDeleteError(body?.error ?? "Unable to remove that species.");
      return;
    }
    const removed = pendingDelete.name;
    setPendingDelete(null);
    setNotice(`${removed} was removed.`);
    await refresh();
  }

  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-6 sm:gap-8">
      <header>
        <p className="text-xs tracking-[0.16em] text-moss">MEDIA DESK</p>
        <h1 className="mt-2 font-serif text-2xl sm:text-3xl md:text-4xl">Species</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Administrators and media managers can upload species portraits. These records stay in the staff library.
        </p>
      </header>

      <form className="grid gap-4 rounded-md border border-border bg-card p-5 md:grid-cols-2" onSubmit={onCreate}>
        <div className="space-y-2">
          <Label htmlFor="name">Common name</Label>
          <Input id="name" name="name" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="scientific">Scientific name</Label>
          <Input id="scientific" name="scientific" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <select
            id="category"
            name="category"
            defaultValue="Mammals"
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
          >
            {speciesCategories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            name="status"
            defaultValue="Least concern"
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
          >
            {speciesStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="region">Region</Label>
          <Input id="region" name="region" required />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="introduction">Introduction</Label>
          <Textarea id="introduction" name="introduction" required />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="image">Portrait Image</Label>
          <SpeciesDropzone id="image" name="image" resetSignal={resetKey} />
        </div>
        {error ? <p className="text-sm text-destructive md:col-span-2">{error}</p> : null}
        {notice ? <p className="text-sm text-moss md:col-span-2">{notice}</p> : null}
        {pending ? (
          <div className="md:col-span-2">
            <ActionProgress label="Uploading species…" />
          </div>
        ) : null}
        <Button type="submit" disabled={pending} className="md:col-span-2 md:w-fit">
          {pending ? "Uploading…" : "Upload species"}
        </Button>
      </form>

      {species.length === 0 ? (
        <p className="text-sm text-muted-foreground">No uploaded species yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {species.map((item) => (
            <li key={item.id} className="overflow-hidden rounded-md border border-border bg-card">
              <img src={item.image} alt={item.name} className="h-44 w-full object-cover" />
              <div className="space-y-2 p-4">
                <div>
                  <h2 className="font-serif text-2xl">{item.name}</h2>
                  <p className="text-sm text-muted-foreground italic">{item.scientific}</p>
                </div>
                <p className="text-sm leading-6">{item.introduction}</p>
                <p className="text-xs tracking-[0.08em] text-muted-foreground">
                  {item.category} · {item.status} · {item.region}
                </p>
                <p className="text-xs text-muted-foreground">Added by {item.createdByName}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDeleteError("");
                    setPendingDelete(item);
                  }}
                >
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmAction
        open={Boolean(pendingDelete)}
        title="Remove species?"
        description={
          pendingDelete
            ? `${pendingDelete.name} will be removed from the staff library. This cannot be undone.`
            : "This species will be removed from the staff library."
        }
        confirmLabel="Remove"
        pendingLabel="Removing…"
        pending={deleting}
        destructive
        error={deleteError}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        onConfirm={confirmDelete}
      />
    </section>
  );
}
