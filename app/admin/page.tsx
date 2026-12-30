import type {Metadata} from 'next';
import AdminPanel from '../../components/admin/admin-panel';
export const metadata:Metadata={title:'QuickFix — Admin',description:'QuickFix admin portal — manage campaigns, review disputes, and monitor platform activity.',robots:{index:false,follow:false}};
export default function AdminPage(){return <>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Sora:wght@600;700;800&display=swap"/>
<link rel="stylesheet" href="/css/admin/admin.css?v=qf-admin-responsive-2"/>
<link rel="stylesheet" href="/css/common/theme.css?v=svg-icons-1"/>
<style>{'.qf-skip-link{position:fixed;top:-100px;left:12px;z-index:999999;padding:12px 18px;background:#fff;color:#111;border:2px solid #111;border-radius:6px;font-weight:600}.qf-skip-link:focus{top:12px}@keyframes qf9-ring{from{stroke-dashoffset:251.3274;opacity:0}to{stroke-dashoffset:0;opacity:1}}@keyframes qf9-tick{from{stroke-dashoffset:1;opacity:0}to{stroke-dashoffset:0;opacity:1}}@media(prefers-reduced-motion:reduce){.qf-round,.qf-tick{animation:none!important}}'}</style>
<AdminPanel/>
</>}
