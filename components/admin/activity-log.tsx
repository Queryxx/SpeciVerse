"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useRealtime } from "@/hooks/use-realtime";

type LogEntry = {
  id: string;
  actorId: string | null;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string | null;
  targetName: string | null;
  details: Record<string, unknown>;
  createdAt: string;
};

const actionBadges: Record<string, { label: string; badgeClass: string }> = {
  create_species: {
    label: "Added species",
    badgeClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20",
  },
  delete_species: {
    label: "Removed species",
    badgeClass: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20",
  },
  create_user: {
    label: "Created user",
    badgeClass: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20",
  },
  delete_user: {
    label: "Deleted user",
    badgeClass: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20",
  },
  update_role: {
    label: "Changed role",
    badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20",
  },
  change_password: {
    label: "Changed password",
    badgeClass: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-500/20",
  },
  login: {
    label: "Signed in",
    badgeClass: "bg-slate-500/10 text-slate-700 dark:text-slate-400 border border-slate-500/20",
  },
  contributor_created: {
    label: "Added contributor",
    badgeClass: "bg-teal-500/10 text-teal-700 dark:text-teal-400 border border-teal-500/20",
  },
  contributor_updated: {
    label: "Updated contributor",
    badgeClass: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20",
  },
  contributor_deleted: {
    label: "Removed contributor",
    badgeClass: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20",
  },
};

const PAGE_SIZE = 25;

export function ActivityLog() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
    if (filter) params.set("action", filter);
    const response = await fetch(`/api/logs?${params}`);
    const body = (await response.json().catch(() => null)) as {
      logs?: LogEntry[];
      total?: number;
    } | null;
    if (body?.logs) {
      setLogs(body.logs);
      setTotal(body.total ?? 0);
    }
    setLoading(false);
  }, [offset, filter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Realtime updates: automatically refresh logs when events arrive
  useRealtime((event) => {
    if (event.type === "users_changed" || event.type === "species_changed") {
      fetchLogs();
    }
  });

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  function formatDate(iso: string) {
    const d = new Date(iso);
    return d.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }

  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-4 sm:gap-6">
      <header>
        <p className="text-xs tracking-[0.16em] text-moss">AUDIT TRAIL</p>
        <h1 className="mt-2 font-serif text-2xl sm:text-3xl md:text-4xl">Activity Logs</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Monitor who contributed or removed species, created staff, changed roles, and performed administrative actions.
          Updates in real time.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <select
            className="h-9 rounded-md border border-input bg-card px-3 text-sm"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setOffset(0);
            }}
          >
            <option value="">All actions</option>
            <option value="create_species">Species added</option>
            <option value="delete_species">Species removed</option>
            <option value="create_user">Staff added</option>
            <option value="delete_user">Staff deleted</option>
            <option value="update_role">Role updated</option>
            <option value="change_password">Password changed</option>
            <option value="contributor_created">Contributor added</option>
            <option value="contributor_updated">Contributor updated</option>
            <option value="contributor_deleted">Contributor removed</option>
          </select>
          <Button variant="outline" size="sm" onClick={fetchLogs} disabled={loading}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </Button>
        </div>
        <span className="text-xs text-muted-foreground">
          {total} {total === 1 ? "activity record" : "activity records"}
        </span>
      </div>

      {logs.length === 0 && !loading ? (
        <div className="rounded-md border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No activity recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border bg-card">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-muted text-xs tracking-[0.12em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">TIMESTAMP</th>
                <th className="px-4 py-3 font-medium">CONTRIBUTOR / STAFF</th>
                <th className="px-4 py-3 font-medium">ACTION</th>
                <th className="px-4 py-3 font-medium">TARGET / ITEM</th>
                <th className="px-4 py-3 font-medium">EXTRA DETAILS</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => {
                const badge = actionBadges[log.action] ?? {
                  label: log.action,
                  badgeClass: "bg-muted text-muted-foreground border border-border",
                };
                return (
                  <tr key={log.id} className="border-t border-border hover:bg-muted/40 transition-colors">
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-medium">{log.actorName}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.badgeClass}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium">{log.targetName ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {log.details && Object.keys(log.details).length > 0
                        ? Object.entries(log.details)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(", ")
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button
            variant="outline"
            size="sm"
            disabled={offset === 0}
            onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
          >
            <ChevronLeft size={14} />
            Previous
          </Button>
          <span className="text-xs text-muted-foreground">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={offset + PAGE_SIZE >= total}
            onClick={() => setOffset(offset + PAGE_SIZE)}
          >
            Next
            <ChevronRight size={14} />
          </Button>
        </div>
      ) : null}
    </section>
  );
}
