import { Check, ChevronDown, Search, X, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import { lookupPowerSpec, TANGGA_DAYA_GROUPS } from '@/Modules/Survey/lib/powerLimiterStandard';

interface PowerTierSelectProps {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    title: string;
    allowClear?: boolean;
}

export function PowerTierSelect({
    value,
    onChange,
    placeholder,
    title,
    allowClear = false,
}: PowerTierSelectProps) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [group, setGroup] = useState('ALL');

    const selected = useMemo(() => lookupPowerSpec(value), [value]);

    const filteredGroups = useMemo(() => {
        const q = search.trim().toLowerCase();
        return TANGGA_DAYA_GROUPS.filter((g) => group === 'ALL' || g.label === group)
            .map((g) => ({
                ...g,
                items: g.items.filter(
                    (it) =>
                        !q ||
                        it.dayaLabel.toLowerCase().includes(q) ||
                        String(it.dayaVA).includes(q.replace(/\./g, '')) ||
                        it.breakerLabel.toLowerCase().includes(q)
                ),
            }))
            .filter((g) => g.items.length > 0);
    }, [search, group]);

    return (
        <>
            <div className="relative flex items-center">
                <button
                    type="button"
                    onClick={() => {
                        setSearch('');
                        setOpen(true);
                    }}
                    className="w-full min-h-9.5 px-3 py-2 pr-8 rounded-lg border border-outline-variant bg-surface-lowest text-left text-xs hover:border-primary focus:border-primary focus:outline-none flex items-center justify-between gap-2"
                >
                    {value ? (
                        <span className="font-mono font-semibold text-on-surface truncate">
                            {selected ? `${selected.dayaLabel} (${selected.breakerLabel})` : value}
                        </span>
                    ) : (
                        <span className="text-on-surface-variant truncate">{placeholder}</span>
                    )}
                </button>
                {allowClear && value ? (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onChange('');
                        }}
                        className="absolute right-2 p-1 text-outline hover:text-primary"
                        aria-label="Kosongkan daya"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                ) : (
                    <ChevronDown className="w-4 h-4 text-outline absolute right-2.5 pointer-events-none" />
                )}
            </div>

            {open && (
                <div
                    className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-4"
                    onClick={() => setOpen(false)}
                >
                    <div
                        className="w-full max-w-lg max-h-[82vh] bg-surface-lowest border border-outline-variant rounded-2xl overflow-hidden flex flex-col shadow-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <header className="px-5 py-3.5 bg-primary text-on-primary flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Zap className="w-4 h-4" />
                                <span className="font-headline text-sm font-semibold">{title}</span>
                            </div>
                            <button type="button" onClick={() => setOpen(false)} className="p-1 hover:opacity-80">
                                <X className="w-4 h-4" />
                            </button>
                        </header>

                        <div className="p-3.5 border-b border-outline-variant bg-surface flex flex-col gap-2.5">
                            <div className="relative">
                                <Search className="w-4 h-4 text-outline absolute left-3 top-2.5" />
                                <input
                                    type="text"
                                    autoFocus
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari daya (mis. 1300, 197000, 240 kVA)..."
                                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs focus:border-primary focus:outline-none"
                                />
                            </div>
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                                {['ALL', ...TANGGA_DAYA_GROUPS.map((g) => g.label)].map((lbl) => (
                                    <button
                                        key={lbl}
                                        type="button"
                                        onClick={() => setGroup(lbl)}
                                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 transition-colors ${
                                            group === lbl
                                                ? 'bg-primary text-on-primary'
                                                : 'bg-surface-lowest border border-outline-variant text-on-surface-variant'
                                        }`}
                                    >
                                        {lbl === 'ALL' ? 'Semua' : lbl}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="overflow-y-auto p-3 flex flex-col gap-4">
                            {filteredGroups.map((g) => (
                                <div key={g.label} className="flex flex-col gap-1.5">
                                    <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-primary">
                                        {g.label}
                                    </p>
                                    {g.items.map((item) => {
                                        const isSelected = selected?.dayaVA === item.dayaVA;
                                        return (
                                            <button
                                                key={item.dayaVA}
                                                type="button"
                                                onClick={() => {
                                                    onChange(item.dayaLabel);
                                                    setOpen(false);
                                                }}
                                                className={`px-3 py-2.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                                                    isSelected
                                                        ? 'bg-primary-container border-primary text-primary'
                                                        : 'bg-surface-lowest border-outline-variant hover:bg-surface-low'
                                                }`}
                                            >
                                                <div>
                                                    <div className="font-mono text-xs font-bold text-on-surface">
                                                        {item.dayaLabel}{' '}
                                                        <span className="font-body font-medium text-primary">
                                                            • {item.breakerLabel}
                                                        </span>
                                                    </div>
                                                    <div className="text-[11px] text-on-surface-variant">
                                                        {item.kwhMeter}
                                                        {item.ctRatio ? ` • CT ${item.ctRatio}` : ''}
                                                        {item.ptRatio ? ` • PT ${item.ptRatio}` : ''}
                                                    </div>
                                                </div>
                                                {isSelected && <Check className="w-4 h-4 text-primary shrink-0" />}
                                            </button>
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
