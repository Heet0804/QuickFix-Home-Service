import { headers } from 'next/headers';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ThemeProvider } from '../components/theme-provider';
import { themePage } from '../lib/routes';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: 'QuickFix',
    icons: {
        icon: '/favicon.ico?v=3'
    }
};

export default async function RootLayout({
    children
}: {
    children: ReactNode;
}) {
    const requestHeaders = await headers();

    const nonce = requestHeaders.get('x-qf-nonce') ?? undefined;

    const page = themePage(
        requestHeaders.get('x-qf-path') ?? ''
    );

    const key = JSON.stringify('qf_theme_' + page);

    const bootstrap =
        "(function(){" +
        "var t='dark';" +
        "try{t=localStorage.getItem(" + key + ")==='light'?'light':'dark'}catch(e){};" +
        "var r=document.documentElement;" +
        "r.setAttribute('data-theme',t);" +
        "r.style.colorScheme=t;" +
        "r.style.colorScheme='only '+t;" +
        "var m=document.querySelector('meta[name=color-scheme]');" +
        "if(m){var s=t==='dark'?'dark light':'light dark';" +
        "var x=s+' only';m.content=window.CSS&&CSS.supports('color-scheme',x)?x:s;}" +
        "var c=document.querySelector('meta[name=theme-color]');" +
        "if(c)c.content=t==='dark'?'#121212':'#faf8f3';" +
        "})();";

    return (
        <html lang="en" data-theme="dark" suppressHydrationWarning>
            <head>
                <meta
                    name="color-scheme"
                    content="dark light only"
                />
                <meta
                    name="theme-color"
                    content="#121212"
                />
                <script
                    nonce={nonce}
                    dangerouslySetInnerHTML={{ __html: bootstrap }}
                />
            </head>
            <body className={page === "customer" ? "qf-guest" : undefined}>
                <ThemeProvider page={page}>
                    {children}
                </ThemeProvider>
            </body>
        </html>
    );
}
