"use client";

import { useState } from "react";
import { BookOpen, Code2, Edit2, GraduationCap, Plus, Sparkles, Trash2, X } from "lucide-react";

import { ActionProgress } from "@/components/admin/action-progress";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRealtime } from "@/hooks/use-realtime";
import type { Contributor, ContributorRole } from "@/lib/server/contributors";

type ContributorManagerProps = {
  initialContributors: Contributor[];
};

export function ContributorManager({ initialContributors }: ContributorManagerProps) {
  const [contributors, setContributors] = useState<Contributor[]>(initialContributors);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);

  // Form State
  const [role, setRole] = useState<ContributorRole>("developer");
  const [groupLabel, setGroupLabel] = useState("BSIT 4");

  // Edit Modal State
  const [editingItem, setEditingItem] = useState<Contributor | null>(null);
  const [editPending, setEditPending] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete Confirm State
  const [deletingItem, setDeletingItem] = useState<Contributor | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useRealtime((event) => {
    if (event.type === "contributors_changed") {
      refresh();
    }
  });

  async function refresh() {
    const res = await fetch("/api/contributors");
    const body = (await res.json().catch(() => null)) as { contributors?: Contributor[]; error?: string } | null;
    if (res.ok && body?.contributors) {
      setContributors(body.contributors);
    }
  }

  async function onCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setError("");
    setNotice("");
    setPending(true);

    const formData = new FormData(formElement);
    const name = String(formData.get("name") ?? "").trim();
    const subRole = String(formData.get("sub_role") ?? "").trim();
    const sortOrder = Number(formData.get("sort_order") ?? 0);

    try {
      const response = await fetch("/api/contributors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          role,
          group_label: groupLabel,
          sub_role: subRole,
          sort_order: sortOrder,
        }),
      });

      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setPending(false);

      if (!response.ok) {
        setError(body?.error ?? "Unable to add person.");
        return;
      }

      formElement.reset();
      setNotice(`Added "${name}" successfully.`);
      await refresh();
    } catch {
      setPending(false);
      setError("An unexpected error occurred while saving.");
    }
  }

  async function onSaveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingItem) return;
    setEditError("");
    setEditPending(true);

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const itemRole = String(formData.get("role") ?? editingItem.role) as ContributorRole;
    const itemGroup = String(formData.get("group_label") ?? editingItem.group_label).trim();
    const subRole = String(formData.get("sub_role") ?? "").trim();
    const sortOrder = Number(formData.get("sort_order") ?? 0);

    try {
      const response = await fetch(`/api/contributors/${editingItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          role: itemRole,
          group_label: itemGroup,
          sub_role: subRole,
          sort_order: sortOrder,
        }),
      });

      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setEditPending(false);

      if (!response.ok) {
        setEditError(body?.error ?? "Unable to update person.");
        return;
      }

      setEditingItem(null);
      setNotice(`Updated "${name}" successfully.`);
      await refresh();
    } catch {
      setEditPending(false);
      setEditError("An unexpected error occurred while updating.");
    }
  }

  async function onDelete() {
    if (!deletingItem) return;
    setDeleteError("");
    setDeletePending(true);

    try {
      const response = await fetch(`/api/contributors/${deletingItem.id}`, {
        method: "DELETE",
      });

      setDeletePending(false);
      if (!response.ok) {
        setDeleteError("Unable to delete person.");
        return;
      }

      const deletedName = deletingItem.name;
      setDeletingItem(null);
      setNotice(`Removed "${deletedName}" successfully.`);
      await refresh();
    } catch {
      setDeletePending(false);
      setDeleteError("An unexpected error occurred while deleting.");
    }
  }

  const developers = contributors.filter((c) => c.role === "developer");
  const dataContributors = contributors.filter((c) => c.role === "contributor");

  return (
    <div className="space-y-8 sm:space-y-10 p-4 sm:p-6 md:p-8">
      <div>
        <h1 className="font-serif text-xl font-bold tracking-tight text-foreground sm:text-2xl md:text-3xl">
          Contributors & Developers
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage the students, developers, and field contributors credited in the footer dialog of SpeciVerse.
        </p>
      </div>

      {/* Add New Contributor Form */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
        <h2 className="mb-4 flex items-center gap-2 font-serif text-lg font-semibold text-foreground">
          <Plus className="h-5 w-5 text-moss" /> Add Team Member
        </h2>

        <form onSubmit={onCreate} className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input id="name" name="name" placeholder="e.g. John Rix Domaoal" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">Role Category</Label>
            <select
              id="role"
              name="role"
              value={role}
              onChange={(e) => {
                const next = e.target.value as ContributorRole;
                setRole(next);
                if (next === "developer") setGroupLabel("BSIT 4");
                else if (next === "contributor") setGroupLabel("BTLED 3");
              }}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="developer">Developer (BSIT)</option>
              <option value="contributor">Data Contributor (BTLED)</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="group_label">Group / Class Label</Label>
            <div className="flex gap-2">
              <Input
                id="group_label"
                name="group_label"
                value={groupLabel}
                onChange={(e) => setGroupLabel(e.target.value)}
                placeholder="e.g. BSIT 4 or BTLED 3"
                required
              />
              <button
                type="button"
                onClick={() => setGroupLabel("BSIT 4")}
                className="shrink-0 rounded-md border border-border px-2 text-xs hover:bg-muted"
              >
                BSIT 4
              </button>
              <button
                type="button"
                onClick={() => setGroupLabel("BTLED 3")}
                className="shrink-0 rounded-md border border-border px-2 text-xs hover:bg-muted"
              >
                BTLED 3
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sub_role">Position / Sub-role (Optional)</Label>
            <Input id="sub_role" name="sub_role" placeholder="e.g. Lead Developer, Field Researcher" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="sort_order">Sort Order</Label>
            <Input id="sort_order" name="sort_order" type="number" defaultValue={0} min={0} />
          </div>

          <div className="flex items-end">
            <div className="w-full space-y-3">
              {pending ? <ActionProgress label="Adding member…" /> : null}
              <Button type="submit" disabled={pending} className="w-full">
                {pending ? "Adding…" : "Add Member"}
              </Button>
            </div>
          </div>

          {error ? <p className="col-span-full text-sm text-destructive">{error}</p> : null}
          {notice ? <p className="col-span-full text-sm font-medium text-moss">{notice}</p> : null}
        </form>
      </div>

      {/* Developers Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-moss/15 text-moss">
              <Code2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-foreground">Developers (BSIT)</h2>
              <p className="text-xs text-muted-foreground">{developers.length} registered</p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[550px] text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs tracking-wider text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Group</th>
                <th className="px-4 py-3 font-semibold">Role / Title</th>
                <th className="px-4 py-3 font-semibold text-center">Order</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {developers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-sm text-muted-foreground">
                    No developers added yet.
                  </td>
                </tr>
              ) : (
                developers.map((dev) => (
                  <tr key={dev.id} className="transition-colors hover:bg-muted/30">
                    <td className="px-4 py-3.5 font-medium text-foreground">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-moss" />
                        <span>{dev.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-moss/15 px-2.5 py-0.5 text-xs font-semibold text-moss">
                        {dev.group_label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">{dev.sub_role || "Developer"}</td>
                    <td className="px-4 py-3.5 text-center font-mono text-xs">{dev.sort_order}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingItem(dev)}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          title="Edit"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError("");
                            setDeletingItem(dev);
                          }}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Contributors Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-moss/15 text-moss">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-foreground">Data Contributors (BTLED)</h2>
              <p className="text-xs text-muted-foreground">{dataContributors.length} registered</p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[550px] text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs tracking-wider text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Group</th>
                <th className="px-4 py-3 font-semibold">Role / Title</th>
                <th className="px-4 py-3 font-semibold text-center">Order</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {dataContributors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-sm text-muted-foreground">
                    No data contributors added yet.
                  </td>
                </tr>
              ) : (
                dataContributors.map((c) => (
                  <tr key={c.id} className="transition-colors hover:bg-muted/30">
                    <td className="px-4 py-3.5 font-medium text-foreground">
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-moss" />
                        <span>{c.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-moss/15 px-2.5 py-0.5 text-xs font-semibold text-moss">
                        {c.group_label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">{c.sub_role || "Contributor"}</td>
                    <td className="px-4 py-3.5 text-center font-mono text-xs">{c.sort_order}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingItem(c)}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          title="Edit"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError("");
                            setDeletingItem(c);
                          }}
                          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal Dialog */}
      <Dialog open={Boolean(editingItem)} onOpenChange={(open) => !open && !editPending && setEditingItem(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Team Member</DialogTitle>
            <DialogDescription>
              Update member details, group, or display order.
            </DialogDescription>
          </DialogHeader>

          {editingItem && (
            <form onSubmit={onSaveEdit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input id="edit-name" name="name" defaultValue={editingItem.name} required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-role">Role Category</Label>
                <select
                  id="edit-role"
                  name="role"
                  defaultValue={editingItem.role}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="developer">Developer</option>
                  <option value="contributor">Data Contributor</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-group">Group Label</Label>
                <Input id="edit-group" name="group_label" defaultValue={editingItem.group_label} required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-subrole">Sub-role / Title</Label>
                <Input id="edit-subrole" name="sub_role" defaultValue={editingItem.sub_role} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-sort">Sort Order</Label>
                <Input id="edit-sort" name="sort_order" type="number" defaultValue={editingItem.sort_order} min={0} />
              </div>

              {editPending ? <ActionProgress label="Saving changes…" /> : null}
              {editError ? <p className="text-sm text-destructive">{editError}</p> : null}

              <DialogFooter>
                <Button type="button" variant="outline" disabled={editPending} onClick={() => setEditingItem(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={editPending}>
                  {editPending ? "Saving…" : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmAction
        open={Boolean(deletingItem)}
        title="Remove team member?"
        description={
          deletingItem
            ? `${deletingItem.name} will be removed from the credits in the footer. This cannot be undone.`
            : "This person will be removed from the credits in the footer."
        }
        confirmLabel="Remove"
        pendingLabel="Removing…"
        pending={deletePending}
        destructive
        error={deleteError}
        onOpenChange={(open) => {
          if (!open) setDeletingItem(null);
        }}
        onConfirm={onDelete}
      />
    </div>
  );
}
