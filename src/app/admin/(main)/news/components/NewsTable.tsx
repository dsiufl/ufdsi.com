'use client';

import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Article } from "@/types/db";
import { DataTable, Pill, RowActions, type Column } from "../../components/DataTable";
import NewsOptions from "./NewsOptions";

const columns: Column<Article>[] = [
    {
        key: "title",
        header: "Title",
        sortValue: (a) => a.title.toLowerCase(),
        cell: (a) => (
            <div className="min-w-0 max-w-xl">
                <div className="font-medium text-foreground">{a.title}</div>
                {a.summary && <div className="mt-0.5 line-clamp-1 text-[13px] text-muted-foreground">{a.summary}</div>}
            </div>
        ),
    },
    { key: "category", header: "Category", sortValue: (a) => a.category, cell: (a) => <Pill tone="violet">{a.category}</Pill> },
    {
        key: "featured",
        header: "Homepage",
        sortValue: (a) => (a.featured ? 0 : 1),
        cell: (a) => (a.featured ? <Pill tone="green">Featured</Pill> : <span className="text-muted-foreground">—</span>),
    },
    {
        key: "date",
        header: "Published",
        sortValue: (a) => new Date(a.created_at).getTime(),
        cell: (a) => (
            <span className="whitespace-nowrap text-muted-foreground">
                {new Date(a.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </span>
        ),
    },
    {
        key: "actions",
        header: "",
        className: "w-12",
        cell: (a) => (
            <RowActions>
                <NewsOptions article={a} />
            </RowActions>
        ),
    },
];

export default function NewsTable({ news }: { news: Article[] }) {
    return (
        <DataTable
            rows={news}
            columns={columns}
            searchText={(a) => `${a.title} ${a.summary ?? ""} ${a.category}`}
            searchPlaceholder="Search articles…"
            rowHref={(a) => `/admin/news/article/${a.id}`}
            empty="No articles yet"
            action={
                <Button asChild>
                    <Link href="/admin/news/article/new">
                        <Plus />
                        New article
                    </Link>
                </Button>
            }
        />
    );
}
