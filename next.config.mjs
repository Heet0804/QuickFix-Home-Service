import fs from 'node:fs';

const baseline = JSON.parse(
    fs.readFileSync(
        new URL('./lib/security-baseline.json', import.meta.url),
        'utf8'
    )
);

const config = {
    poweredByHeader: false,
    trailingSlash: false,
    reactStrictMode: true,

    async redirects() {
        return baseline.redirects;
    },

    async headers() {
        return [{
            source: '/:path*',
            headers: baseline.headers
        }];
    }
};

export default config;
