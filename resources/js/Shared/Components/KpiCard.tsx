import { Link } from '@inertiajs/react';
import type { ComponentType } from 'react';
import type { BadgeTone } from '@/Shared/Components/StatusBadge';

const ICON_BG: Record<BadgeTone, string> = {
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    amber: 'bg-amber-50 text-amber-600 border-amber-200',
    rose: 'bg-rose-50 text-rose-600 border-rose-200',
    sky: 'bg-sky-50 text-sky-600 border-sky-200',
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-200',
    violet: 'bg-violet-50 text-violet-600 border-violet-200',
    teal: 'bg-teal-50 text-teal-600 border-teal-200',
    orange: 'bg-orange-50 text-orange-600 border-orange-200',
    cyan: 'bg-cyan-50 text-cyan-600 border-cyan-200',
    slate: 'bg-slate-100 text-slate-600 border-slate-200',
};

const VALUE_COLOR: Record<BadgeTone, string> = {
    emerald: 'text-emerald-700',
    amber: 'text-amber-700',
    rose: 'text-rose-700',
    sky: 'text-primary',
    indigo: 'text-indigo-700',
    violet: 'text-violet-700',
    teal: 'text-teal-700',
    orange: 'text-orange-700',
    cyan: 'text-cyan-700',
    slate: 'text-on-surface',
};

interface KpiCardProps {
    label: string;
    value: number | string;
    hint?: string;
    icon: ComponentType<{ className?: string }>;
    tone?: BadgeTone;
    href?: string;
}

export function KpiCard({ label, value, hint, icon: Icon, tone = 'sky', href }: KpiCardProps) {
    const content = (
        <div className="flex items-start justify-between gap-3 h-full">
            <div className="flex flex-col justify-between gap-1 min-w-0">
                <span className="text-xs font-medium text-on-surface-variant leading-snug">{label}</span>
                <p className={`font-display text-2xl sm:text-3xl font-bold tabular-nums mt-0.5 ${VALUE_COLOR[tone]}`}>
                    {value}
                </p>
                {hint && <p className="text-[11px] text-on-surface-variant leading-snug mt-0.5">{hint}</p>}
            </div>
            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${ICON_BG[tone]}`}>
                <Icon className="w-5 h-5" />
            </div>
        </div>
    );

    if (href) {
        return (
            <Link
                href={href}
                className="h-full bg-surface-lowest border border-outline-variant rounded-xl p-4 sm:p-5 hover:border-primary/50 transition-colors block"
            >
                {content}
            </Link>
        );
    }

    return (
        <article className="h-full bg-surface-lowest border border-outline-variant rounded-xl p-4 sm:p-5">
            {content}
        </article>
    );
}
