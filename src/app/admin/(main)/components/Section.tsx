import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const card = "rounded-[24px] border bg-card shadow-[0_1px_3px_rgba(16,24,40,0.05)]";

export function Section({ title, action, children, className }: { title: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn(card, className)}>
      <div className="flex items-center justify-between gap-3 border-b px-6 py-4">
        <h2 className="m-0 text-base font-semibold">{title}</h2>
        {action}
      </div>
      <div className="divide-y">{children}</div>
    </section>
  );
}

export function Row({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-3 px-6 py-4 sm:grid-cols-[240px_1fr] sm:items-center">
      <div>
        <div className="text-sm font-medium">{label}</div>
        {hint && <div className="mt-0.5 text-[13px] text-muted-foreground">{hint}</div>}
      </div>
      <div className="flex justify-start sm:max-w-md">{children}</div>
    </div>
  );
}
