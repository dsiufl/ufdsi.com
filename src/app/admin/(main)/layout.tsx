import type { ReactNode } from "react";
import { AdminShell, type AdminNavItem } from "./components/AdminShell";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { AdminInfo } from "@/types/db";
import { createClient as createAdminClient } from "@supabase/supabase-js";

export default async function Layout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const supabase = await createClient(cookieStore);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/admin/login");
  }
  const req: { data: AdminInfo | null } = await supabase
    .schema("admin")
    .from("people")
    .select()
    .eq("id", user?.id)
    .single();
  const data = req.data;
  const actions = await supabase
    .schema("admin")
    .from("actions")
    .select()
    .contains("role", [data?.role]);

  const actionItems: AdminNavItem[] =
    actions.data?.map((action) => ({
      title: action.title,
      href: action.redirect,
    })) ?? [];

  const deduped = actionItems.filter(
    (a, i, arr) => arr.findIndex((x) => x.href === a.href) === i,
  );
  const withoutDashboard = deduped.filter((a) => a.href !== "/admin/dashboard");
  const navItems: AdminNavItem[] = [
    { title: "Dashboard", href: "/admin/dashboard" },
    ...withoutDashboard,
    ...(!deduped.some((a) => a.href === "/admin/templates")
      ? [{ title: "Templates", href: "/admin/templates" }]
      : []),
  ];

  // forms are read with the service key everywhere else in admin
  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_ADMIN_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
  const { data: openForms } = await admin
    .from("forms")
    .select("id, title")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(6);

  return (
    <AdminShell
      navItems={navItems}
      openForms={openForms ?? []}
      user={
        data
          ? {
              firstName: data.first_name ?? "User",
              lastName: data.last_name ?? "",
              email: data.email,
              role: data.role,
            }
          : undefined
      }
    >
      {children}
    </AdminShell>
  );
}
