import type { Symposium } from "@/types/db";
import { createClient } from "@/lib/supabase/server";
import Main from "./components/Main";
import { cookies } from "next/headers";

export default async function Page() {
    const cookieStore = await cookies();
    const supabase = await createClient(cookieStore);
    const { data: symposiums } = await supabase.from("symposiums").select("*");
    const token = await supabase.auth.getSession().then((res) => res.data.session?.access_token || null);

    return <Main symposiums={(symposiums ?? []) as Symposium[]} token={token} />;
}
