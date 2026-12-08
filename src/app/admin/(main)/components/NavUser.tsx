"use client";

import { ChevronsUpDown, LogOut, Settings } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { createUserClient } from "@/lib/supabase/client";

export function NavUser({
  firstName,
  lastName,
  email,
  role,
}: {
  firstName: string;
  lastName: string;
  email?: string | null;
  role?: string | null;
}) {
  const router = useRouter();
    const [signingOut, setSigningOut] = useState(false);
  const initials = `${firstName?.[0] ?? ""}${lastName?.[0] ?? ""}`.toUpperCase() || "?";

  const signOut = async () => {
    setSigningOut(true);
    await createUserClient().auth.signOut();
    router.push("/admin/login");
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="h-14 rounded-xl border bg-background px-2.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:shadow-none"
            >
              <Avatar className="h-9 w-9 rounded-full border-0">
                <AvatarFallback className="rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">{initials}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate text-[15px] font-medium">
                  {firstName} {lastName}
                </span>
                {role && <span className="truncate text-xs text-muted-foreground">{role}</span>}
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-56 rounded-lg"
            side="bottom"
            align="start"
            sideOffset={4}
          >
            <DropdownMenuLabel className="font-normal">
              <div className="text-sm font-medium">
                {firstName} {lastName}
              </div>
              {email && <div className="truncate text-xs text-muted-foreground">{email}</div>}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/admin/settings")}>
              <Settings />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem disabled={signingOut} onClick={signOut}>
              <LogOut />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
