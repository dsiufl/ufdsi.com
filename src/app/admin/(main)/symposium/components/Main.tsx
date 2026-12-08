'use client';
import { Symposium } from "@/types/db";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { PageHeader } from "../../components/PageHeader";
import { DataTable, Pill } from "../../components/DataTable";

export default function Main({ symposiums, token }: { symposiums: Symposium[]; token: string | null }) {
    const router = useRouter();
    const [creating, setCreating] = useState(false);
    const [open, setOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const form = useForm<{ year: number }>({ defaultValues: { year: new Date().getFullYear() + 1 } });
    const sorted = [...symposiums].sort((a, b) => b.year - a.year);

    const create = form.handleSubmit(async ({ year }) => {
        setCreating(true);
        setError(null);
        const res = await fetch('/api/symposium/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, year }),
        });
        const data = await res.json();
        if (res.ok) {
            router.push(`/admin/symposium/${data.symposium.id}`);
        } else {
            setError(data.error ?? "Couldn't create it.");
            setCreating(false);
        }
    });

    return (
        <>
            <PageHeader title="Symposium" />
            <DataTable
                rows={sorted}
                columns={[
                    { key: "year", header: "Year", sortValue: (s) => s.year, cell: (s) => <span className="font-medium text-foreground">Symposium {s.year}</span> },
                    {
                        key: "date",
                        header: "Date",
                        sortValue: (s) => (s.date ? new Date(s.date).getTime() : 0),
                        cell: (s) =>
                            s.date
                                ? new Date(s.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })
                                : <span className="text-muted-foreground">Not set</span>,
                    },
                    {
                        key: "status",
                        header: "Status",
                        cell: (s) => (s.date && new Date(s.date) > new Date() ? <Pill tone="violet">Upcoming</Pill> : <Pill>Past</Pill>),
                    },
                    { key: "go", header: "", className: "w-10", cell: () => <ChevronRight className="size-4 text-muted-foreground" /> },
                ]}
                rowHref={(s) => `/admin/symposium/${s.id}`}
                empty="No symposiums yet"
                action={
                    <Button onClick={() => setOpen(true)}>
                        <Plus />
                        New symposium
                    </Button>
                }
            />

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-sm">
                    <form onSubmit={create}>
                        <DialogHeader>
                            <DialogTitle>New symposium</DialogTitle>
                        </DialogHeader>
                        <div className="my-4 grid gap-2">
                            <Label htmlFor="year">Year</Label>
                            <Input id="year" type="number" {...form.register("year", { valueAsNumber: true })} />
                            {error && <div className="text-sm text-destructive">{error}</div>}
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                            <Button type="submit" disabled={creating}>{creating ? "Creating…" : "Create"}</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
