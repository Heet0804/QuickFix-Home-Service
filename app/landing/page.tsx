import type { Metadata } from 'next';
import { headers } from 'next/headers';
import LandingPage from '../../components/landing/landing-page';

export const metadata: Metadata = {
  "title": "QuickFix – Home Service Booking Platform",
  "description": "Explore a home services marketplace. Compare quotes, book local services, track professionals and try simulated payments.",
  "alternates": {
    "canonical": "https://getquickfix.in/landing"
  },
  "icons": {
    "icon": [
      {
        "url": "/favicon.ico?v=3",
        "type": "image/x-icon"
      },
      {
        "url": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2214%22%20fill%3D%22%23A45D1B%22%2F%3E%3Ccircle%20cx%3D%2231%22%20cy%3D%2230%22%20r%3D%2216%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M33%2035L46%2048%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%227%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E",
        "type": "image/svg+xml"
      }
    ]
  },
  "openGraph": {
    "type": "website",
    "siteName": "QuickFix",
    "title": "QuickFix – Home Service Booking Platform",
    "description": "Explore a home services marketplace. Compare quotes, book local services, track professionals and try simulated payments.",
    "url": "https://getquickfix.in/landing",
    "images": [
      {
        "url": "https://getquickfix.in/assets/images/og-cover.png",
        "width": 1200,
        "height": 630,
        "alt": "QuickFix home services platform"
      }
    ]
  },
  "twitter": {
    "card": "summary_large_image",
    "title": "QuickFix – Home Service Booking Platform",
    "description": "Explore a home services marketplace. Compare quotes, book local services, track professionals and try simulated payments.",
    "images": [
      {
        "url": "https://getquickfix.in/assets/images/og-cover.png",
        "alt": "QuickFix home services platform"
      }
    ]
  }
};
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [ { "@type": "Organization", "@id": "https://getquickfix.in/#organization", "name": "QuickFix", "url": "https://getquickfix.in/", "logo": "https://getquickfix.in/favicon.ico" },
    {
      "@type": "WebSite",
      "@id": "https://getquickfix.in/#website",
      "url": "https://getquickfix.in/",
      "name": "QuickFix",
      "inLanguage": "en"
    },
    {
      "@type": "WebApplication",
      "@id": "https://getquickfix.in/#app",
      "name": "QuickFix",
      "url": "https://getquickfix.in/customer",
      "applicationCategory": "LifestyleApplication",
      "operatingSystem": "Web browser",
      "description": "A home service booking platform with quotation comparison, booking, OTP-confirmed job start, live tracking and simulated payments."
    }
  ]
};

export default async function LandingRoute(){
 const nonce=(await headers()).get('x-qf-nonce') ?? undefined;

 return <>
  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
  <link rel="stylesheet" href={"https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800;900&family=DM+Sans:ital,wght@0,400;0,500;0,600;1,400&display=swap"}/>
  <link rel="stylesheet" href="/css/landing/landing.css?v=logo-contrast-1"/>
  <link rel="stylesheet" href="/css/common/theme.css?v=svg-icons-1"/>
  <script
   type="application/ld+json"
   nonce={nonce}
   dangerouslySetInnerHTML={{
    __html:JSON.stringify(structuredData).replace(/</g,'\\u003c')
   }}
  />
  <LandingPage/>
 </>;
}
