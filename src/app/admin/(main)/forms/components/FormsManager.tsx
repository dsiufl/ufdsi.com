'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, MoreVertical, Copy, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { EventForm, FormStatus } from '@/types/db';
import { createUserClient } from '@/lib/supabase/client';
import { PageHeader } from '../../components/PageHeader';
import { DataTable, Pill, RowActions, type Column } from '../../components/DataTable';

const statusLabel: Record<FormStatus, string> = { draft: 'Draft', open: 'Open', closed: 'Closed' };
const statusTone: Record<FormStatus, 'green' | 'violet' | 'gray'> = { draft: 'violet', open: 'green', closed: 'gray' };

function capacityOf(f: EventForm) {
    return f.capacity ? <span className="text-muted-foreground"> / {f.capacity}</span> : null;
}

function Deadline({ date, open }: { date?: string | null; open: boolean }) {
    if (!date) return <span className="text-muted-foreground">—</span>;
    const d = new Date(date);
    const days = Math.ceil((d.getTime() - Date.now()) / 864e5);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    let hint: string | null = null;
    if (open && days >= 0) hint = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${days} days left`;
    return (
        <div>
            <div className="text-foreground">{label}</div>
            {hint && <div className={`text-[13px] ${days <= 1 ? 'text-rose-600' : 'text-muted-foreground'}`}>{hint}</div>}
        </div>
    );
}

type Counts = Record<string, { total: number; confirmed: number; waitlist: number }>;

export default function FormsManager({ forms: initial, counts }: { forms: EventForm[]; counts: Counts }) {
    const [forms, setForms] = useState<EventForm[]>(initial);
    const [deleteTarget, setDeleteTarget] = useState<EventForm | null>(null);
    const [deleting, setDeleting] = useState(false);
    const router = useRouter();

    async function handleDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        const supabase = createUserClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) { setDeleting(false); return; }

        const res = await fetch(`/api/forms/${deleteTarget.id}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ access_token: session.access_token }),
        });

        if (res.ok) {
            setForms(prev => prev.filter(f => f.id !== deleteTarget.id));
        }
        setDeleting(false);
        setDeleteTarget(null);
    }

    const columns: Column<EventForm>[] = [
        {
            key: 'title',
            header: 'Name',
            sortValue: f => f.title.toLowerCase(),
            cell: f => (
                <div className="min-w-0">
                    <div className="font-medium text-foreground">{f.title}</div>
                    <div className="mt-0.5 text-[13px] text-muted-foreground">/forms/{f.slug}</div>
                </div>
            ),
        },
        {
            key: 'status',
            header: 'Status',
            sortValue: f => f.status,
            cell: f => <Pill tone={statusTone[f.status]}>{statusLabel[f.status]}</Pill>,
        },
        {
            key: 'deadline',
            header: 'Deadline',
            sortValue: f => f.deadline ?? '9999',
            cell: f => <Deadline date={f.deadline} open={f.status === 'open'} />,
        },
        {
            key: 'responses',
            header: 'Responses',
            align: 'right',
            sortValue: f => counts[f.id]?.total ?? 0,
            cell: f => {
                const c = counts[f.id] ?? { total: 0, confirmed: 0, waitlist: 0 };
                return (
                    <div className="tabular-nums">
                        <div className="text-foreground">{c.total}{capacityOf(f)}</div>
                        <div className="text-[13px] text-muted-foreground">{c.confirmed} confirmed</div>
                    </div>
                );
            },
        },
        {
            key: 'actions',
            header: '',
            className: 'w-12',
            cell: form => (
                <RowActions>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Form actions">
                                <MoreVertical />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => router.push(`/admin/builder/${form.id}`)}>
                                <Edit />
                                Edit form
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => navigator.clipboard.writeText(`${window.location.origin}/forms/${form.slug}`)}>
                                <Copy />
                                Copy link
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                className="text-destructive"
                                onSelect={() => setTimeout(() => setDeleteTarget(form), 0)}
                            >
                                <Trash2 />
                                Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </RowActions>
            ),
        },
    ];

    return (
        <div>
            <PageHeader title="Forms" />
            <DataTable
                rows={forms}
                columns={columns}
                searchText={f => `${f.title} ${f.slug} ${f.description ?? ''}`}
                searchPlaceholder="Search forms…"
                rowHref={f => `/admin/forms/${f.id}`}
                empty="No forms yet"
                action={
                    <Button onClick={() => router.push('/admin/forms/new')}>
                        <Plus />
                        New form
                    </Button>
                }
            />

            <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Form</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete &ldquo;{deleteTarget?.title}&rdquo;? This will also delete all submissions. This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
                        <Button
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={deleting}
                        >
                            {deleting ? 'Deleting...' : 'Delete'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
