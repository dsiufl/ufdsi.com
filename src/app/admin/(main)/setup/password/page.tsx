import { createClient } from "@/lib/supabase/server";
import Form from "./components/Form";
import { cookies } from "next/headers";
import { unauthorized } from "next/navigation";
import { card } from "../../components/Section";

export default async function Page({ params }) {
    const supabase = await createClient(await cookies());
    const {data: { session}} = await supabase.auth.getSession();
    if (!session) {
        unauthorized();
    }
    
    return (
        <div className="flex min-h-[70vh] items-center justify-center">
            <div className={card + " w-full max-w-md p-8"}>
                <h1 className="m-0 text-2xl font-semibold tracking-tight md:text-2xl">Create your password</h1>
                <p className="m-0 mb-6 mt-1.5 text-sm text-muted-foreground">You&apos;ll use it with your UF email to sign in.</p>
                <Form />
            </div>
        </div>
    )
}