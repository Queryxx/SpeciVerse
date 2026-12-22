"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Database, PieChart as PieChartIcon, ShieldAlert, Sparkles, UserCheck } from "lucide-react";

import type { UploadedSpecies } from "@/lib/auth/types";

type DashboardChartsProps = {
  species: UploadedSpecies[];
};

const STATUS_COLORS: Record<string, string> = {
  "Least concern": "#10b981", // Emerald
  "Vulnerable": "#f59e0b",    // Amber
  "Endangered": "#ef4444",    // Rose
  "Other": "#8b5cf6",         // Purple
};

const CATEGORY_COLORS = [
  "#2d5a3d", // Forest moss
  "#3b82f6", // Blue
  "#f59e0b", // Amber
  "#10b981", // Emerald
  "#ec4899", // Pink
  "#8b5cf6", // Purple
];

export function DashboardCharts({ species }: DashboardChartsProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // 1. Category Distribution Data directly from real database records
  const categoryCounts: Record<string, number> = {};
  species.forEach((s) => {
    const cat = s.category || "Other";
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });
  const categoryData = Object.entries(categoryCounts).map(([name, count]) => ({
    name,
    count,
  }));

  // 2. Status Distribution Data directly from real database records
  const statusCounts: Record<string, number> = {};
  species.forEach((s) => {
    const st = s.status || "Unknown";
    statusCounts[st] = (statusCounts[st] || 0) + 1;
  });
  const statusData = Object.entries(statusCounts).map(([name, value]) => ({
    name,
    value,
    color: STATUS_COLORS[name] || "#6b7280",
  }));

  // 3. Contributor Breakdown Data directly from real database records
  const contributorCounts: Record<string, number> = {};
  species.forEach((s) => {
    const name = s.createdByName?.trim() || "Staff Member";
    contributorCounts[name] = (contributorCounts[name] || 0) + 1;
  });
  const contributorData = Object.entries(contributorCounts)
    .map(([name, uploads]) => ({ name, uploads }))
    .sort((a, b) => b.uploads - a.uploads);

  // Summary Metrics directly from real database records
  const totalSpeciesCount = species.length;
  const endangeredCount = species.filter((s) => s.status === "Endangered").length;
  const vulnerableCount = species.filter((s) => s.status === "Vulnerable").length;
  const watchCount = endangeredCount + vulnerableCount;

  if (!isMounted) {
    return (
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="h-64 rounded-md border border-border bg-card/50 animate-pulse" />
        <div className="h-64 rounded-md border border-border bg-card/50 animate-pulse" />
      </div>
    );
  }

  if (species.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border bg-card/40 p-12 text-center">
        <Database size={36} className="mx-auto text-muted-foreground/60" />
        <h3 className="mt-3 font-serif text-lg font-medium">No Database Records Found</h3>
        <p className="mt-1 text-sm text-muted-foreground max-w-md mx-auto">
          The database does not have any species records yet. Add species in the Media Desk to start
          seeing live charts and summaries.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Summary Highlights - 100% Real Database */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs uppercase tracking-wider">Database Species</span>
            <Sparkles size={16} className="text-moss" />
          </div>
          <p className="mt-2 text-2xl font-serif">{totalSpeciesCount}</p>
          <p className="text-xs text-muted-foreground mt-1">
            Real records stored in database
          </p>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs uppercase tracking-wider">Watch List</span>
            <ShieldAlert size={16} className="text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-serif text-amber-600 dark:text-amber-400">
            {watchCount}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {endangeredCount} endangered · {vulnerableCount} vulnerable
          </p>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs uppercase tracking-wider">Categories</span>
            <BarChart3 size={16} className="text-blue-500" />
          </div>
          <p className="mt-2 text-2xl font-serif">{categoryData.length}</p>
          <p className="text-xs text-muted-foreground mt-1">
            Active taxonomic groups
          </p>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs uppercase tracking-wider">Contributors</span>
            <UserCheck size={16} className="text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-serif">{contributorData.length}</p>
          <p className="text-xs text-muted-foreground mt-1">
            Staff & student uploaders
          </p>
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Chart 1: Species by Category */}
        <div className="rounded-md border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-serif text-lg font-medium">Species by Category</h3>
              <p className="text-xs text-muted-foreground">Live database distribution by group</p>
            </div>
            <BarChart3 size={18} className="text-moss" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <XAxis
                  dataKey="name"
                  stroke="#888888"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                />
                <YAxis
                  stroke="#888888"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                  formatter={(value: number) => [`${value} species`, "Database Count"]}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {categoryData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Conservation Status Breakdown */}
        <div className="rounded-md border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-serif text-lg font-medium">Conservation Status</h3>
              <p className="text-xs text-muted-foreground">Live database threat level breakdown</p>
            </div>
            <PieChartIcon size={18} className="text-moss" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`status-cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                  formatter={(value: number) => [`${value} species`, "Count"]}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  iconType="circle"
                  formatter={(value) => <span className="text-xs text-foreground">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Chart 3: Staff Contribution Tracker */}
      <div className="rounded-md border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-serif text-lg font-medium">Contributions by Person</h3>
            <p className="text-xs text-muted-foreground">
              Live tracking of who added species records to the database
            </p>
          </div>
          <UserCheck size={18} className="text-moss" />
        </div>

        {contributorData.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            No contributor data found.
          </div>
        ) : (
          <div className="grid gap-6 items-center md:grid-cols-2">
            <div className="h-48 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={contributorData}
                  layout="vertical"
                  margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                >
                  <XAxis type="number" stroke="#888888" fontSize={11} allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke="#888888"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    width={90}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                    formatter={(value: number) => [`${value} records`, "Uploaded"]}
                  />
                  <Bar dataKey="uploads" fill="#2d5a3d" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-medium text-muted-foreground tracking-wider uppercase">
                Contributors Ranked
              </p>
              <ul className="divide-y divide-border">
                {contributorData.map((item, idx) => (
                  <li key={item.name} className="flex items-center justify-between py-2 text-sm">
                    <span className="flex items-center gap-2">
                      <span className="flex size-5 items-center justify-center rounded-full bg-muted text-[10px] font-medium">
                        {idx + 1}
                      </span>
                      <span className="font-medium">{item.name}</span>
                    </span>
                    <span className="text-xs font-semibold text-moss">
                      {item.uploads} {item.uploads === 1 ? "species" : "species"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
