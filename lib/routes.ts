export type AccountRole = 'user' | 'worker' | 'admin';

export type ThemePage =
    'landing' | 'auth' | 'customer' | 'worker' | 'admin' | '404';

export const ROUTES = {
    landing: '/landing',
    auth: '/auth',
    customer: '/customer',
    worker: '/professional/dashboard',
    workerProfile: '/professional/profile',
    admin: '/admin'
} as const;

export function dashboardPath(
    role: AccountRole | null
): string {
    if (role === 'admin') return ROUTES.admin;
    if (role === 'worker') return ROUTES.worker;
    if (role === 'user') return ROUTES.customer;
    return ROUTES.auth;
}

export function themePage(pathname: string): ThemePage {
    if (pathname === ROUTES.landing) return 'landing';
    if (pathname === ROUTES.auth) return 'auth';
    if (pathname === ROUTES.customer) return 'customer';

    if (
        pathname === ROUTES.worker ||
        pathname === ROUTES.workerProfile
    ) return 'worker';

    if (pathname === ROUTES.admin) return 'admin';

    if (/^\/(privacy|terms|refund-policy|professional-agreement|contact|about)$/.test(pathname)) return 'landing';

    return '404';
}
export function themePreferenceKeys(page: ThemePage): string[] {
    if (page === 'landing' || page === 'auth' || page === 'customer') {
        return ['qf_theme_shared', 'qf_theme_' + page,
            'qf_theme_landing', 'qf_theme_customer', 'qf_theme_auth'];
    }
    return ['qf_theme_' + page];
}
