'use client';

import { useState, useEffect, useMemo, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { EventForm } from '@/types/db';

export default function FormSettingsPanel({
    form,
    token,
    onSave,
}: {
    form: EventForm;
    token: string | undefined;
    onSave: (updated: EventForm) => void;
}) {
    const router = useRouter();
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [title, setTitle] = useState(form.title);
    const [description, setDescription] = useState(form.description ?? '');
    const [slug, setSlug] = useState(form.slug);
    const [eventDate, setEventDate] = useState(form.event_date ?? '');
    const [deadline, setDeadline] = useState(form.deadline ? new Date(form.deadline).toISOString().slice(0, 16) : '');
    const [capacity, setCapacity] = useState(form.capacity?.toString() ?? '');
    const [allowedDomains, setAllowedDomains] = useState(form.allowed_domains?.join(', ') ?? '');
    const [isOpen, setIsOpen] = useState(form.status === 'open');

    const isDirty = useMemo(() => {
        return title !== form.title
            || description !== (form.description ?? '')
            || slug !== form.slug
            || eventDate !== (form.event_date ?? '')
            || capacity !== (form.capacity?.toString() ?? '')
            || allowedDomains !== (form.allowed_domains?.join(', ') ?? '')
            || isOpen !== (form.status === 'open');
    }, [title, description, slug, eventDate, capacity, allowedDomains, isOpen, form]);

    useEffect(() => {
        if (!isDirty) return;
        const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); };
        window.addEventListener('beforeunload', handler);
        return () => window.removeEventListener('beforeunload', handler);
    }, [isDirty]);

    async function handleSave() {
        if (!token) return;
        setSaving(true);
        setError(null);
        setSaved(false);

        const res = await fetch(`/api/forms/${form.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                access_token: token,
                title,
                description: description || null,
                slug,
                status: isOpen ? 'open' : (form.status === 'draft' && !isOpen ? 'draft' : 'closed'),
                event_date: eventDate || null,
                deadline: deadline ? new Date(deadline).toISOString() : null,
                capacity: capacity ? parseInt(capacity) : null,
                allowed_domains: allowedDomains
                    ? allowedDomains.split(',').map(d => d.trim().toLowerCase()).filter(Boolean)
                    : null,
            }),
        });

        setSaving(false);
        if (!res.ok) {
            setError(await res.text());
            return;
        }
        const updated = await res.json();
        onSave(updated);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    }

    async function handleDelete() {
        if (!token || !confirm('Are you sure you want to delete this form? This cannot be undone.')) return;
        const res = await fetch(`/api/forms/${form.id}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ access_token: token }),
        });
        if (res.ok) {
            router.push('/admin/forms');
        }
    }

    return (
        <div className="max-w-4xl space-y-5">
            <Section title="Registration">
                <Row label="Accepting responses" hint={`Form is ${isOpen ? 'open' : form.status === 'draft' ? 'a draft' : 'closed'}`}>
                    <Switch checked={isOpen} onCheckedChange={setIsOpen} />
                </Row>
                <Row label="Deadline">
                    <Input type="datetime-local" value={deadline} onChange={e => setDeadline(e.target.value)} />
                </Row>
                <Row label="Capacity" hint="Blank means no limit">
                    <Input type="number" value={capacity} onChange={e => setCapacity(e.target.value)} placeholder="Unlimited" />
                </Row>
                <Row label="Allowed email domains" hint="Comma separated, blank allows all">
                    <Input value={allowedDomains} onChange={e => setAllowedDomains(e.target.value)} placeholder="ufl.edu" />
                </Row>
            </Section>

            <Section title="Details">
                <Row label="Title">
                    <Input value={title} onChange={e => setTitle(e.target.value)} />
                </Row>
                <Row label="Description">
                    <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} />
                </Row>
                <Row label="URL" hint={`/forms/${slug}`}>
                    <Input value={slug} onChange={e => setSlug(e.target.value)} />
                </Row>
                <Row label="Event date">
                    <Input type="date" value={eventDate} onChange={e => setEventDate(e.target.value)} />
                </Row>
            </Section>

            <div className="flex items-center justify-end gap-3">
                {error && <p className="m-0 text-sm text-destructive">{error}</p>}
                {saved && <p className="m-0 text-sm text-emerald-600">Saved</p>}
                <Button onClick={handleSave} disabled={saving || !isDirty}>
                    {saving ? 'Saving…' : 'Save changes'}
                </Button>
            </div>

            <Section title="Delete form">
                <Row label="Delete this form" hint="Removes the form and every response">
                    <Button variant="outline" className="border-destructive/30 text-destructive hover:bg-destructive/5 hover:text-destructive" onClick={handleDelete}>
                        <Trash2 />
                        Delete form
                    </Button>
                </Row>
            </Section>
        </div>
    );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="rounded-[24px] border bg-card shadow-[0_1px_3px_rgba(16,24,40,0.05)]">
            <h2 className="m-0 border-b px-6 py-4 text-base font-semibold">{title}</h2>
            <div className="divide-y">{children}</div>
        </section>
    );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
    return (
        <div className="grid gap-3 px-6 py-4 sm:grid-cols-[240px_1fr] sm:items-center">
            <div>
                <div className="text-sm font-medium">{label}</div>
                {hint && <div className="mt-0.5 text-[13px] text-muted-foreground">{hint}</div>}
            </div>
            <div className="flex justify-start sm:max-w-md">{children}</div>
        </div>
    );
}
