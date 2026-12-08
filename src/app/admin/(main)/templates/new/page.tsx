'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createUserClient } from '@/lib/supabase/client';
import { PageHeader } from '../../components/PageHeader';
import { Row, Section } from '../../components/Section';

export default function NewTemplatePage() {
    const router = useRouter();
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('general');

    async function handleCreate() {
        if (!name.trim()) {
            setError('Template name is required.');
            return;
        }
        setCreating(true);
        setError(null);

        const supabase = createUserClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
            setError('You must be logged in.');
            setCreating(false);
            return;
        }

        try {
            const res = await fetch('/api/templates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    access_token: session.access_token,
                    name: name.trim(),
                    description: description.trim() || null,
                    category,
                    icon: 'FileText',
                    fields: [],
                }),
            });

            if (res.ok) {
                const template = await res.json();
                router.push(`/admin/templates/${template.id}`);
            } else {
                setError(await res.text());
                setCreating(false);
            }
        } catch {
            setError('Failed to create template. Please try again.');
            setCreating(false);
        }
    }

    return (
        <div className="max-w-4xl">
            <PageHeader title="New template" />
            <Section title="Details">
                <Row label="Name">
                    <Input value={name} onChange={e => setName(e.target.value)} placeholder="Workshop registration" autoFocus />
                </Row>
                <Row label="Description" hint="Optional">
                    <Textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} />
                </Row>
                <Row label="Category">
                    <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="general">General</SelectItem>
                            <SelectItem value="events">Events</SelectItem>
                            <SelectItem value="surveys">Surveys</SelectItem>
                            <SelectItem value="applications">Applications</SelectItem>
                        </SelectContent>
                    </Select>
                </Row>
            </Section>
            <div className="mt-5 flex items-center justify-end gap-3">
                {error && <p className="m-0 text-sm text-destructive">{error}</p>}
                <Button variant="outline" onClick={() => router.push('/admin/templates')}>Cancel</Button>
                <Button onClick={handleCreate} disabled={creating}>
                    {creating ? 'Creating…' : 'Create template'}
                </Button>
            </div>
        </div>
    );
}
