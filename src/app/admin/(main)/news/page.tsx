import { createClient } from "@/lib/supabase/server";
import { Article } from "@/types/db";
import { cookies } from "next/headers";
import NewsTable from "./components/NewsTable";
import { PageHeader } from "../components/PageHeader";

export default async function page() {
    const cookieStore = await cookies();
    const supabase = await createClient(cookieStore);
    const { data: news }: { data: Article[] | null } = await supabase
        .from("news")
        .select("*")
        .order("created_at", { ascending: false });

    return (
        <>
            <PageHeader title="News" />
            <NewsTable news={news ?? []} />
        </>
    );
}
