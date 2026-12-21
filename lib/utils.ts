export function escHtml(value: unknown): string {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function qfAuthEmailValid(value: unknown): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        String(value).trim()
    );
}

export function qfAuthPhoneValid(value: unknown): boolean {
    const phone = String(value).replace(/[\s()-]/g, '');
    return /^(?:\+?91)?[6-9]\d{9}$/.test(phone);
}

export function getIST(): Date {
    return new Date(
        new Date().toLocaleString('en-US', {
            timeZone: 'Asia/Kolkata'
        })
    );
}
