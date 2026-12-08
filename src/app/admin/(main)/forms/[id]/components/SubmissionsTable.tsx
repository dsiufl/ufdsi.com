'use client';

import { useState } from 'react';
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
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { MoreVertical, Download, Upload, CheckCircle, Eye, ListOrdered, XCircle, Paperclip } from 'lucide-react';
import { FormSubmission, FormField, SubmissionStatus } from '@/types/db';
import Loading from '@/components/Loading/Loading';
import ImportDialog from './ImportDialog';
import { DataTable, FilterMenu, Pill, RowActions } from '../../../components/DataTable';

function FileLink({ formId, path, name, token }: { formId: string; path: string; name: string; token: string | undefined }) {
    const [loading, setLoading] = useState(false);

    async function handleClick() {
        if (!token) return;
        setLoading(true);
        try {
            const res = await fetch(`/api/forms/${formId}/file?path=${encodeURIComponent(path)}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
                const { url } = await res.json();
                window.open(url, '_blank');
            }
        } catch {
            // ignore
        }
        setLoading(false);
    }

    return (
        <button
            onClick={handleClick}
            disabled={loading}
            className="mt-1 flex items-center gap-1.5 text-sm text-secondary-foreground hover:underline disabled:opacity-50"
        >
            <Paperclip className="h-3.5 w-3.5" />
            {loading ? 'Opening...' : name}
        </button>
    );
}

const statusLabel: Record<SubmissionStatus, string> = {
    confirmed: 'Confirmed',
    pending: 'Pending',
    waitlist: 'Waitlist',
    cancelled: 'Cancelled',
};
const statusTone: Record<SubmissionStatus, 'green' | 'amber' | 'brand' | 'red'> = {
    confirmed: 'green',
    pending: 'amber',
    waitlist: 'brand',
    cancelled: 'red',
};

export default function SubmissionsTable({
    formId,
    formTitle,
    formFields,
    submissions,
    loading,
    token,
    onUpdate,
    onRefresh,
}: {
    formId: string;
    formTitle: string;
    formFields: FormField[];
    submissions: FormSubmission[];
    loading: boolean;
    token: string | undefined;
    onUpdate: (updated: FormSubmission) => void;
    onRefresh: () => void;
}) {
        const [viewSub, setViewSub] = useState<FormSubmission | null>(null);
    const [updating, setUpdating] = useState<string | null>(null);
    const [filter, setFilter] = useState<SubmissionStatus | 'all'>('all');
    const [showImport, setShowImport] = useState(false);

    const visible = filter === 'all' ? submissions : submissions.filter(s => s.status === filter);

    async function updateStatus(subId: string, status: SubmissionStatus) {
        if (!token) return;
        setUpdating(subId);
        const res = await fetch(`/api/forms/${formId}/submissions/${subId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ access_token: token, status }),
        });
        if (res.ok) {
            const updated = await res.json();
            onUpdate(updated);
        }
        setUpdating(null);
    }

    function exportCSV() {
        if (!token) return;
        fetch(`/api/forms/${formId}/export`, {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then(r => {
                if (!r.ok) throw new Error('Export failed');
                return r.blob();
            })
            .then(blob => {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${formTitle.replace(/\s+/g, '_')}_submissions.csv`;
                a.click();
                URL.revokeObjectURL(url);
            })
            .catch(console.error);
    }

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        });
    };

    if (loading) return <Loading message="Loading responses..." />;

    const count = (f: SubmissionStatus) => submissions.filter(s => s.status === f).length;

    return (
        <div>
            <DataTable
                rows={visible}
                columns={[
                    {
                        key: 'name',
                        header: 'Name',
                        sortValue: s => `${s.first_name} ${s.last_name}`.toLowerCase(),
                        cell: s => (
                            <div className={updating === s.id ? 'opacity-50' : ''}>
                                <div className="font-medium text-foreground">
                                    {s.first_name} {s.last_name}
                                </div>
                                <div className="mt-0.5 text-[13px] text-muted-foreground">{s.email}</div>
                            </div>
                        ),
                    },
                    {
                        key: 'submitted',
                        header: 'Submitted',
                        sortValue: s => new Date(s.submitted_at).getTime(),
                        cell: s => {
                            const d = new Date(s.submitted_at);
                            return (
                                <div className="whitespace-nowrap">
                                    <div className="text-foreground">{d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                                    <div className="text-[13px] text-muted-foreground">{d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</div>
                                </div>
                            );
                        },
                    },
                    {
                        key: 'status',
                        header: 'Status',
                        sortValue: s => s.status,
                        cell: s => (
                            <span className="flex items-center gap-2">
                                <Pill tone={statusTone[s.status]}>{statusLabel[s.status]}</Pill>
                                {s.status === 'waitlist' && s.waitlist_position && (
                                    <span className="text-[13px] text-muted-foreground">#{s.waitlist_position}</span>
                                )}
                            </span>
                        ),
                    },
                    {
                        key: 'actions',
                        header: '',
                        className: 'w-12',
                        cell: sub => (
                            <RowActions>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Response actions">
                                            <MoreVertical />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onSelect={() => setTimeout(() => setViewSub(sub), 0)}>
                                            <Eye />
                                            View details
                                        </DropdownMenuItem>
                                        {sub.status !== 'confirmed' && (
                                            <DropdownMenuItem onClick={() => updateStatus(sub.id, 'confirmed')}>
                                                <CheckCircle />
                                                Confirm
                                            </DropdownMenuItem>
                                        )}
                                        {sub.status !== 'waitlist' && (
                                            <DropdownMenuItem onClick={() => updateStatus(sub.id, 'waitlist')}>
                                                <ListOrdered />
                                                Move to waitlist
                                            </DropdownMenuItem>
                                        )}
                                        {sub.status !== 'cancelled' && (
                                            <DropdownMenuItem className="text-destructive" onClick={() => updateStatus(sub.id, 'cancelled')}>
                                                <XCircle />
                                                Cancel
                                            </DropdownMenuItem>
                                        )}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </RowActions>
                        ),
                    },
                ]}
                numbered
                onRowClick={s => setViewSub(s)}
                searchText={s => `${s.first_name} ${s.last_name} ${s.email}`}
                searchPlaceholder="Search responses…"
                empty={filter === 'all' ? 'No responses yet' : `No ${statusLabel[filter as SubmissionStatus].toLowerCase()} responses`}
                filters={
                    <FilterMenu<SubmissionStatus | 'all'>
                        value={filter}
                        onChange={setFilter}
                        options={[
                            { value: 'all', label: 'All', count: submissions.length },
                            { value: 'confirmed', label: 'Confirmed', count: count('confirmed') },
                            { value: 'pending', label: 'Pending', count: count('pending') },
                            { value: 'waitlist', label: 'Waitlist', count: count('waitlist') },
                            { value: 'cancelled', label: 'Cancelled', count: count('cancelled') },
                        ]}
                    />
                }
                bulkActions={(rows, clear) => (
                    <Button
                        size="sm"
                        variant="outline"
                        className="h-8"
                        onClick={async () => {
                            for (const r of rows) if (r.status !== 'confirmed') await updateStatus(r.id, 'confirmed');
                            clear();
                        }}
                    >
                        <CheckCircle />
                        Confirm
                    </Button>
                )}
                action={
                    <>
                        <Button variant="outline" onClick={() => setShowImport(true)}>
                            <Upload />
                            Import CSV
                        </Button>
                        <Button variant="outline" onClick={exportCSV}>
                            <Download />
                            Export CSV
                        </Button>
                    </>
                }
            />

            {/* Detail Dialog */}
            <Dialog open={!!viewSub} onOpenChange={(open) => !open && setViewSub(null)}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>
                            {viewSub?.first_name} {viewSub?.last_name}
                        </DialogTitle>
                        <DialogDescription>
                            Submitted on {viewSub && formatDate(viewSub.submitted_at)}
                        </DialogDescription>
                    </DialogHeader>
                    {viewSub && (
                        <div className="space-y-4">
                            <div>
                                <Label className="text-muted-foreground">Email</Label>
                                <p className="mt-1">{viewSub.email}</p>
                            </div>
                            {viewSub.phone && (
                                <div>
                                    <Label className="text-muted-foreground">Phone</Label>
                                    <p className="mt-1">{viewSub.phone}</p>
                                </div>
                            )}
                            <div>
                                <Label className="text-muted-foreground">Status</Label>
                                <div className="mt-1">
                                    <Pill tone={statusTone[viewSub.status]}>{statusLabel[viewSub.status]}</Pill>
                                    {viewSub.waitlist_position && (
                                        <span className="ml-2 text-sm text-muted-foreground">#{viewSub.waitlist_position}</span>
                                    )}
                                </div>
                            </div>
                            {Object.keys(viewSub.data).length > 0 && (
                                <div className="border-t pt-4">
                                    <p className="font-medium mb-3">Form Responses</p>
                                    {Object.entries(viewSub.data).map(([k, v]) => (
                                        <div key={k} className="mb-3">
                                            <Label className="text-muted-foreground capitalize">{k.replace(/_/g, ' ')}</Label>
                                            {v && typeof v === 'object' && !Array.isArray(v) && 'path' in (v as Record<string, unknown>) ? (
                                                <FileLink
                                                    formId={formId}
                                                    path={(v as { path: string }).path}
                                                    name={(v as { name: string }).name}
                                                    token={token}
                                                />
                                            ) : (
                                                <p className="mt-1">{Array.isArray(v) ? v.join(', ') : String(v ?? '—')}</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <ImportDialog
                open={showImport}
                onOpenChange={setShowImport}
                formId={formId}
                formFields={formFields}
                token={token}
                onComplete={onRefresh}
            />
        </div>
    );
}
