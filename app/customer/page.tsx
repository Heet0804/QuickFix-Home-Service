import type {Metadata} from 'next';
import CustomerHome from '../../components/customer/customer-home';

export const metadata:Metadata={
    title:'QuickFix – Browse Home Services',
    description:'Explore 12 home service categories, compare quotations, negotiate prices and track bookings. Payments are simulated.',
    alternates:{
        canonical:'https://quickfix-phi-bice.vercel.app/customer'
    },
    openGraph:{
        type:'website',
        siteName:'QuickFix',
        title:'QuickFix – Browse Home Services',
        description:'Explore 12 home service categories, compare quotations, negotiate prices and track bookings. Payments are simulated.',
        url:'https://quickfix-phi-bice.vercel.app/customer',
        images:[{
            url:'https://quickfix-phi-bice.vercel.app/assets/images/og-cover.png',
            width:1200,
            height:630,
            alt:'QuickFix home services platform'
        }]
    },
    twitter:{
        card:'summary_large_image',
        title:'QuickFix – Browse Home Services',
        description:'Explore 12 home service categories, compare quotations, negotiate prices and track bookings. Payments are simulated.',
        images:['https://quickfix-phi-bice.vercel.app/assets/images/og-cover.png']
    }
};

export default function Page(){
    return <>
        <link rel="preconnect" href="https://fonts.googleapis.com"/>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
        <link rel="stylesheet" href={"https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=DM+Sans:wght@400;500;600&display=swap"}/>
        <link rel="stylesheet" href="/css/customer/index.css?v=quote-price-card-v1"/>
        <link rel="stylesheet" href="/css/common/theme.css?v=checkout-spacing-1"/>
        <CustomerHome initialTime={new Date().toISOString()}/>
    </>;
}
