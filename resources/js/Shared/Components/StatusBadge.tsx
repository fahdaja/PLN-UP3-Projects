import type { ReactNode } from 'react';

export type BadgeTone =
    | 'emerald'
    | 'amber'
    | 'rose'
    | 'sky'
    | 'indigo'
    | 'violet'
    | 'teal'
    | 'orange'
    | 'cyan'
    | 'slate';

const TONE_CLASSES: Record<BadgeTone, string> = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    rose: 'bg-rose-50 text-rose-700 border-rose-200',
    sky: 'bg-sky-50 text-sky-700 border-sky-200',
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    violet: 'bg-violet-50 text-violet-700 border-violet-200',
    teal: 'bg-teal-50 text-teal-700 border-teal-200',
    orange: 'bg-orange-50 text-orange-700 border-orange-200',
    cyan: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const DOT_CLASSES: Record<BadgeTone, string> = {
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
    sky: 'bg-sky-500',
    indigo: 'bg-indigo-500',
    violet: 'bg-violet-500',
    teal: 'bg-teal-500',
    orange: 'bg-orange-500',
    cyan: 'bg-cyan-500',
    slate: 'bg-slate-400',
};

/**
 * Automatically maps common PROMOTOR PLN domain statuses, packages, and categories
 * to distinct, readable semantic colors (not locked to blue/white).
 */
export function resolveBadgeTone(value: string | null | undefined): BadgeTone {
    const raw = (value ?? '').trim().toUpperCase();
    if (!raw || raw === '-' || raw === 'KOSONG') return 'slate';

    // Success / Completed / Approved / Ready
    if (
        raw.includes('APPROVED') ||
        raw.includes('DISETUJUI') ||
        raw.includes('SELESAI') ||
        raw.includes('SESUAI') ||
        raw.includes('AKTIF') ||
        raw.includes('SUDAH BAYAR') ||
        raw.includes('SUDAH GI') ||
        raw.includes('TERBIT') ||
        raw.includes('SIAP') ||
        raw === 'OK' ||
        raw === 'ADA' ||
        raw === 'LENGKAP' ||
        raw === 'CUKUP' ||
        raw === 'NORMAL' ||
        raw === 'YA'
    ) {
        return 'emerald';
    }

    // Danger / Rejected / Hold / Shortage / Discrepancy
    if (
        raw.includes('REJECT') ||
        raw.includes('DITOLAK') ||
        raw.includes('HOLD') ||
        raw.includes('SELISIH') ||
        raw.includes('KURANG') ||
        raw.includes('BELUM BAYAR') ||
        raw.includes('BATAL') ||
        raw.includes('TIDAK AKTIF') ||
        raw.includes('KRITIS') ||
        raw.includes('NONAKTIF')
    ) {
        return 'rose';
    }

    // Warning / Pending / Waiting / Draft / Revision
    if (
        raw.includes('PENDING') ||
        raw.includes('MENUNGGU') ||
        raw.includes('DRAFT') ||
        raw.includes('MENIPIS') ||
        raw.includes('BELUM RESERVASI') ||
        raw.includes('BELUM GI') ||
        raw === 'BELUM' ||
        raw === 'TIDAK'
    ) {
        return 'amber';
    }

    if (raw.includes('REVISI') || raw.includes('NON-SAP') || raw.includes('NON_SAP') || raw.includes('TIANG')) {
        return 'orange';
    }

    // Packages & Roles & Stages
    if (raw.includes('PAKET 1') || raw.includes('PENGAWAS 1') || raw.includes('JTM') || raw.includes('PASANG BARU')) {
        return 'violet';
    }

    if (raw.includes('PAKET 2') || raw.includes('PENGAWAS 2') || raw.includes('JTR') || raw.includes('TAMBAH DAYA')) {
        return 'teal';
    }

    if (raw.includes('GARDU') || raw.includes('CLOSEOUT') || raw.includes('TERKUNCI') || raw.includes('DIVERIFIKASI')) {
        return 'indigo';
    }

    if (raw.includes('KONSTRUKSI') || raw.includes('SAP') || raw.includes('TERRESERVASI') || raw.includes('SUBSTITUSI')) {
        return 'cyan';
    }

    if (raw.includes('SURVEY') || raw.includes('AP2T') || raw.includes('DAFTUNG') || raw.includes('JASA')) {
        return 'sky';
    }

    return 'slate';
}

interface StatusBadgeProps {
    label: ReactNode;
    value?: string | null;
    tone?: BadgeTone;
    dot?: boolean;
    className?: string;
}

export function StatusBadge({ label, value, tone, dot = false, className = '' }: StatusBadgeProps) {
    const resolvedTone = tone ?? resolveBadgeTone(value ?? (typeof label === 'string' ? label : ''));

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${TONE_CLASSES[resolvedTone]} ${className}`}
        >
            {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_CLASSES[resolvedTone]}`} />}
            {label}
        </span>
    );
}
