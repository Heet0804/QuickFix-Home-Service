'use client';

import {
    createClient,
    type SupabaseClient
} from '@supabase/supabase-js';

import config from './supabase-public.json';

let client: SupabaseClient | null = null;

export function getBrowserClient(): SupabaseClient {
    if (typeof window === 'undefined') {
        throw new Error('Browser Supabase client requested on server');
    }

    if (client) return client;

    const instance = createClient(config.url, config.anonKey, {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: false
        }
    });

    client = instance;

    window.addEventListener('pagehide', () => {
        try {
            void Promise.resolve(
                instance.realtime.disconnect(
                    1000,
                    'Page navigation'
                )
            ).catch(() => {});
        } catch {}
    });

    window.addEventListener('pageshow', event => {
        if (event.persisted) window.location.reload();
    });

    return instance;
}
