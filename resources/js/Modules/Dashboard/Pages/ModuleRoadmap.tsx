import { Link } from '@inertiajs/react';
import { ArrowLeft, Layers } from 'lucide-react';
import { AppLayout } from '@/Shared/Layouts/AppLayout';

interface ModuleRoadmapProps {
    slug: string;
    meta: {
        title: string;
        phase: string;
        module: string;
        desc: string;
    };
}

export default function ModuleRoadmap({ slug, meta }: ModuleRoadmapProps) {
    return (
        <AppLayout title={meta.title} moduleName={meta.module}>
            <div className="max-w-2xl mx-auto bg-surface-lowest border border-outline-variant rounded-xl p-8 flex flex-col gap-5">
                <div className="flex items-center justify-between gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary-container text-primary flex items-center justify-center">
                        <Layers className="w-6 h-6" />
                    </div>
                    <span className="px-3 py-1 rounded-full bg-primary text-on-primary text-xs font-semibold">
                        Terjadwal: {meta.phase}
                    </span>
                </div>

                <div>
                    <p className="font-mono text-xs text-primary font-semibold uppercase">
                        Modul {meta.module} • /{slug}
                    </p>
                    <h2 className="font-headline text-xl font-semibold text-on-surface mt-1">
                        {meta.title}
                    </h2>
                    <p className="text-sm text-on-surface-variant mt-2 leading-relaxed">
                        {meta.desc}
                    </p>
                </div>

                <div className="p-4 rounded-lg bg-surface border border-outline-variant text-xs text-on-surface-variant leading-relaxed">
                    Skema tabel PostgreSQL, kebijakan RBAC (`page.access:{slug}`), dan fondasi arsitektur modular untuk modul ini sudah siap di Fase 1. Implementasi antarmuka dan alur transaksi penuh akan dilanjutkan pada <strong className="text-on-surface">{meta.phase}</strong>.
                </div>

                <div className="flex items-center gap-3">
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Kembali ke Dashboard</span>
                    </Link>
                    <Link
                        href="/master-data"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-low border border-outline-variant text-sm font-semibold text-on-surface hover:bg-primary-container transition-colors"
                    >
                        <span>Buka Master Data</span>
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}
