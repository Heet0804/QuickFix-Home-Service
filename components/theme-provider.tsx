'use client';

import {
    createContext,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode
} from 'react';

import { themePreferenceKeys, type ThemePage } from '../lib/routes';

type Theme = 'dark' | 'light';

type ThemeContextValue = {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    toggle: () => void;
};

const ThemeContext =
    createContext<ThemeContextValue | null>(null);

const colors = {
    dark: '#121212',
    light: '#faf8f3'
};

function applyTheme(theme: Theme) {
    const root = document.documentElement;

    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    root.style.colorScheme = 'only ' + theme;

    const scheme = document.querySelector(
        'meta[name="color-scheme"]'
    );

    if (scheme) {
        const supported = theme === 'dark'
            ? 'dark light'
            : 'light dark';

        const explicit = supported + ' only';

        scheme.setAttribute(
            'content',
            window.CSS?.supports('color-scheme', explicit)
                ? explicit
                : supported
        );
    }

    let meta = document.querySelector(
        'meta[name="theme-color"]'
    );

    if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'theme-color');
        document.head.appendChild(meta);
    }

    meta.setAttribute('content', colors[theme]);
}

export function ThemeProvider({
    page,
    children
}: {
    page: ThemePage;
    children: ReactNode;
}) {
    const key = themePreferenceKeys(page)[0];

    const [theme, updateTheme] =
        useState<Theme>('dark');

    const timer =
        useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        function sync() {
            let theme: Theme = 'dark';

            try {
                for (const candidate of themePreferenceKeys(page)) {
                    const value = localStorage.getItem(candidate);
                    if (value === 'light' || value === 'dark') {
                        theme = value;
                        if (candidate !== key) localStorage.setItem(key, value);
                        break;
                    }
                }
            } catch {}

            applyTheme(theme);
            updateTheme(theme);
        }

        function onStorage(event: StorageEvent) {
            if (event.key === key) sync();
        }

        function onPageShow(event: PageTransitionEvent) {
            if (event.persisted) sync();
        }

        try {
            localStorage.removeItem('qf_theme');
            localStorage.removeItem('qf_admin_theme');
        } catch {}

        sync();

        window.addEventListener('storage', onStorage);
        window.addEventListener('pageshow', onPageShow);

        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('pageshow', onPageShow);

            if (timer.current) clearTimeout(timer.current);

            document.documentElement.classList.remove('qf-no-tr');
        };
    }, [key, page]);

    function setTheme(value: Theme) {
        const root = document.documentElement;

        root.classList.add('qf-no-tr');

        applyTheme(value);
        updateTheme(value);

        try {
            localStorage.setItem(key, value);
        } catch {}

        if (timer.current) clearTimeout(timer.current);

        timer.current = setTimeout(() => {
            root.classList.remove('qf-no-tr');
        }, 60);
    }

    function toggle() {
        setTheme(
            document.documentElement.getAttribute('data-theme')
                === 'dark'
                ? 'light'
                : 'dark'
        );
    }

    return (
        <ThemeContext.Provider value={{ theme, setTheme, toggle }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const value = useContext(ThemeContext);

    if (!value) throw new Error('ThemeProvider missing');

    return value;
}

export function ThemeToggle({
    className = 'qf-theme-btn'
}: {
    className?: string;
}) {
    const { theme, toggle } = useTheme();

    const label = theme === 'dark'
        ? 'Switch to light theme'
        : 'Switch to dark theme';

    return (
        <button
            type="button"
            className={className}
            data-theme-toggle=""
            aria-label={label}
            aria-pressed={theme === 'dark'}
            title={label}
            onClick={toggle}
        />
    );
}
