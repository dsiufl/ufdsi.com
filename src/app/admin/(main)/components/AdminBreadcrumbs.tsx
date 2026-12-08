"use client";

import { usePathname } from "next/navigation";
import { Breadcrumb, type BreadcrumbItem } from "@/components/ui/breadcrumb";

const LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  forms: "Forms",
  templates: "Templates",
  news: "News",
  projects: "Projects",
  workshops: "Workshops",
  symposium: "Symposium",
  users: "Users",
  settings: "Settings",
  setup: "Account setup",
  password: "Password",
};

// ids and slugs don't make good crumbs, so name them by what the page does
function leafLabel(parent: string, seg: string) {
  if (seg === "new") {
    if (parent === "article") return "New article";
    if (parent === "forms") return "New form";
    if (parent === "templates") return "New template";
    return "New";
  }
  if (parent === "symposium") return /^\d{4}$/.test(seg) ? seg : "Edit";
  if (parent === "article") return "Edit article";
  if (parent === "forms") return "Responses";
  if (parent === "templates") return "Edit template";
  return seg;
}

export function AdminBreadcrumbs() {
  const pathname = usePathname();
  const segs = pathname.replace(/^\/admin\/?/, "").split("/").filter(Boolean);
  const items: BreadcrumbItem[] = [];
  let href = "/admin";
  segs.forEach((seg, i) => {
    href += `/${seg}`;
    if (seg === "article") return;
    const label = LABELS[seg] ?? leafLabel(segs[i - 1] ?? "", seg);
    items.push({ label, href });
  });
  if (!items.length) return null;
  // last crumb is the current page
  items[items.length - 1] = { label: items[items.length - 1].label };
  return <Breadcrumb items={items} />;
}
