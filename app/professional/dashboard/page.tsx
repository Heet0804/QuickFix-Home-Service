
import type {Metadata} from 'next';
import WorkerDashboard from '../../../components/worker/worker-dashboard';

export const metadata:Metadata={
    title:'QuickFix — Professional Dashboard',
    description:'Manage job requests, track earnings, and monitor your performance as a QuickFix service professional.',
    robots:{index:false,follow:false}
};

export default function ProfessionalDashboardRoute(){
    return <>
        <link rel="preconnect" href="https://fonts.googleapis.com"/>
        <link rel="preconnect" href="https://fonts.gstatic.com"
            crossOrigin="anonymous"/>
        <link rel="stylesheet"
            href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800;900&family=DM+Sans:ital,wght@0,400;0,500;0,600;1,400&display=swap"/>
        <link rel="stylesheet"
            href="/css/worker/dashboard.css?v=workload-revision-1"/>
        <link rel="stylesheet"
            href="/css/common/theme.css?v=svg-icons-1"/>
        <style>{'.qf-skip-link{position:fixed;top:-100px;left:12px;z-index:999999;padding:12px 18px;background:#fff;color:#111;border:2px solid #111;border-radius:6px;font-weight:600}.qf-skip-link:focus{top:12px}'}</style>
        <WorkerDashboard/>
    </>;
}
