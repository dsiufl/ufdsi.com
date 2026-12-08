"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  Calendar,
  ExternalLink,
  FileText,
  GraduationCap,
  House,
  Layers,
  Newspaper,
  Plus,
  Settings,
  Users,
  Wrench,
} from "lucide-react";
import type { ReactNode } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { AdminBreadcrumbs } from "./AdminBreadcrumbs";
import { NavUser } from "./NavUser";

export type AdminNavItem = {
  title: string;
  href: string;
};

type OpenForm = { id: string; title: string };

// same order everywhere so a form keeps its color
export const DOT_COLORS = ["bg-violet-500", "bg-blue-600", "bg-teal-400", "bg-amber-400", "bg-rose-400", "bg-emerald-500"];

const ORDER = ["dashboard", "forms", "workshops", "symposium", "news", "projects", "templates", "users"];

function rank(href: string) {
  const i = ORDER.findIndex((k) => href.includes(k));
  return i === -1 ? ORDER.length : i;
}

function isActive(pathname: string, href: string) {
  if (href === "/admin/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function iconFor(href: string): LucideIcon {
  if (href.includes("forms")) return FileText;
  if (href.includes("users")) return Users;
  if (href.includes("symposium")) return GraduationCap;
  if (href.includes("workshop")) return Calendar;
  if (href.includes("news")) return Newspaper;
  if (href.includes("templates")) return Layers;
  if (href.includes("projects")) return Wrench;
  return House;
}

const itemClass =
  "h-11 gap-3 rounded-xl px-3 text-[15px] text-sidebar-foreground [&>svg]:size-[18px] [&>svg]:text-sidebar-foreground/80 hover:bg-sidebar-accent data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-foreground data-[active=true]:[&>svg]:text-primary group-data-[collapsible=icon]:!size-10 group-data-[collapsible=icon]:!p-2.5";

export function AdminShell({
  navItems,
  openForms,
  children,
  user,
}: {
  navItems: AdminNavItem[];
  openForms: OpenForm[];
  children: ReactNode;
  user?: { firstName: string; lastName: string; email?: string | null; role?: string | null };
}) {
  const pathname = usePathname();
  const items = [...navItems].sort((a, b) => rank(a.href) - rank(b.href));

  return (
    <SidebarProvider defaultOpen className="admin-root" style={{ "--sidebar-width": "17.5rem" } as React.CSSProperties}>
      <Sidebar variant="inset" collapsible="icon" className="px-1">
        <SidebarHeader className="pt-4">{user && <NavUser {...user} />}</SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {items.map((item) => {
                  const Icon = iconFor(item.href);
                  const badge = item.href.includes("forms") && openForms.length > 0 ? openForms.length : null;
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        tooltip={item.title}
                        isActive={isActive(pathname, item.href)}
                        className={itemClass}
                      >
                        <Link href={item.href}>
                          <Icon />
                          <span>{item.title === "Dashboard" ? "Home" : item.title}</span>
                          {badge && (
                            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-medium text-primary-foreground group-data-[collapsible=icon]:hidden">
                              {badge}
                            </span>
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarSeparator className="mx-3 my-2" />

          <SidebarGroup className="group-data-[collapsible=icon]:hidden">
            <div className="mb-1 flex items-center justify-between px-3">
              <SidebarGroupLabel className="h-auto px-0 text-[15px] font-normal text-sidebar-foreground">
                Open forms
              </SidebarGroupLabel>
              <Link
                href="/admin/forms/new"
                className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground transition-colors hover:bg-primary/15"
              >
                <Plus className="size-3.5" />
                New
              </Link>
            </div>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {openForms.length === 0 && (
                  <li className="px-3 py-2 text-sm text-muted-foreground">None open right now</li>
                )}
                {openForms.map((form, i) => (
                  <SidebarMenuItem key={form.id}>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === `/admin/forms/${form.id}`}
                      className="h-10 gap-3 rounded-xl px-3 text-[15px] hover:bg-sidebar-accent data-[active=true]:bg-sidebar-accent data-[active=true]:font-normal"
                    >
                      <Link href={`/admin/forms/${form.id}`}>
                        <span className={`size-3 shrink-0 rounded-[4px] ${DOT_COLORS[i % DOT_COLORS.length]}`} />
                        <span>{form.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="pb-4">
          <SidebarMenu className="gap-1">
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="View site" className={itemClass}>
                <a href="/" target="_blank" rel="noopener noreferrer">
                  <ExternalLink />
                  <span>View site</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                tooltip="Settings"
                isActive={isActive(pathname, "/admin/settings")}
                className={itemClass}
              >
                <Link href="/admin/settings">
                  <Settings />
                  <span>Settings</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-w-0 border md:peer-data-[variant=inset]:my-3 md:peer-data-[variant=inset]:mr-3 md:peer-data-[variant=inset]:rounded-[28px] md:peer-data-[variant=inset]:shadow-none">
        <header className="flex h-14 shrink-0 items-center gap-2 px-6 lg:px-10">
          <SidebarTrigger className="-ml-2 text-muted-foreground" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <AdminBreadcrumbs />
        </header>
        <div className="flex-1 px-6 pb-10 lg:px-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
