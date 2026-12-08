"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  Calendar,
  ExternalLink,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Layers,
  Newspaper,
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
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { AdminBreadcrumbs } from "./AdminBreadcrumbs";
import { NavUser } from "./NavUser";

export type AdminNavItem = {
  title: string;
  href: string;
};

type Group = { label?: string; items: AdminNavItem[] };

const GROUPS: { label: string; match: string[] }[] = [
  { label: "Content", match: ["news", "projects", "workshops", "symposium"] },
  { label: "Events", match: ["forms", "templates"] },
  { label: "Team", match: ["users"] },
];

function groupItems(items: AdminNavItem[]): Group[] {
  const top: AdminNavItem[] = [];
  const groups = GROUPS.map((g) => ({ label: g.label, items: [] as AdminNavItem[] }));
  for (const item of items) {
    const i = GROUPS.findIndex((g) => g.match.some((m) => item.href.includes(m)));
    if (i === -1) top.push(item);
    else groups[i].items.push(item);
  }
  return [{ items: top }, ...groups].filter((g) => g.items.length);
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
  return LayoutDashboard;
}

const itemClass =
  "h-9 gap-2.5 px-2.5 text-[13.5px] text-sidebar-foreground [&>svg]:text-muted-foreground hover:bg-sidebar-accent/70 data-[active=true]:bg-background data-[active=true]:text-foreground data-[active=true]:shadow-[0_1px_2px_rgba(16,24,40,0.06),0_0_0_1px_hsl(var(--border))] data-[active=true]:[&>svg]:text-primary";

export function AdminShell({
  navItems,
  children,
  user,
}: {
  navItems: AdminNavItem[];
  children: ReactNode;
  user?: { firstName: string; lastName: string; email?: string | null; role?: string | null };
}) {
  const pathname = usePathname();
  const groups = groupItems(navItems);

  return (
    <SidebarProvider defaultOpen className="admin-root">
      <Sidebar variant="inset" collapsible="icon">
        <SidebarHeader className="pb-1 pt-3">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild className="hover:bg-sidebar-accent/70">
                <Link href="/admin/dashboard">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background p-1 shadow-[0_1px_2px_rgba(16,24,40,0.06)]">
                    <Image
                      src="/images/logo/hd-transparent-dsi-logo.png"
                      alt=""
                      width={28}
                      height={28}
                      className="h-auto w-full object-contain"
                    />
                  </div>
                  <div className="grid flex-1 text-left leading-tight">
                    <span className="truncate text-sm font-semibold text-foreground">UF DSI</span>
                    <span className="truncate text-xs text-muted-foreground">Data Science &amp; Informatics</span>
                  </div>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          {groups.map((group, gi) => (
            <SidebarGroup key={group.label ?? gi}>
              {group.label && (
                <SidebarGroupLabel className="px-2.5 text-[11.5px] font-medium text-muted-foreground/80">
                  {group.label}
                </SidebarGroupLabel>
              )}
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => {
                    const Icon = iconFor(item.href);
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
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>

        <SidebarFooter>
          <SidebarMenu>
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
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="View site" className={itemClass}>
                <a href="/" target="_blank" rel="noopener noreferrer">
                  <ExternalLink />
                  <span>View site</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          {user && <NavUser {...user} />}
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-w-0 md:peer-data-[variant=inset]:shadow-[0_1px_3px_rgba(16,24,40,0.06)] md:peer-data-[variant=inset]:ring-1 md:peer-data-[variant=inset]:ring-border/80">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 lg:px-6">
          <SidebarTrigger className="-ml-1 text-muted-foreground" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <AdminBreadcrumbs />
        </header>
        <div className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
