'use client';
import { Symposium } from "@/types/db";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
            <PageHeader
                title="Symposium"
                actions={
                    <Button onClick={() => setOpen(true)}>
                        <Plus />
                        New symposium
                    </Button>
                }
            />
            <div className="overflow-hidden rounded-xl border bg-card [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Year</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="w-12" />
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sorted.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={3} className="py-12 text-center text-muted-foreground">
                                    No symposiums yet
                                </TableCell>
                            </TableRow>
                        )}
                        {sorted.map((s) => (
                            <TableRow
                                key={s.id}
                                className="cursor-pointer"
                                onClick={() => router.push(`/admin/symposium/${s.id}`)}
                            >
                                <TableCell className="font-medium">{s.year}</TableCell>
                                <TableCell className="text-muted-foreground">
                                    {s.date
                                        ? new Date(s.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })
                                        : "Not set"}
                                </TableCell>
                                <TableCell>
                                    <ChevronRight className="size-4 text-muted-foreground" />
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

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
