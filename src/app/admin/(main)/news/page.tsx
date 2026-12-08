import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { Article } from "@/types/db";
import { cookies } from "next/headers";
import Link from "next/link";
import { Plus } from "lucide-react";
import NewsOptions from "./components/NewsOptions";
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
            <PageHeader
                title="News"
                actions={
                    <Button asChild>
                        <Link href="/admin/news/article/new">
                            <Plus />
                            New article
                        </Link>
                    </Button>
                }
            />
            <div className="overflow-hidden rounded-xl border bg-card [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Title</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Published</TableHead>
                            <TableHead className="w-12" />
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {(news ?? []).length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="py-12 text-center text-muted-foreground">
                                    No articles yet
                                </TableCell>
                            </TableRow>
                        ) : (
                            news!.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell>
                                        <Link
                                            href={`/admin/news/article/${item.id}`}
                                            className="font-medium hover:underline"
                                        >
                                            {item.title}
                                        </Link>
                                        {item.featured && (
                                            <Badge variant="secondary" className="ml-2 font-normal">
                                                Featured
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-muted-foreground">{item.category}</TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {new Date(item.created_at).toLocaleDateString("en-US", {
                                            month: "short",
                                            day: "numeric",
                                            year: "numeric",
                                        })}
                                    </TableCell>
                                    <TableCell>
                                        <NewsOptions article={item} />
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </>
    );
}
