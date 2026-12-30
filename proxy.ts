import { NextRequest, NextResponse } from 'next/server';
import baseline from './lib/security-baseline.json';

export function proxy(request: NextRequest) {
    const nonce = Buffer.from(
        crypto.randomUUID()
    ).toString('base64');

    const dev = process.env.NODE_ENV === 'development';

    const policy = baseline.csp.split(';').map(part => {
        const directive = part.trim();

        if (directive.startsWith('script-src ')) {
            return directive.replace(/\s+'unsafe-inline'/g, '') +
                " 'nonce-" + nonce + "'" +
                (dev ? " 'unsafe-eval'" : '');
        }

        if (directive.startsWith('script-src-elem ')) {
            return directive + " 'nonce-" + nonce + "'";
        }

        if (dev && directive.startsWith('connect-src ')) {
            return directive +
                ' ws://localhost:* ws://127.0.0.1:*';
        }

        return directive;
    }).filter(Boolean).join('; ');

    const incoming = new Headers(request.headers);

    incoming.set('x-qf-nonce', nonce);
    incoming.set('x-qf-path', request.nextUrl.pathname);
    incoming.set('Content-Security-Policy', policy);

    const response = NextResponse.next({
        request: { headers: incoming }
    });

    response.headers.set('Content-Security-Policy', policy);
    // QuickFix CSP hardening: report-only validation before enforcement.
    const candidatePolicy = "default-src 'none'; img-src 'self' data: blob: https://oycurbgzzgfzilpflwks.supabase.co https://tile.openstreetmap.org; media-src 'self' data: blob: https://oycurbgzzgfzilpflwks.supabase.co; font-src 'self' data: https://fonts.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; " + policy;
    response.headers.set('Content-Security-Policy-Report-Only', candidatePolicy);

    return response;
}

export const config = {
    matcher: ['/((?!_next/static|_next/image).*)']
};
