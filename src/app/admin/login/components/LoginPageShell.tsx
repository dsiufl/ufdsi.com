import type { ReactNode } from "react";

export function LoginPageShell({ children }: { children: ReactNode }) {
  return (
    <div className="admin-root flex min-h-screen flex-col items-center justify-center bg-sidebar px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border bg-background p-8 shadow-[0_1px_3px_rgba(16,24,40,0.06)] sm:p-10">
        {children}
      </div>
      <a
        href="https://privacy.ufl.edu/internet-privacy/"
        className="mt-6 text-xs text-muted-foreground hover:underline"
        target="_blank"
        rel="noopener noreferrer"
      >
        Privacy
      </a>
    </div>
  );
}
