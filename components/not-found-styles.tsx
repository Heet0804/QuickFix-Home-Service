'use client';

export default function NotFoundStyles() {
    const loaded = () => {};

    return (
        <>
            <link
                rel="stylesheet"
                href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=DM+Sans:wght@400;500&display=swap"
                onLoad={loaded}
            />
            <link
                rel="stylesheet"
                href="/css/common/theme.css?v=svg-icons-1"
                onLoad={loaded}
            />
            <link
                rel="stylesheet"
                href="/css/404.css"
                onLoad={loaded}
            />
        </>
    );
}