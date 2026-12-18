import { Head, useForm } from '@inertiajs/react';
import { Lock, ShieldCheck, User, Zap } from 'lucide-react';
import type { FormEvent } from 'react';
import type { AuthUser } from '@/types';

interface LoginProps {
    demoUsers: AuthUser[];
}

export default function Login({ demoUsers }: LoginProps) {
    const { data, setData, post, processing, errors } = useForm({
        username: '',
        password: '',
        remember: false,
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    const fillDemoAccount = (username: string) => {
        setData({
            username,
            password: 'password',
            remember: true,
        });
    };

    return (
        <>
            <Head title="Masuk" />
            <div className="min-h-screen bg-surface flex items-center justify-center p-4 sm:p-6">
                <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-surface-lowest border border-outline-variant rounded-2xl overflow-hidden shadow-sm">
                    {/* Left Brand Panel (PLN Blue) */}
                    <div className="lg:col-span-5 bg-primary text-on-primary p-8 flex flex-col justify-between gap-8">
                        <div className="flex flex-col gap-4">
                            <div className="w-12 h-12 rounded-xl bg-on-primary/15 border border-on-primary/25 flex items-center justify-center">
                                <Zap className="w-6 h-6" />
                            </div>
                            <div>
                                <p className="font-mono text-xs uppercase tracking-widest text-accent-soft mb-1">
                                    PT PLN (Persero)
                                </p>
                                <h1 className="font-display text-2xl font-bold tracking-tight">
                                    PROMOTOR PLN
                                </h1>
                                <p className="text-sm text-on-primary/85 mt-2 leading-relaxed">
                                    Sistem Monitoring Konstruksi, Material &amp; Sweeping — UP3 Banten Selatan &amp; ULP Jajaran.
                                </p>
                            </div>
                        </div>

                        <div className="pt-6 border-t border-on-primary/20 text-xs text-on-primary/80 flex flex-col gap-1">
                            <span className="font-semibold text-on-primary">Arsitektur v2.0 Modular</span>
                            <span>Laravel + Inertia.js + React • RBAC 8 Peran</span>
                        </div>
                    </div>

                    {/* Right Login Form */}
                    <div className="lg:col-span-7 p-8 flex flex-col justify-between gap-6">
                        <div>
                            <h2 className="font-headline text-xl font-semibold text-on-surface">
                                Masuk ke Workspace
                            </h2>
                            <p className="text-sm text-on-surface-variant mt-1">
                                Gunakan akun username dan password PLN Anda.
                            </p>

                            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
                                <div>
                                    <label htmlFor="username" className="block text-xs font-semibold text-on-surface mb-1.5">
                                        Username
                                    </label>
                                    <div className="relative">
                                        <User className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input
                                            id="username"
                                            type="text"
                                            autoComplete="username"
                                            value={data.username}
                                            onChange={(e) => setData('username', e.target.value)}
                                            placeholder="contoh: superadmin"
                                            className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-surface-lowest border border-outline-variant text-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                                            required
                                        />
                                    </div>
                                    {errors.username && (
                                        <p className="mt-1.5 text-xs font-medium text-primary">
                                            {errors.username}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="password" className="block text-xs font-semibold text-on-surface mb-1.5">
                                        Password
                                    </label>
                                    <div className="relative">
                                        <Lock className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input
                                            id="password"
                                            type="password"
                                            autoComplete="current-password"
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            placeholder="••••••••"
                                            className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-surface-lowest border border-outline-variant text-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                                            required
                                        />
                                    </div>
                                    {errors.password && (
                                        <p className="mt-1.5 text-xs font-medium text-primary">
                                            {errors.password}
                                        </p>
                                    )}
                                </div>

                                <label className="inline-flex items-center gap-2 text-xs text-on-surface-variant cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={data.remember}
                                        onChange={(e) => setData('remember', e.target.checked)}
                                        className="rounded border-outline-variant text-primary focus:ring-primary"
                                    />
                                    Ingat sesi saya
                                </label>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="mt-1 w-full py-2.5 px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover transition-colors disabled:opacity-60"
                                >
                                    {processing ? 'Memverifikasi...' : 'Masuk'}
                                </button>
                            </form>
                        </div>

                        {demoUsers.length > 0 && (
                            <div className="pt-5 border-t border-outline-variant">
                                <p className="text-xs font-semibold text-primary flex items-center gap-1.5 mb-2.5">
                                    <ShieldCheck className="w-4 h-4" />
                                    Akun Uji Lokal (password: <code className="font-mono bg-surface-low px-1.5 py-0.5 rounded">password</code>)
                                </p>
                                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                                    {demoUsers.map((u) => (
                                        <button
                                            key={u.id}
                                            type="button"
                                            onClick={() => fillDemoAccount(u.username)}
                                            className="text-left px-2.5 py-2 rounded-lg border border-outline-variant bg-surface hover:bg-primary-container hover:border-primary/40 transition-colors"
                                        >
                                            <div className="text-xs font-semibold text-on-surface truncate">
                                                {u.role}
                                            </div>
                                            <div className="font-mono text-[11px] text-on-surface-variant truncate">
                                                {u.username}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
