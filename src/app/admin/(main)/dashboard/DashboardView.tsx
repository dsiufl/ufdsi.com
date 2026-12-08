"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { ChevronDown, FileText, MapPin, Plus, User } from "lucide-react";
import { Pill } from "../components/DataTable";
import { DOT_COLORS } from "../components/AdminShell";

export type ActivityRow = {
  id: string;
  description: string;
  created_at: string;
  table_name: string;
  actor?: string | null;
};

export type WorkshopCard = {
  id: string;
  title: string;
  speaker: string;
  datetime: string;
  location: string;
  cover: string;
  link: string | null;
};

type FormRow = {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "open" | "closed";
  deadline: string | null;
  capacity: number | null;
  responses: number;
  thisWeek: number;
};

const GROUPS = [
  { status: "open", label: "Open", pill: "bg-[#ff5722]/10 text-[#c2410c]" },
  { status: "draft", label: "Draft", pill: "bg-muted text-foreground" },
  { status: "closed", label: "Closed", pill: "bg-muted text-muted-foreground" },
] as const;

function due(deadline: string | null, status: FormRow["status"]) {
  if (!deadline) return <span className="text-muted-foreground">No deadline</span>;
  const days = Math.ceil((new Date(deadline).getTime() - Date.now()) / 864e5);
  if (status !== "open" || days < 0)
    return (
      <span className="text-muted-foreground">
        {new Date(deadline).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
      </span>
    );
  if (days === 0) return <span className="text-rose-600">Today</span>;
  if (days === 1) return <span className="text-rose-600">Tomorrow</span>;
  return <span>{days} days left</span>;
}

function FormGroup({
  label,
  pill,
  rows,
  colorOf,
}: {
  label: string;
  pill: string;
  rows: FormRow[];
  colorOf: (id: string) => string;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mt-7 first:mt-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-3 text-sm"
        aria-expanded={open}
      >
        <ChevronDown className={`size-4 text-muted-foreground transition-transform ${open ? "" : "-rotate-90"}`} />
        <span className={`rounded-md px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${pill}`}>{label}</span>
        <span className="text-muted-foreground">
          · {rows.length} {rows.length === 1 ? "form" : "forms"}
        </span>
      </button>

      {open && (
        <div className="mt-3">
          <div className="grid grid-cols-[minmax(0,1fr)_200px_120px] gap-4 border-b px-2 pb-2 text-sm text-muted-foreground sm:grid-cols-[minmax(0,1fr)_220px_140px]">
            <span className="pl-7">Name</span>
            <span className="text-right">Responses</span>
            <span className="text-right">Deadline</span>
          </div>
          {rows.map((f) => (
            <Link
              key={f.id}
              href={`/admin/forms/${f.id}`}
              className="grid grid-cols-[minmax(0,1fr)_200px_120px] items-center gap-4 border-b px-2 py-3.5 text-[15px] transition-colors hover:bg-accent sm:grid-cols-[minmax(0,1fr)_220px_140px]"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className={`size-3 shrink-0 rounded-[4px] ${colorOf(f.id)}`} />
                <span className="truncate">{f.title}</span>
              </span>
              <span className="flex items-center justify-end gap-2 whitespace-nowrap tabular-nums">
                {f.thisWeek > 0 && <Pill tone="brand">+{f.thisWeek} this week</Pill>}
                <span>
                  {f.responses}
                  {f.capacity ? <span className="text-muted-foreground"> / {f.capacity}</span> : null}
                </span>
              </span>
              <span className="text-right">{due(f.deadline, f.status)}</span>
            </Link>
          ))}
          {label !== "Closed" && (
            <Link
              href="/admin/forms/new"
              className="flex items-center gap-2 px-2 py-3.5 text-[15px] text-muted-foreground hover:text-foreground"
            >
              <Plus className="size-4" />
              New form
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

const card = "rounded-[24px] border bg-card shadow-[0_1px_3px_rgba(16,24,40,0.05)]";

export function DashboardView({
  firstName,
  activities,
  workshops,
  forms,
}: {
  firstName: string;
  activities: ActivityRow[];
  workshops: WorkshopCard[];
  forms: FormRow[];
}) {
  // same dot colors as the sidebar, which lists open forms newest first
  const openIds = forms.filter((f) => f.status === "open").map((f) => f.id);
  const colorOf = (id: string) => {
    const i = openIds.indexOf(id);
    return i === -1 ? "bg-muted-foreground/30" : DOT_COLORS[i % DOT_COLORS.length];
  };
  const today = new Date().toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric" });

  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-10 -right-10 -top-14 h-72 opacity-70 [background-image:linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] [background-size:56px_56px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />
      <div className="relative pb-8 pt-4">
        <div className="text-[15px] text-foreground/80">{today}</div>
        <h1 className="m-0 mt-3 text-4xl font-semibold tracking-[-0.03em] sm:text-5xl md:text-5xl">Hello, {firstName}</h1>
      </div>

      <section className={`relative p-6 sm:p-8 ${card}`}>
        <div className="flex items-center gap-3">
          <FileText className="size-5 text-primary" />
          <h2 className="m-0 text-xl font-medium">Forms</h2>
        </div>
        {forms.length === 0 ? (
          <p className="m-0 mt-6 text-sm text-muted-foreground">No forms yet.</p>
        ) : (
          GROUPS.map((g) => {
            const rows = forms.filter((f) => f.status === g.status);
            return rows.length ? (
              <FormGroup key={g.status} label={g.label} pill={g.pill} rows={rows} colorOf={colorOf} />
            ) : null;
          })
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <section className={`p-6 lg:col-span-2 ${card}`}>
          <div className="flex items-center justify-between">
            <h2 className="m-0 text-lg font-medium">Upcoming workshops</h2>
            <Link href="/admin/workshops" className="text-sm text-primary hover:underline">
              All
            </Link>
          </div>
          {workshops.length === 0 ? (
            <p className="m-0 mt-4 text-sm text-muted-foreground">None scheduled.</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {workshops.map((w) => {
                const d = new Date(w.datetime);
                return (
                  <li key={w.id} className="flex gap-3">
                    <div className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-secondary py-1.5 text-secondary-foreground">
                      <span className="text-[10px] font-semibold uppercase">
                        {d.toLocaleDateString("en-US", { month: "short" })}
                      </span>
                      <span className="text-lg font-semibold leading-none">{d.getDate()}</span>
                    </div>
                    <div className="min-w-0 text-sm">
                      <div className="truncate text-[15px] font-medium">{w.title}</div>
                      <div className="truncate text-muted-foreground">
                        {w.speaker} · {d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                      </div>
                      {w.location && (
                        <div className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                          <MapPin className="size-3" />
                          {w.location}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className={`p-6 lg:col-span-3 ${card}`}>
          <h2 className="m-0 text-lg font-medium">Recent activity</h2>
          {activities.length === 0 ? (
            <p className="m-0 mt-4 text-sm text-muted-foreground">Nothing yet.</p>
          ) : (
            <ul className="mt-2 divide-y">
              {activities.map((row) => (
                <li key={row.id} className="flex items-center gap-3 py-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-secondary-foreground">
                    {row.actor ? initials(row.actor) : <User className="size-4" />}
                  </div>
                  <div className="min-w-0 flex-1 text-sm">{row.description}</div>
                  <time
                    dateTime={row.created_at}
                    title={new Date(row.created_at).toLocaleString()}
                    className="shrink-0 text-xs text-muted-foreground"
                  >
                    {formatDistanceToNow(new Date(row.created_at), { addSuffix: true })}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
