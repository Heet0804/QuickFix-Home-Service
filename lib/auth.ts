'use client';

import type { User } from '@supabase/supabase-js';
import { getBrowserClient } from './supabase';
import type { AccountRole } from './routes';

export async function resolveRole(
    user: User | null
): Promise<AccountRole | null> {
    if (!user?.id) return null;

    try {
        const sb = getBrowserClient();

        const { data: verified, error: userError } =
            await sb.auth.getUser();

        if (userError || verified?.user?.id !== user.id) {
            return null;
        }

        const { data: admin, error: adminError } =
            await sb.from('admins')
                .select('id')
                .eq('auth_user_id', user.id)
                .eq('is_active', true)
                .maybeSingle();

        if (adminError) throw adminError;
        if (admin) return 'admin';

        const { data: worker, error: workerError } =
            await sb.from('workers')
                .select('id')
                .eq('id', user.id)
                .maybeSingle();

        if (workerError) throw workerError;
        if (worker) return 'worker';

        if (
            ['worker', 'admin'].includes(
                verified.user.user_metadata?.role
            )
        ) {
            return null;
        }

        return 'user';
    } catch {
        return null;
    }
}

export type AdminAuthorization =
    'authorized' |
    'denied' |
    'mfa-required' |
    'mfa-unavailable';

export async function authorizeAdmin(
    user: User | null
): Promise<AdminAuthorization> {
    try {
        if (await resolveRole(user) !== 'admin') {
            return 'denied';
        }

        const sb = getBrowserClient();

        const { data: aal, error: aalError } =
            await sb.auth.mfa.getAuthenticatorAssuranceLevel();

        if (aalError) return 'denied';

        if (
            aal?.currentLevel !== 'aal2' ||
            aal.nextLevel !== 'aal2'
        ) {
            return aal?.nextLevel === 'aal2'
                ? 'mfa-required'
                : 'mfa-unavailable';
        }

        const { data, error } = await sb.rpc('is_admin');

        return !error && data === true
            ? 'authorized'
            : 'denied';
    } catch {
        return 'denied';
    }
}
