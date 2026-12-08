'use client';

import { useRouter } from 'next/navigation';
import { FileText, Bus, CalendarCheck, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formTemplates } from '@/lib/form-templates';
import { createUserClient } from '@/lib/supabase/client';
import { useState, useEffect } from 'react';
import { LucideIcon } from 'lucide-react';
import { FormTemplateDB } from '@/types/db';
import { PageHeader } from '../../components/PageHeader';
import { card } from '../../components/Section';

const iconMap: Record<string, LucideIcon> = {
    FileText,
    Bus,
    Presentation: CalendarCheck,
    CalendarCheck,
};

export default function TemplatePicker() {
    const router = useRouter();
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [templates, setTemplates] = useState<FormTemplateDB[] | null>(null);
    const [loadingTemplates, setLoadingTemplates] = useState(true);

    useEffect(() => {
        const supabase = createUserClient();
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (!session) {
                // Fall back to static templates
                setTemplates(null);
                setLoadingTemplates(false);
                return;
            }
            fetch('/api/templates', {
                headers: { Authorization: `Bearer ${session.access_token}` },
            })
                .then(r => r.ok ? r.json() : Promise.reject())
                .then(data => setTemplates(data))
                .catch(() => setTemplates(null))
                .finally(() => setLoadingTemplates(false));
        });
    }, []);

    // Fall back to static templates if DB fetch fails or returns empty
    const displayTemplates = (templates && templates.length > 0) ? templates : formTemplates.map(t => ({
        ...t,
        category: 'general',
        is_default: true,
        created_by: null,
        created_at: '',
        updated_at: '',
        description: t.description ?? null,
    }));

    async function handleSelect(template: FormTemplateDB) {
        setCreating(true);
        setError(null);
        const supabase = createUserClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
            setError('You must be logged in to create a form.');
            setCreating(false);
            return;
        }

        try {
            const res = await fetch('/api/forms/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    access_token: session.access_token,
                    title: template.name === 'Blank Form' ? 'Untitled Form' : template.name,
                    fields: template.fields ?? [],
                    slug: `form-${Date.now().toString(36)}`,
                }),
            });

            if (res.ok) {
                const form = await res.json();
                router.push(`/admin/builder/${form.id}`);
            } else {
                setError(await res.text());
                setCreating(false);
            }
        } catch {
            setError('Failed to create form. Please try again.');
            setCreating(false);
        }
    }

    // Group templates by category
    const grouped = displayTemplates.reduce<Record<string, FormTemplateDB[]>>((acc, t) => {
        const cat = t.category || 'general';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(t);
        return acc;
    }, {});

    return (
        <div>
            <PageHeader title="New form" />
            {error && <p className="m-0 mb-4 text-sm text-destructive">{error}</p>}

            {loadingTemplates ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className={card + ' h-48 animate-pulse p-6'}>
                            <div className="size-11 rounded-xl bg-muted" />
                            <div className="mt-5 h-5 w-32 rounded bg-muted" />
                            <div className="mt-2 h-4 w-44 rounded bg-muted" />
                        </div>
                    ))}
                </div>
            ) : (
                Object.entries(grouped).map(([category, categoryTemplates]) => (
                    <div key={category} className="mb-8">
                        {Object.keys(grouped).length > 1 && (
                            <h2 className="m-0 mb-3 text-sm font-medium capitalize text-muted-foreground">{category}</h2>
                        )}
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {categoryTemplates.map((template) => {
                                const Icon = iconMap[template.icon] ?? FileText;
                                const blank = template.fields.length === 0;
                                return (
                                    <button
                                        key={template.id}
                                        type="button"
                                        disabled={creating}
                                        onClick={() => handleSelect(template)}
                                        className={cn(
                                            card,
                                            'group flex flex-col p-6 text-left transition-colors hover:border-primary/40 disabled:pointer-events-none disabled:opacity-60',
                                            blank && 'border-dashed shadow-none'
                                        )}
                                    >
                                        <div className={cn(
                                            'flex size-11 items-center justify-center rounded-xl',
                                            blank ? 'bg-muted text-foreground' : 'bg-secondary text-secondary-foreground'
                                        )}>
                                            {blank ? <Plus className="size-5" /> : <Icon className="size-5" />}
                                        </div>
                                        <div className="mt-5 text-base font-semibold text-foreground">{template.name}</div>
                                        {template.description && (
                                            <p className="m-0 mt-1.5 text-sm leading-relaxed text-muted-foreground">{template.description}</p>
                                        )}
                                        <div className="mt-auto pt-5 text-[13px] text-muted-foreground">
                                            {blank ? 'Empty' : `${template.fields.length} fields`}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))
            )}
        </div>
    );
}
