import type { ReactNode } from "react";

export function LoginPageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-sidebar px-4 py-10">
      <div className="w-full max-w-md rounded-xl border bg-background p-8 shadow-sm sm:p-10">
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
