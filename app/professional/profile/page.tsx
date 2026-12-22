
import type {Metadata} from 'next';
import WorkerProfile from '../../../components/worker/worker-profile';

export const metadata:Metadata={
    title:'QuickFix — My Profile',
    description:'View and manage your QuickFix professional profile, performance stats, and earnings history.',
    robots:{index:false,follow:false}
};

export default function ProfessionalProfileRoute(){
    return <>
        <link rel="preconnect" href="https://fonts.googleapis.com"/>
        <link rel="preconnect" href="https://fonts.gstatic.com"
            crossOrigin="anonymous"/>
        <link rel="stylesheet"
            href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800;900&family=DM+Sans:ital,wght@0,400;0,500;0,600;1,400&display=swap"/>
        <link rel="stylesheet" href="/css/worker/profile.css"/>
        <link rel="stylesheet" href="/css/common/theme.css?v=svg-icons-1"/>
        <style>{'.qf-skip-link{position:fixed;top:-100px;left:12px;z-index:999999;padding:12px 18px;background:#fff;color:#111;border:2px solid #111;border-radius:6px;font-weight:600}.qf-skip-link:focus{top:12px}'}</style>
        <WorkerProfile/>
    </>;
}
