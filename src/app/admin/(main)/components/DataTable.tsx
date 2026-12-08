"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronsUpDown, Filter, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number | null | undefined;
  align?: "left" | "right";
  className?: string;
};

const PAGE_SIZES = [10, 25, 50];

export function DataTable<T extends { id: string | number }>({
  rows,
  columns,
  searchText,
  searchPlaceholder = "Search…",
  action,
  rowHref,
  onRowClick,
  empty = "Nothing here yet",
  filters,
  numbered,
  bulkActions,
  rowClassName,
  pageSizes = PAGE_SIZES,
}: {
  rows: T[];
  columns: Column<T>[];
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  action?: ReactNode;
  rowHref?: (row: T) => string;
  onRowClick?: (row: T) => void;
  empty?: ReactNode;
  filters?: ReactNode;
  numbered?: boolean;
  bulkActions?: (selected: T[], clear: () => void) => ReactNode;
  rowClassName?: (row: T) => string | undefined;
  pageSizes?: number[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [pageSize, setPageSize] = useState(pageSizes[0]);
  const [picked, setPicked] = useState<Set<T["id"]>>(new Set());
  const [page, setPage] = useState(0);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = q && searchText ? rows.filter((r) => searchText(r).toLowerCase().includes(q)) : rows;
    const col = sort && columns.find((c) => c.key === sort.key);
    if (col?.sortValue) {
      const get = col.sortValue;
      out = [...out].sort((a, b) => {
        const x = get(a) ?? "";
        const y = get(b) ?? "";
        return (x < y ? -1 : x > y ? 1 : 0) * sort!.dir;
      });
    }
    return out;
  }, [rows, query, sort, columns, searchText]);

  const pages = Math.max(1, Math.ceil(shown.length / pageSize));
  const current = Math.min(page, pages - 1);
  const slice = shown.slice(current * pageSize, current * pageSize + pageSize);
  const from = shown.length ? current * pageSize + 1 : 0;
  const to = current * pageSize + slice.length;

  const selectable = !!bulkActions;
  const selectedRows = rows.filter((r) => picked.has(r.id));
  const allShown = shown.length > 0 && shown.every((r) => picked.has(r.id));
  const clear = () => setPicked(new Set());
  const extra = (selectable ? 1 : 0) + (numbered ? 1 : 0);
  const open = rowHref ? (row: T) => router.push(rowHref(row)) : onRowClick;

  const toggleSort = (key: string) =>
    setSort((s) => (s?.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : null));

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-[0_1px_3px_rgba(16,24,40,0.05)]">
      {(searchText || action || filters) && (
        <div className="flex flex-wrap items-center gap-3 p-4">
          {filters}
          {searchText && (
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder={searchPlaceholder}
                className="h-9 rounded-lg pl-9 shadow-none"
              />
            </div>
          )}
          {selectedRows.length > 0 && bulkActions && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>{selectedRows.length} selected</span>
              {bulkActions(selectedRows, clear)}
            </div>
          )}
          {action && <div className="ml-auto flex items-center gap-2">{action}</div>}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y">
              {selectable && (
                <th className="w-10 pl-6">
                  <Checkbox
                    checked={allShown}
                    onCheckedChange={(v) => setPicked(v ? new Set(shown.map((r) => r.id)) : new Set())}
                    aria-label="Select all"
                  />
                </th>
              )}
              {numbered && (
                <th className={cn("h-10 w-10 px-4 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground", !selectable && "pl-6")}>#</th>
              )}
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={cn(
                    "h-10 whitespace-nowrap px-4 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground last:pr-6",
                    !extra && "first:pl-6",
                    c.align === "right" ? "text-right" : "text-left",
                    c.className,
                  )}
                >
                  {c.sortValue ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(c.key)}
                      className={cn(
                        "inline-flex items-center gap-1 uppercase hover:text-foreground",
                        sort?.key === c.key && "text-foreground",
                      )}
                    >
                      {c.header}
                      {sort?.key !== c.key ? (
                        <ChevronsUpDown className="size-3 opacity-60" />
                      ) : sort.dir === 1 ? (
                        <ChevronUp className="size-3" />
                      ) : (
                        <ChevronDown className="size-3" />
                      )}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <tr>
                <td colSpan={columns.length + extra} className="px-6 py-14 text-center text-muted-foreground">
                  {query ? "No matches" : empty}
                </td>
              </tr>
            ) : (
              slice.map((row, i) => (
                <tr
                  key={row.id}
                  onClick={open ? () => open(row) : undefined}
                  className={cn(
                    "transition-colors even:bg-muted/60 hover:bg-accent",
                    open && "cursor-pointer",
                    picked.has(row.id) && "bg-accent even:bg-accent",
                    rowClassName?.(row),
                  )}
                >
                  {selectable && (
                    <td className="w-10 pl-6" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={picked.has(row.id)}
                        onCheckedChange={(v) =>
                          setPicked((p) => {
                            const next = new Set(p);
                            if (v) next.add(row.id);
                            else next.delete(row.id);
                            return next;
                          })
                        }
                        aria-label="Select row"
                      />
                    </td>
                  )}
                  {numbered && (
                    <td className={cn("px-4 tabular-nums text-muted-foreground", !selectable && "pl-6")}>
                      {current * pageSize + i + 1}
                    </td>
                  )}
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={cn(
                        "px-4 py-3.5 align-middle last:pr-6",
                        !extra && "first:pl-6",
                        c.align === "right" && "text-right",
                        c.className,
                      )}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-3 text-sm text-muted-foreground">
        <span className="tabular-nums">
          {from}–{to} of {shown.length}
        </span>
        <div className="flex items-center gap-4">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-1 hover:text-foreground">
              Rows per page: <span className="text-foreground">{pageSize}</span>
              <ChevronDown className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {pageSizes.map((n) => (
                <DropdownMenuItem
                  key={n}
                  onClick={() => {
                    setPageSize(n);
                    setPage(0);
                  }}
                >
                  {n}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="size-7 rounded-md"
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft />
            </Button>
            <span className="tabular-nums text-foreground">
              {current + 1}/{pages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-7 rounded-md"
              disabled={current >= pages - 1}
              onClick={() => setPage(current + 1)}
              aria-label="Next page"
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// tinted pill like the status column in the reference
const PILL = {
  brand: "bg-[#0021a5]/[0.07] text-[#0021a5]",
  orange: "bg-[#ff5722]/10 text-[#c2410c]",
  green: "bg-emerald-50 text-emerald-700",
  red: "bg-rose-50 text-rose-700",
  gray: "bg-muted text-muted-foreground",
  blue: "bg-sky-50 text-sky-700",
  amber: "bg-amber-50 text-amber-700",
} as const;

export function Pill({ tone = "gray", children }: { tone?: keyof typeof PILL; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", PILL[tone])}>
      {children}
    </span>
  );
}

// stops a click inside a row (menus, links) from opening the row
export function RowActions({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
      {children}
    </div>
  );
}

// funnel button with a menu, sits left of the search box like the reference
export function FilterMenu<V extends string>({
  value,
  options,
  onChange,
}: {
  value: V;
  options: { value: V; label: string; count?: number }[];
  onChange: (v: V) => void;
}) {
  const active = options.find((o) => o.value === value);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="h-9 gap-2 rounded-lg shadow-none">
          <Filter />
          {active && options[0]?.value !== value ? active.label : <span className="sr-only">Filter</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48">
        {options.map((o) => (
          <DropdownMenuItem key={o.value} onClick={() => onChange(o.value)} className={cn(o.value === value && "font-medium")}>
            <span className="flex-1">{o.label}</span>
            {o.count != null && <span className="text-xs tabular-nums text-muted-foreground">{o.count}</span>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
