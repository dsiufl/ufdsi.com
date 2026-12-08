import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, CalendarDays, FileText, Inbox, MapPin, User, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "../components/PageHeader";
import { surfaceCard } from "../components/styles";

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

type OpenForm = { id: string; title: string; deadline: string | null };

type Stats = { openForms: number; responses: number; workshops: number; members: number };

function Stat({ label, value, href, icon: Icon }: { label: string; value: number; href: string; icon: LucideIcon }) {
  return (
    <Link href={href} className={`${surfaceCard} group flex items-start justify-between p-5 transition-colors hover:border-foreground/15`}>
      <div>
        <div className="text-[13px] text-muted-foreground">{label}</div>
        <div className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">{value}</div>
      </div>
      <div className="flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
        <Icon className="size-4" />
      </div>
    </Link>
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

export function DashboardView({
  firstName,
  activities,
  workshops,
  openForms,
  stats,
}: {
  firstName: string;
  activities: ActivityRow[];
  workshops: WorkshopCard[];
  openForms: OpenForm[];
  stats: Stats;
}) {
  return (
    <>
      <PageHeader title={`Hi, ${firstName}`} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Open forms" value={stats.openForms} href="/admin/forms" icon={FileText} />
        <Stat label="Responses this week" value={stats.responses} href="/admin/forms" icon={Inbox} />
        <Stat label="Upcoming workshops" value={stats.workshops} href="/admin/workshops" icon={CalendarDays} />
        <Stat label="Users" value={stats.members} href="/admin/users" icon={Users} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className={`${surfaceCard} lg:col-span-2`}>
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-[15px] font-semibold">Recent activity</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            {activities.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-muted-foreground">Nothing yet.</div>
            ) : (
              <ul className="divide-y">
                {activities.map((row) => (
                  <li key={row.id} className="flex items-center gap-3 px-6 py-3">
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
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className={surfaceCard}>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-[15px] font-semibold">Upcoming workshops</CardTitle>
              <Button asChild variant="ghost" size="sm" className="-mr-2 h-8 text-muted-foreground">
                <Link href="/admin/workshops">
                  All <ArrowRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="pb-4">
              {workshops.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground">None scheduled.</div>
              ) : (
                <ul className="space-y-4">
                  {workshops.map((w) => {
                    const d = new Date(w.datetime);
                    return (
                      <li key={w.id} className="flex gap-3">
                        <div className="flex w-11 shrink-0 flex-col items-center rounded-lg bg-secondary py-1.5 text-secondary-foreground">
                          <span className="text-[10px] font-medium uppercase opacity-80">
                            {d.toLocaleDateString(undefined, { month: "short" })}
                          </span>
                          <span className="text-base font-semibold leading-none">{d.getDate()}</span>
                        </div>
                        <div className="min-w-0 text-sm">
                          <div className="truncate font-medium">{w.title}</div>
                          <div className="truncate text-muted-foreground">
                            {w.speaker} ·{" "}
                            {d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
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
            </CardContent>
          </Card>

          <Card className={surfaceCard}>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-[15px] font-semibold">Open forms</CardTitle>
              <Button asChild variant="ghost" size="sm" className="-mr-2 h-8 text-muted-foreground">
                <Link href="/admin/forms">
                  All <ArrowRight />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="px-3 pb-3">
              {openForms.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground">No forms are open.</div>
              ) : (
                <ul>
                  {openForms.map((f) => (
                    <li key={f.id}>
                      <Link
                        href={`/admin/forms/${f.id}`}
                        className="flex items-center justify-between gap-3 rounded-md px-3 py-2 text-sm hover:bg-muted"
                      >
                        <span className="truncate font-medium">{f.title}</span>
                        {f.deadline && (
                          <span className="shrink-0 text-xs text-muted-foreground">
                            closes {new Date(f.deadline).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
