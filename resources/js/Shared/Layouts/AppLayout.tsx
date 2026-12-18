import { Head, usePage } from '@inertiajs/react';
import { Bell, Menu, Search } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ModuleErrorBoundary } from '@/Shared/Components/ModuleErrorBoundary';
import { Sidebar } from '@/Shared/Components/Sidebar';
import type { SharedPageProps } from '@/types';

interface AppLayoutProps {
    title: string;
    subtitle?: string;
    moduleName: string;
    searchPlaceholder?: string;
    searchValue?: string;
    onSearchChange?: (value: string) => void;
    headerActions?: ReactNode;
    children: ReactNode;
}

export function AppLayout({
    title,
    subtitle,
    moduleName,
    searchPlaceholder = 'Cari WO, survey, material, kontrak...',
    searchValue,
    onSearchChange,
    headerActions,
    children,
}: AppLayoutProps) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { props } = usePage<SharedPageProps>();
    const { flash, requestId, appMeta } = props;

    const todayLabel = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(new Date());

    return (
        <>
            <Head title={title} />

            <div className="min-h-screen flex bg-surface text-on-surface">
                <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

                <div className="flex-1 flex flex-col min-w-0">
                    {/* Sticky Top Header (Stitch MRP Minimalist Blue & White) */}
                    <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur border-b border-outline-variant px-4 sm:px-6 py-4">
                        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setSidebarOpen(true)}
                                    aria-label="Buka menu navigasi"
                                    className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-surface-lowest border border-outline-variant text-on-surface hover:bg-surface-low"
                                >
                                    <Menu className="w-5 h-5" />
                                </button>
                                <div className="flex flex-col">
                                    <h1 className="font-headline text-xl sm:text-2xl font-semibold text-on-surface tracking-tight leading-tight">
                                        {title}
                                    </h1>
                                    <p className="text-xs text-on-surface-variant">
                                        {subtitle ?? `${todayLabel} • ${appMeta.unit}`}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                                {onSearchChange && (
                                    <div className="relative">
                                        <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                        <input
                                            type="search"
                                            value={searchValue ?? ''}
                                            onChange={(e) => onSearchChange(e.target.value)}
                                            placeholder={searchPlaceholder}
                                            className="w-56 sm:w-64 pl-9 pr-3 py-2 rounded-lg bg-surface-lowest border border-outline-variant text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                                        />
                                    </div>
                                )}

                                <button
                                    type="button"
                                    title={`Request ID: ${requestId || '-'}`}
                                    aria-label="Status sistem"
                                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-surface-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-low hover:text-primary transition-colors"
                                >
                                    <Bell className="w-4 h-4" />
                                </button>

                                {headerActions}
                            </div>
                        </div>
                    </header>

                    {/* Flash Notifications */}
                    {(flash.success || flash.error) && (
                        <div className="px-4 sm:px-6 pt-4">
                            <div className="max-w-7xl mx-auto">
                                {flash.success && (
                                    <div className="px-4 py-3 rounded-lg bg-primary-container border border-primary/25 text-on-primary-container text-sm font-medium">
                                        {flash.success}
                                    </div>
                                )}
                                {flash.error && (
                                    <div className="px-4 py-3 rounded-lg bg-status-alert-bg text-status-alert-text text-sm font-medium flex items-center justify-between gap-4">
                                        <span>{flash.error}</span>
                                        {requestId && (
                                            <span className="font-mono text-xs opacity-80">REQ: {requestId}</span>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Main Content */}
                    <main className="flex-1 px-4 sm:px-6 py-6">
                        <div className="max-w-7xl mx-auto">
                            <ModuleErrorBoundary moduleName={moduleName} requestId={requestId}>
                                {children}
                            </ModuleErrorBoundary>
                        </div>
                    </main>
                </div>
            </div>
        </>
    );
}
