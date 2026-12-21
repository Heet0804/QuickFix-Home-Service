import type { Metadata } from 'next';
import AuthPage from '../../components/auth/auth-page';
import '../../components/auth/auth-extra.css';

export const metadata: Metadata = {
    title:'QuickFix — Sign In',
    description:'Sign in or create an account on QuickFix to book home services or start receiving job requests as a service professional.',
    robots:{index:false,follow:false}
};

export default function Page() {
    return <>
        <link rel="preconnect" href="https://fonts.googleapis.com"/>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
        <link rel="stylesheet" href={"https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800;900&family=DM+Sans:ital,wght@0,400;0,500;0,600;1,400&display=swap"}/>
        <link rel="stylesheet" href="/css/auth/auth.css?v=auth-tap-fix-1"/>
        <link rel="stylesheet" href="/css/common/theme.css?v=svg-icons-1"/>
        <AuthPage/>
    </>;
}
