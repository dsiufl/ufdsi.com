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
import { FormTemplateDB } from '@/types/db';
import { createUserClient } from '@/lib/supabase/client';
import { PageHeader } from '../../components/PageHeader';
import { DataTable, Pill, RowActions, type Column } from '../../components/DataTable';

function formatDate(dateString?: string | null) {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

export default function TemplatesManager({ templates: initial }: { templates: FormTemplateDB[] }) {
    const [templates, setTemplates] = useState<FormTemplateDB[]>(initial);
    const [deleteTarget, setDeleteTarget] = useState<FormTemplateDB | null>(null);
    const [deleting, setDeleting] = useState(false);
    const router = useRouter();

    async function handleDelete() {
        if (!deleteTarget) return;
        setDeleting(true);
        const supabase = createUserClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        const res = await fetch(`/api/templates/${deleteTarget.id}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ access_token: session.access_token }),
        });

        if (res.ok) {
            setTemplates(prev => prev.filter(t => t.id !== deleteTarget.id));
        }
        setDeleting(false);
        setDeleteTarget(null);
    }

    async function handleDuplicate(template: FormTemplateDB) {
        const supabase = createUserClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        const res = await fetch('/api/templates', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                access_token: session.access_token,
                name: `${template.name} (Copy)`,
                description: template.description,
                icon: template.icon,
                category: template.category,
                fields: template.fields,
            }),
        });

        if (res.ok) {
            const newTemplate = await res.json();
            setTemplates(prev => [...prev, newTemplate]);
        }
    }

    const columns: Column<FormTemplateDB>[] = [
        {
            key: 'name',
            header: 'Name',
            sortValue: t => t.name.toLowerCase(),
            cell: t => (
                <div className="min-w-0">
                    <div className="flex items-center gap-2 font-medium text-foreground">
                        {t.name}
                        {t.is_default && <Pill tone="blue">Default</Pill>}
                    </div>
                    {t.description && (
                        <div className="mt-0.5 line-clamp-1 text-[13px] text-muted-foreground">{t.description}</div>
                    )}
                </div>
            ),
        },
        { key: 'category', header: 'Category', sortValue: t => t.category, cell: t => <span className="capitalize">{t.category}</span> },
        { key: 'fields', header: 'Fields', align: 'right', sortValue: t => t.fields.length, cell: t => <span className="tabular-nums">{t.fields.length}</span> },
        { key: 'created', header: 'Created', sortValue: t => t.created_at ?? '', cell: t => <span className="text-muted-foreground">{formatDate(t.created_at)}</span> },
        {
            key: 'actions',
            header: '',
            className: 'w-12',
            cell: template => (
                <RowActions>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Template actions">
                                <MoreVertical />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => router.push(`/admin/templates/${template.id}`)}>
                                <Edit />
                                Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDuplicate(template)}>
                                <Copy />
                                Duplicate
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                className="text-destructive"
                                disabled={template.is_default}
                                onSelect={() => setTimeout(() => setDeleteTarget(template), 0)}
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
            <PageHeader title="Templates" />
            <DataTable
                rows={templates}
                columns={columns}
                searchText={t => `${t.name} ${t.description ?? ''} ${t.category}`}
                searchPlaceholder="Search templates…"
                rowHref={t => `/admin/templates/${t.id}`}
                empty="No templates yet"
                action={
                    <Button onClick={() => router.push('/admin/templates/new')}>
                        <Plus />
                        New template
                    </Button>
                }
            />

            <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Template</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete &ldquo;{deleteTarget?.name}&rdquo;? This action cannot be undone.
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
