import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
    moduleName: string;
    requestId?: string;
    children: ReactNode;
}

interface State {
    hasError: boolean;
    errorMessage: string;
}

export class ModuleErrorBoundary extends Component<Props, State> {
    state: State = {
        hasError: false,
        errorMessage: '',
    };

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, errorMessage: error.message };
    }

    componentDidCatch(error: Error, info: ErrorInfo): void {
        console.error(`[PROMOTOR:${this.props.moduleName}]`, {
            requestId: this.props.requestId,
            error,
            componentStack: info.componentStack,
        });
    }

    render(): ReactNode {
        if (this.state.hasError) {
            return (
                <div className="bg-surface-lowest border border-outline-variant rounded-xl p-6 max-w-xl mx-auto my-8">
                    <p className="font-mono text-xs text-primary font-medium mb-1">
                        MODUL: {this.props.moduleName.toUpperCase()} {this.props.requestId ? `• REQ: ${this.props.requestId}` : ''}
                    </p>
                    <h2 className="font-headline text-lg font-semibold text-on-surface mb-2">
                        Terjadi kesalahan pada tampilan modul
                    </h2>
                    <p className="text-sm text-on-surface-variant mb-4">
                        {this.state.errorMessage || 'Silakan muat ulang halaman atau hubungi administrator.'}
                    </p>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover transition-colors"
                    >
                        Muat Ulang
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}
