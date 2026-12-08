import Setup from "./components/Setup";
import { createClient } from "@/lib/supabase/server";
import { createClient as cc } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect, unauthorized } from "next/navigation";
import { Profile } from "@/types/db";
import { card } from "../components/Section";

export default async function Page() {
    const cookieStore = await cookies();
    const supabase = await createClient(cookieStore);
    const { data: {user} } = await supabase.auth.getUser();
    if (!user) {
        unauthorized();
    }
    const adminbase = cc(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_ADMIN_KEY!,
        {auth: {
            autoRefreshToken: false,
            persistSession: false,
            detectSessionInUrl: false,
        }}
    )

    const session = await supabase.auth.getSession();
    const token = session.data.session.access_token;
    const {data: profile}: {data: Profile} = await supabase.schema("admin").from('people').select().eq('id', user.id).single()
    profile.email = user.email;

    if (profile.account_setup) {
        redirect('/admin/dashboard');
    }
    return (
        <div className="flex min-h-[70vh] items-center justify-center">
            <div className={card + " w-full max-w-md p-8"}>
                <h1 className="m-0 text-2xl font-semibold tracking-tight md:text-2xl">Set up your account</h1>
                <p className="m-0 mb-6 mt-1.5 text-sm text-muted-foreground">Add your name and headshot for the team page.</p>
                <Setup data={profile} token={token} />
            </div>
        </div>
    )
}
