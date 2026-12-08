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
  "h-9 data-[active=true]:bg-background data-[active=true]:font-medium data-[active=true]:shadow-sm";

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
    <SidebarProvider defaultOpen>
      <Sidebar variant="inset" collapsible="icon">
        <SidebarHeader className="px-3 pb-2 pt-3">
          <Link href="/admin/dashboard" aria-label="Dashboard" className="flex h-9 items-center">
            <Image
              src="/images/logo/hd-transparent-dsi-logo.png"
              alt="DSI"
              width={96}
              height={32}
              className="h-7 w-auto object-contain object-left group-data-[collapsible=icon]:hidden"
            />
          </Link>
        </SidebarHeader>

        <SidebarContent>
          {groups.map((group, gi) => (
            <SidebarGroup key={group.label ?? gi}>
              {group.label && <SidebarGroupLabel>{group.label}</SidebarGroupLabel>}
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
              <SidebarMenuButton asChild tooltip="View site" className="h-9">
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

      <SidebarInset className="min-w-0">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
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
