import { redirect } from 'next/navigation';

export default async function Page({
    searchParams
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
    const values = await searchParams;
    const query = new URLSearchParams();

    for (const [key, value] of Object.entries(values)) {
        if (Array.isArray(value)) {
            for (const item of value) query.append(key, item);
        } else if (typeof value === 'string') {
            query.append(key, value);
        }
    }

    const suffix = query.toString();
    redirect('/customer' + (suffix ? '?' + suffix : ''));
}