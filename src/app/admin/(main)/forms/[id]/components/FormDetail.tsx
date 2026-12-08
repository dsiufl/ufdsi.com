'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Edit, Copy, ExternalLink, Layers, Lock, Unlock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { EventForm, FormSubmission } from '@/types/db';
import { createUserClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import SubmissionsTable from './SubmissionsTable';
import FormSettingsPanel from './FormSettingsPanel';
import { PageHeader } from '../../../components/PageHeader';
import { Pill } from '../../../components/DataTable';

const statusTone = { draft: 'brand', open: 'green', closed: 'gray' } as const;
const card = 'rounded-[24px] border bg-card shadow-[0_1px_3px_rgba(16,24,40,0.05)]';

export default function FormDetail({ form: initial }: { form: EventForm }) {
    const [form, setForm] = useState<EventForm>(initial);
    const [submissions, setSubmissions] = useState<FormSubmission[] | null>(null);
    const [token, setToken] = useState<string | undefined>();
    const [loadingSubmissions, setLoadingSubmissions] = useState(false);
    const [tab, setTab] = useState('overview');
    const [showSaveTemplate, setShowSaveTemplate] = useState(false);
    const [templateName, setTemplateName] = useState('');
    const [templateDesc, setTemplateDesc] = useState('');
    const [templateCategory, setTemplateCategory] = useState('general');
    const [savingTemplate, setSavingTemplate] = useState(false);
    const router = useRouter();

    useEffect(() => {
        const supabase = createUserClient();
        supabase.auth.getSession().then(res => {
            if (res.data.session) setToken(res.data.session.access_token);
        });
    }, []);

    useEffect(() => {
        if (submissions === null && token) {
            setLoadingSubmissions(true);
            fetch(`/api/forms/${form.id}/submissions`, {
                headers: { Authorization: `Bearer ${token}` },
            })
                .then(r => r.json())
                .then(res => setSubmissions(res.data ?? res))
                .finally(() => setLoadingSubmissions(false));
        }
    }, [token, form.id, submissions]);

    const stats = {
        confirmed: submissions?.filter(s => s.status === 'confirmed').length ?? 0,
        pending: submissions?.filter(s => s.status === 'pending').length ?? 0,
        waitlist: submissions?.filter(s => s.status === 'waitlist').length ?? 0,
        cancelled: submissions?.filter(s => s.status === 'cancelled').length ?? 0,
    };
    const capacityUsed = stats.confirmed + stats.pending;
    const capacityPercent = form.capacity ? (capacityUsed / form.capacity) * 100 : 0;

    const copyLink = () => {
        navigator.clipboard.writeText(`${window.location.origin}/forms/${form.slug}`);
    };

    const toggleStatus = async () => {
        if (!token) return;
        const res = await fetch(`/api/forms/${form.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ access_token: token, status: form.status === 'open' ? 'closed' : 'open' }),
        });
        if (res.ok) setForm(await res.json());
    };

    const tiles = [
        { label: 'Confirmed', value: stats.confirmed, dot: 'bg-emerald-500' },
        { label: 'Pending', value: stats.pending, dot: 'bg-amber-400' },
        { label: 'Waitlist', value: stats.waitlist, dot: 'bg-primary' },
        { label: 'Cancelled', value: stats.cancelled, dot: 'bg-red-500' },
    ];

    return (
        <div className="w-full">
            <Tabs value={tab} onValueChange={setTab}>
                <PageHeader
                    title={
                        <span className="flex flex-wrap items-center gap-3">
                            {form.title}
                            <Pill tone={statusTone[form.status]}>{form.status[0].toUpperCase() + form.status.slice(1)}</Pill>
                        </span>
                    }
                    description={
                        <>
                            /forms/{form.slug}
                            {form.event_date && ` · ${new Date(form.event_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`}
                        </>
                    }
                    actions={
                        <>
                            <Button variant="outline" onClick={copyLink}>
                                <Copy />
                                Copy link
                            </Button>
                            <Button variant="outline" asChild>
                                <a href={`/forms/${form.slug}`} target="_blank" rel="noopener noreferrer">
                                    <ExternalLink />
                                    View public
                                </a>
                            </Button>
                            <Button onClick={() => router.push(`/admin/builder/${form.id}`)}>
                                <Edit />
                                Edit form
                            </Button>
                        </>
                    }
                />

                <TabsList className="mb-6 h-auto w-full justify-start gap-6 rounded-none border-b bg-transparent p-0">
                    {[
                        ['overview', 'Overview'],
                        ['responses', 'Responses'],
                        ['settings', 'Settings'],
                    ].map(([v, label]) => (
                        <TabsTrigger
                            key={v}
                            value={v}
                            className="-mb-px rounded-none border-b-2 border-transparent bg-transparent px-0 pb-3 pt-0 text-[15px] font-medium text-muted-foreground shadow-none data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
                        >
                            {label}
                            {v === 'responses' && submissions !== null && (
                                <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
                                    {submissions.length}
                                </span>
                            )}
                        </TabsTrigger>
                    ))}
                </TabsList>

                <TabsContent value="overview" className="mt-0 space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {tiles.map(t => (
                            <div key={t.label} className={card + ' p-5'}>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <span className={`size-2.5 rounded-full ${t.dot}`} />
                                    {t.label}
                                </div>
                                <div className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">{t.value}</div>
                            </div>
                        ))}
                    </div>

                    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
                        <div className={card + ' p-6'}>
                            <div className="flex items-baseline justify-between">
                                <h2 className="m-0 text-base font-semibold">Capacity</h2>
                                {form.capacity ? (
                                    <span className="text-sm tabular-nums text-muted-foreground">
                                        {capacityUsed} of {form.capacity} filled
                                    </span>
                                ) : (
                                    <span className="text-sm text-muted-foreground">No limit</span>
                                )}
                            </div>
                            {form.capacity ? (
                                <>
                                    <Progress value={Math.min(100, capacityPercent)} className="mt-4 h-2.5" />
                                    <p className="m-0 mt-3 text-sm text-muted-foreground">
                                        {Math.max(0, form.capacity - capacityUsed)} spots left
                                        {stats.waitlist > 0 && ` · ${stats.waitlist} on the waitlist`}
                                    </p>
                                </>
                            ) : (
                                <p className="m-0 mt-3 text-sm text-muted-foreground">
                                    {capacityUsed} confirmed or pending so far.
                                </p>
                            )}
                        </div>

                        <div className={card + ' p-2'}>
                            {[
                                { icon: Copy, label: 'Copy registration link', onClick: copyLink },
                                {
                                    icon: Layers,
                                    label: 'Save as template',
                                    onClick: () => {
                                        setTemplateName(form.title);
                                        setTemplateDesc('');
                                        setShowSaveTemplate(true);
                                    },
                                },
                                {
                                    icon: form.status === 'open' ? Lock : Unlock,
                                    label: form.status === 'open' ? 'Close registration' : 'Open registration',
                                    onClick: toggleStatus,
                                    danger: form.status === 'open',
                                },
                            ].map(a => (
                                <button
                                    key={a.label}
                                    onClick={a.onClick}
                                    className={cn(
                                        'flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors hover:bg-muted',
                                        a.danger && 'text-destructive'
                                    )}
                                >
                                    <a.icon className="size-4 opacity-70" />
                                    {a.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </TabsContent>

                {/* Responses */}
                <TabsContent value="responses" className="mt-0">
                    <SubmissionsTable
                        formId={form.id}
                        formTitle={form.title}
                        formFields={form.fields}
                        submissions={submissions ?? []}
                        loading={loadingSubmissions}
                        token={token}
                        onUpdate={(updated) => {
                            setSubmissions(prev =>
                                (prev ?? []).map(s => (s.id === updated.id ? updated : s))
                            );
                        }}
                        onRefresh={() => setSubmissions(null)}
                    />
                </TabsContent>

                {/* Settings */}
                <TabsContent value="settings" className="mt-0">
                    <FormSettingsPanel
                        form={form}
                        token={token}
                        onSave={(updated) => setForm(updated)}
                    />
                </TabsContent>
            </Tabs>

            <Dialog open={showSaveTemplate} onOpenChange={setShowSaveTemplate}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Save as Template</DialogTitle>
                        <DialogDescription>
                            Save this form&apos;s fields as a reusable template.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div>
                            <Label>Template Name</Label>
                            <Input
                                value={templateName}
                                onChange={e => setTemplateName(e.target.value)}
                                className="mt-1.5"
                            />
                        </div>
                        <div>
                            <Label>Description</Label>
                            <Textarea
                                value={templateDesc}
                                onChange={e => setTemplateDesc(e.target.value)}
                                rows={2}
                                className="mt-1.5"
                            />
                        </div>
                        <div>
                            <Label>Category</Label>
                            <Select value={templateCategory} onValueChange={setTemplateCategory}>
                                <SelectTrigger className="mt-1.5">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="general">General</SelectItem>
                                    <SelectItem value="events">Events</SelectItem>
                                    <SelectItem value="surveys">Surveys</SelectItem>
                                    <SelectItem value="applications">Applications</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowSaveTemplate(false)}>Cancel</Button>
                        <Button
                            disabled={savingTemplate || !templateName.trim()}
                            onClick={async () => {
                                if (!token) return;
                                setSavingTemplate(true);
                                try {
                                    const res = await fetch('/api/templates', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({
                                            access_token: token,
                                            name: templateName.trim(),
                                            description: templateDesc.trim() || null,
                                            category: templateCategory,
                                            icon: 'FileText',
                                            fields: form.fields,
                                        }),
                                    });
                                    if (res.ok) {
                                        setShowSaveTemplate(false);
                                    }
                                } finally {
                                    setSavingTemplate(false);
                                }
                            }}
                        >
                            {savingTemplate ? 'Saving...' : 'Save Template'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
