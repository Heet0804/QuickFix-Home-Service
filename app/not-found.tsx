import { ThemeToggle } from '../components/theme-provider';

export default function NotFound() {
    return (
        <>
            <title>Page Not Found &mdash; QuickFix</title>
            <meta name="robots" content="noindex, nofollow" />

            <link
                rel="stylesheet"
                href="https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=DM+Sans:wght@400;500&display=swap"
            />
            <link
                rel="stylesheet"
                href="/css/common/theme.css?v=svg-icons-1"
            />
            <link
                rel="stylesheet"
                href="/css/404.css"
            />

            <ThemeToggle
                className="qf-theme-btn qf-theme-btn--fix"
            />

            <main className="wrap">
                <div className="mark">
                    <svg
                        className="qf-svg-icon"
                        data-qf-icon="wrench"
                        viewBox="0 0 24 24"
                        width="1em"
                        height="1em"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        focusable="false"
                    >
                        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                    </svg>
                    <span data-qf-raw-icon="" hidden aria-hidden="true">
                        &#128295;
                    </span>
                </div>

                <h1>Page Not Found</h1>

                <p>
                    The page you're looking for doesn't exist or may
                    have moved. Let's get you back on track.
                </p>

                <a className="btn" href="/landing.html">
                    &larr; Back to QuickFix
                </a>
            </main>
        </>
    );
}
