import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import type { ComponentType } from 'react';
import '../css/app.css';

type PageModule = { default: ComponentType<Record<string, unknown>> };

const pages = import.meta.glob<PageModule>([
    './Pages/**/*.tsx',
    './Modules/**/Pages/**/*.tsx',
]);

createInertiaApp({
    title: (title) => (title ? `${title} — PROMOTOR PLN` : 'PROMOTOR PLN — UP3 Banten Selatan'),
    resolve: async (name) => {
        const directPath = `./${name}.tsx`;
        const pagesPath = `./Pages/${name}.tsx`;

        const loader = pages[directPath] ?? pages[pagesPath];
        if (!loader) {
            throw new Error(`Inertia page not found: ${name}`);
        }

        const mod = await loader();
        return mod.default;
    },
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
    progress: {
        color: '#0B4F9E',
    },
});
