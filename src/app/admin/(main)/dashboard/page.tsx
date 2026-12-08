import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import type { Activity, AdminInfo, Speaker, Symposium } from "@/types/db";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DashboardView, type ActivityRow, type WorkshopCard } from "./DashboardView";

function buildActivityDescription(
  activity: Activity,
): string {
  let description = "";
  if (activity.people) {
    description += `${activity.people.first_name} ${activity.people.last_name} `;
  } else {
    description += "A user ";
  }

  switch (activity.action_type) {
    case "INSERT":
      description += "created";
      break;
    case "UPDATE":
      description += "updated";
      break;
    case "DELETE":
      description += "deleted";
      break;
    default:
      description += activity.action_type;
  }

  switch (activity.table_name) {
    case "speakers": {
      const speaker = (activity.new_data ??
        activity.old_data ??
        {}) as Speaker;
      description += ` speaker ${speaker.name}`;
      const speakerSymposium = speaker.symposium ?? "unknown";
      description += ` for ${speakerSymposium} symposium`;
      break;
    }
    case "symposium": {
      const symposium = activity.new_data
        ? (activity.new_data as Symposium).year
        : null;
      description += ` ${symposium} symposium`;
      break;
    }
    case "people": {
      const pdata = activity.new_data ?? activity.old_data;
      const person = pdata
        ? `${(pdata as AdminInfo).first_name} ${(pdata as AdminInfo).last_name}`
        : "a user";
      description += ` user ${person}`;
      break;
    }
    case "news": {
      const article = activity.new_data ?? activity.old_data;
      const title = article ? (article as { title?: string }).title : "an article";
      description += ` news article ${title}`;
      break;
    }
    case "workshops":
    case "projects":
    case "forms": {
      const row = (activity.new_data ?? activity.old_data ?? {}) as { title?: string };
      const noun = activity.table_name.replace(/s$/, "");
      description += row.title ? ` ${noun} ${row.title}` : ` a ${noun}`;
      break;
    }
    default:
      description += ` on ${activity.table_name}`;
  }

  return description;
}

export default async function Page() {
  const cookieStore = await cookies();
  const supabase = await createClient(cookieStore);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const req: { data: AdminInfo | null } = await supabase
    .schema("admin")
    .from("people")
    .select()
    .eq("id", user?.id)
    .single();
  const data = req.data;

  if (!data || !data.account_setup) {
    redirect("/admin/setup");
  }

  const { data: activities } = await supabase
    .schema("admin")
    .from("activity_log")
    .select("*, people (first_name, last_name)")
    .order("created_at", { ascending: false })
    .limit(12);

  const { data: workshops } = await supabase
    .from("workshops")
    .select("*")
    .gte("datetime", new Date().toISOString())
    .order("datetime", { ascending: true })
    .limit(5);

  // submissions are behind RLS, so counts go through the service key like the forms page
  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_ADMIN_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  const [openForms, recentResponses, upcomingWorkshops, members] = await Promise.all([
    admin.from("forms").select("id, title, deadline").eq("status", "open").order("deadline", { ascending: true }),
    admin.from("form_submissions").select("id", { count: "exact", head: true }).gte("submitted_at", weekAgo),
    admin.from("workshops").select("id", { count: "exact", head: true }).gte("datetime", new Date().toISOString()),
    admin.schema("admin").from("people").select("id", { count: "exact", head: true }),
  ]);

  const rows: ActivityRow[] = (activities ?? []).map((activity) => ({
    id: activity.id,
    description: buildActivityDescription(activity as Activity),
    // activity_log.created_at has no timezone but is stored in UTC
    created_at:
      typeof activity.created_at === "string"
        ? /[zZ]|[+-]\d\d:?\d\d$/.test(activity.created_at)
          ? activity.created_at
          : `${activity.created_at}Z`
        : new Date(activity.created_at).toISOString(),
    table_name: activity.table_name,
    actor: activity.people
      ? `${activity.people.first_name} ${activity.people.last_name}`
      : null,
  }));

  const workshopCards: WorkshopCard[] = (workshops ?? []).map((w) => ({
    id: w.id,
    title: w.title,
    speaker: w.speaker,
    datetime:
      typeof w.datetime === "string"
        ? w.datetime
        : new Date(w.datetime).toISOString(),
    location: w.location,
    cover: w.cover,
    link: w.link,
  }));

  return (
    <DashboardView
      firstName={data.first_name ?? "there"}
      activities={rows}
      workshops={workshopCards}
      openForms={(openForms.data ?? []).map((f) => ({ id: f.id, title: f.title, deadline: f.deadline }))}
      stats={{
        openForms: openForms.data?.length ?? 0,
        responses: recentResponses.count ?? 0,
        workshops: upcomingWorkshops.count ?? 0,
        members: members.count ?? 0,
      }}
    />
  );
}
