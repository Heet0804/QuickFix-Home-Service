
'use client';
import {WorkerLeavePage,WorkerObservation} from '../phase5-leave';
import { qfSvgText } from "@/lib/original-svg-icons";


import {useEffect,useRef,useState} from 'react';

import {ThemeToggle} from '../theme-provider';
import {useWorkerActions,WorkerActionDialogs} from './worker-actions';
import {useWorkerQuotations,NegotiationDialog,useWorkerAchievements,AchievementsDialog,UnlockDialog,useWorkerSounds} from './worker-extras';
import {getBrowserClient} from '../../lib/supabase';
import QfWarrantyPanel from '../qf-warranty';
import {resolveRole} from '../../lib/auth';
import {dashboardPath} from '../../lib/routes';
import {getIST} from '../../lib/utils';
import {CONSTANTS} from '../../lib/constants';
import {CONFIG} from '../../lib/config';

import {
    jobsByTab,emergencyHours,getPricing,
    money,grade,dateKey,earningsSummary
} from './dashboard-logic';

import type {
    Booking,Tab,Pricing
} from './dashboard-logic';

import {
    JobList,RequestList,Timeline,Calendar,tabMeta
} from './dashboard-views';

import type {
    ServiceRequest,Quote,Achievement
} from './dashboard-views';

type Worker={
    id:string;
    name?:string;
    phone?:string;
    skill?:string;
    preferred_language?:string;
    radius?:number;
    area?:string;
    verification_status?:string;
    banned_until?:string|null;
    is_available?:boolean;
    emergency_available?:boolean;
    emergency_online?:boolean;
    emergency_revoked?:boolean;
    positive_streak?:number;
    bonus_balance?:number;
};

type Stats={
    rating?:number|null;
    total_earnings?:number;
    accepted_jobs?:number;
    completed_jobs?:number;
    cancelled_jobs?:number;
    no_show_count?:number;
    reliability_score?:number|null;
    completion_rate?:number|null;
    activity_score?:number;
    worker_score?:number;
};

type Standing={
    active_violations?:number;
    clean_shifts?:number;
    reset_target?:number;
    emergency_revoked?:boolean;
    currently_banned?:boolean;
    banned_until?:string;
    next_action?:string;
};

type Snapshot={
    worker:Worker;
    stats:Stats;
    bookings:Booking[];
    available:Booking[];
    requests:ServiceRequest[];
    quotes:Quote[];
    achievements:Achievement[];
    pricing:Pricing|null;
    standing:Standing|null;
};

function effectiveAvailability(w:Worker,emergency:boolean){
    if(w.verification_status!=='approved')return false;

    if(w.banned_until&&Date.parse(w.banned_until)>Date.now())
        return false;

    if(emergency){
        return w.emergency_available===true&&
            w.emergency_online===true&&
            w.emergency_revoked!==true&&
            CONSTANTS.isEmergencyServiceCategory(w.skill);
    }

    return w.is_available===true;
}

export default function WorkerDashboard(){
    const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
    const [error,setError]=useState('');
    const [clock,setClock]=useState('--:-- --');
    const [now,setNow]=useState(0);

    const [tab,setTab]=useState<Tab>('pending');

    const [menu,setMenu]=useState(false);
    const [mobile,setMobile]=useState(false);
    const [modal,setModal]=useState('');
    const [leaveOpen,setLeaveOpen]=useState(false);
    const [requestsOpen,setRequestsOpen]=useState(false);
    const [requestNotice,setRequestNotice]=useState<string[]>([]);

    useEffect(()=>{
        const sync=()=>{
            const open=window.location.hash==='#requests';
            setRequestsOpen(open);

        };
        sync();
        window.addEventListener('popstate',sync);
        window.addEventListener('hashchange',sync);
        return ()=>{
            window.removeEventListener('popstate',sync);
            window.removeEventListener('hashchange',sync);
        };
    },[]);

    const showRequests=(open:boolean)=>{
        if(open)setRequestNotice([]);
        if((window.location.hash==='#requests')!==open){
            window.history.pushState(null,'',window.location.pathname+window.location.search+(open?'#requests':''));
        }
        setRequestsOpen(open);
        window.scrollTo(0,0);
    };

    const [month,setMonth]=useState(new Date());
    const [selected,setSelected]=useState('');

    const leaving=useRef(false);
    const refreshRef=useRef<()=>Promise<void>>(async()=>{});

    useEffect(()=>{
        const sb=getBrowserClient();

        let active=true;
        let busy=false;
        let queued=false;
        let identity='';

        let channel:ReturnType<typeof sb.channel>|null=null;

        async function refresh(){
            if(!active||!identity||!navigator.onLine)return;
            if(busy){queued=true;return;}

            busy=true;

            try{
                const verified=await sb.auth.getUser();

                if(!active)return;

                if(verified.error){
                    const status=verified.error.status;

                    if(status===401||status===403||
                        /session/i.test(verified.error.message)){
                        setSnapshot(null);
                        void sb.auth.signOut({scope:'local'});
                        window.location.replace('/auth.html?role=worker&form=login');
                    }

                    throw verified.error;
                }

                if(verified.data.user?.id!==identity){
                    setSnapshot(null);
                    window.location.replace('/auth.html?role=worker');
                    return;
                }

                const workerResult=await sb.from('workers')
                    .select('*')
                    .eq('id',identity)
                    .single();

                if(!active)return;

                if(workerResult.error||!workerResult.data)
                    throw Error('Could not load worker profile');

                const w=workerResult.data as Worker;

                if(w.banned_until&&Date.parse(w.banned_until)>Date.now()){
                    setSnapshot(null);
                    await sb.auth.signOut();
                    window.location.replace('/auth.html?role=worker');
                    return;
                }

                const emergency=emergencyHours(new Date());
                const effective=effectiveAvailability(w,emergency);

                const [
                    bookings,available,stats,achievements,
                    pricing,standing,requests,quotes
                ]=await Promise.all([
                    sb.from('bookings')
                        .select('*')
                        .eq('worker_id',identity)
                        .order('created_at',{ascending:false}),

                    sb.rpc('get_available_jobs'),

                    sb.rpc('get_worker_stats',{
                        p_worker_id:identity
                    }),

                    sb.from('worker_achievements')
                        .select('*')
                        .eq('worker_id',identity),

                    sb.from('app_settings')
                        .select('key,value')
                        .in('key',[
                            'worker_share_normal',
                            'worker_share_emergency',
                            'worker_share',
                            'emergency_multiplier',
                            'visit_fee'
                        ]),

                    sb.rpc('get_emergency_disciplinary_state',{
                        p_worker_id:identity
                    }),

                    effective?
                        sb.rpc('get_worker_requests_with_preference'):
                        Promise.resolve({data:[],error:null}),

                    effective?
                        sb.from('quotes').select('*').eq('worker_id',identity):
                        Promise.resolve({data:[],error:null})
                ]);

                if(!active)return;

                if(bookings.error||available.error||
                    stats.error||achievements.error||
                    requests.error||quotes.error){
                    throw Error('Could not load dashboard information');
                }

                const statsRow=Array.isArray(stats.data)?
                    stats.data[0]:stats.data;

                setSnapshot({
                    worker:w,
                    stats:(statsRow??{}) as Stats,
                    bookings:(bookings.data??[]) as Booking[],
                    available:(available.data??[]) as Booking[],

                    requests:((requests.data??[]) as ServiceRequest[])
                        .filter(r=>r.status==='open'&&
                            Date.parse(r.expires_at)>Date.now()&&
                            Boolean(r.is_emergency)===emergency),

                    quotes:(quotes.data??[]) as Quote[],
                    achievements:(achievements.data??[]) as Achievement[],

                    pricing:pricing.error?null:getPricing(
                        (pricing.data??[]) as Array<{
                            key:string;
                            value:unknown;
                        }>
                    ),

                    standing:standing.error?null:
                        (standing.data??null) as Standing|null
                });

                setError('');

            }catch{
                if(active)setError(
                    'Could not refresh dashboard. Check your connection and retry.'
                );
            }finally{
                busy=false;
                if(queued&&active){queued=false;void refresh();}
            }
        }

        refreshRef.current=refresh;

        async function boot(){
            try{
                const result=await sb.auth.getSession();

                if(!active)return;
                if(result.error)throw result.error;

                const user=result.data.session?.user;

                if(!user){
                    window.location.replace('/auth.html?role=worker');
                    return;
                }

                const role=await resolveRole(user);

                if(!active)return;

                if(role!=='worker'){
                    window.location.replace(
                        role?dashboardPath(role):
                            '/auth.html?role=worker'
                    );
                    return;
                }

                identity=user.id;
                sessionStorage.setItem('qf_role','worker');

                await refresh();

                if(!active)return;

                channel=sb.channel(
                    'worker-react-dashboard-'+identity
                )
                    .on('postgres_changes',{
                        event:'*',
                        schema:'public',
                        table:'bookings',
                        filter:'worker_id=eq.'+identity
                    },()=>void refresh())
                    .on('postgres_changes',{
                        event:'UPDATE',
                        schema:'public',
                        table:'workers',
                        filter:'id=eq.'+identity
                    },(payload)=>{
                        const row=payload.new as Worker;

                        if(row.banned_until&&
                            Date.parse(row.banned_until)>Date.now()){
                            setSnapshot(null);
                            void sb.auth.signOut();
                            window.location.replace('/auth.html?role=worker');
                            return;
                        }

                        void refresh();
                    })
                    .on('postgres_changes',{
                        event:'*',
                        schema:'public',
                        table:'quotes',
                        filter:'worker_id=eq.'+identity
                    },()=>void refresh())
                    .subscribe();

            }catch{
                if(active)setError(
                    'Could not restore your professional session. Please retry.'
                );
            }
        }

        void boot();

        const listener=sb.auth.onAuthStateChange((event,session)=>{
            if(event==='SIGNED_OUT'||
                (identity&&session?.user.id!==identity)){
                setSnapshot(null);

                if(!leaving.current)
                    window.location.replace('/auth.html?role=worker');
            }
        });

        const poll=setInterval(
            ()=>void refresh(),
            CONSTANTS.WORKER_BOOKING_POLL_INTERVAL_MS
        );

        function tick(){
            const date=new Date();

            setNow(date.getTime());

            setClock(
                date.toLocaleTimeString('en-IN',{
                    timeZone:'Asia/Kolkata',
                    hour:'2-digit',
                    minute:'2-digit',
                    second:'2-digit',
                    hour12:true
                }).toUpperCase()
            );
        }

        tick();
        const ticker=setInterval(tick,1000);

        function recover(){
            if(!document.hidden)void refresh();
        }

        function resize(){
            const small=window.innerWidth<=1023;
            setMobile(small);
            if(!small)setMenu(false);
        }

        resize();

        window.addEventListener('resize',resize);
        window.addEventListener('focus',recover);
        window.addEventListener('online',recover);
        document.addEventListener('visibilitychange',recover);

        return ()=>{
            active=false;
            refreshRef.current=async()=>{};

            clearInterval(poll);
            clearInterval(ticker);

            listener.data.subscription.unsubscribe();

            if(channel)void sb.removeChannel(channel);

            window.removeEventListener('resize',resize);
            window.removeEventListener('focus',recover);
            window.removeEventListener('online',recover);
            document.removeEventListener('visibilitychange',recover);
        };
    },[]);

    useEffect(()=>{
        function escape(e:KeyboardEvent){
            if(e.key==='Escape'){
                setModal('');
                setMenu(false);
            }
        }

        window.addEventListener('keydown',escape);
        return ()=>window.removeEventListener('keydown',escape);
    },[]);

    async function logout(){
        if(leaving.current)return;
        actions.pause();
        leaving.current=true;

        try{
            const sb=getBrowserClient();

            try{
                await sb.rpc('record_worker_session_activity',{
                    p_event_type:'logout'
                });
            }catch{}

            const result=await sb.auth.signOut();

            if(result.error)throw result.error;

            for(const key of [
                'qf_user','qf_role','qf_bookings_cache'
            ])sessionStorage.removeItem(key);

            window.location.replace(
                '/auth.html?role=worker&form=login'
            );

        }catch{
            leaving.current=false;
            actions.resume();
            setError('Could not log out. Please retry.');
            setModal('');
        }
    }

    const actions=useWorkerActions(
        snapshot,
        now,
        ()=>refreshRef.current(),
        setTab
    );

    const currentEmergency=emergencyHours(new Date(now||Date.now()));
    const currentEffective=!!snapshot&&effectiveAvailability(snapshot.worker,currentEmergency);
    const flow=useWorkerQuotations(snapshot,currentEffective,currentEmergency,actions.busy||!!actions.dialog||leaving.current,()=>leaving.current,()=>refreshRef.current(),actions.notify);
    const awards=useWorkerAchievements(snapshot,actions.busy||!!actions.dialog||flow.busy||!!flow.selected||!!modal||leaveOpen||leaving.current,()=>refreshRef.current());
    useWorkerSounds(snapshot,actions.toast,leaving.current,ids=>{
        if(currentEffective)
            setRequestNotice(old=>[...new Set([...old,...ids])]);
    });

    useEffect(()=>{
        if(!currentEffective)setRequestNotice([]);
    },[currentEffective]);

    useEffect(()=>{
        const availableIds=new Set(snapshot?.requests.map(r=>r.id)||[]);

        setRequestNotice(old=>{
            const next=old.filter(id=>availableIds.has(id));
            return next.length===old.length?old:next;
        });
    },[snapshot]);

    if(!snapshot)return <div role="status"
        style={{
            position:'fixed',
            inset:0,
            display:'flex',
            alignItems:'center',
            justifyContent:'center',
            flexDirection:'column',
            gap:12,
            background:'var(--bg)',
            color:'var(--text2)'
        }}>
        <p>{qfSvgText((error||'Checking access…'))}</p>

        {qfSvgText((error&&
            <button id="qfAccessRetry"
                onClick={()=>window.location.reload()}>
                Retry
            </button>))}
    </div>;

    const w=snapshot.worker;
    const s=snapshot.stats;
    const jobs=snapshot.bookings;
    const quotes=snapshot.quotes;
    const pricing=snapshot.pricing;
    const standing=snapshot.standing;

    const emergency=emergencyHours(new Date(now||Date.now()));
    const effective=effectiveAvailability(w,emergency);
    const normalOnline=!emergency&&effective;
    const emergencyOnline=emergency&&effective;

    const requests=effective?
        snapshot.requests.filter(r=>
            Boolean(r.is_emergency)===emergency&&
            Date.parse(r.expires_at)>(now||Date.now())
        ):[];

    const noticeCount=requestNotice.filter(id=>requests.some(r=>r.id===id)).length;

    const byTab=(value:Tab)=>jobsByTab(
        value,jobs,snapshot.available.filter(b=>!actions.dismissed.includes(String(b.id)))
    );

    const qualified=Number(s.accepted_jobs??0)>=
        CONFIG.RELIABILITY_MIN_ACCEPTED_JOBS;

    const rel=s.reliability_score==null?null:
        qualified?Number(s.reliability_score):0;

    const comp=Math.round(Number(s.completion_rate??0)*100);
    const activity=Number(s.activity_score??0);
    const score=qualified?Number(s.worker_score??0):0;
    const cancelled=Number(s.cancelled_jobs??0);

    const rankClass=score===0?'rank-new':
        score>=80?'rank-gold':
        score>=50?'rank-silver':'rank-bronze';

    const rankLabel=score===0?'— Unranked':
        score>=80?'🥇 Gold Professional':
        score>=50?'🥈 Silver Professional':
        '🥉 Bronze Professional';

    const reliabilityClass=rel===null?'rel-needs':
        !qualified?'rel-new':
        rel>=90?'rel-excellent':
        rel>=70?'rel-good':'rel-needs';

    const reliabilityLabel=rel===null?'Reliability: —':
        !qualified?'✦ New Professional':
        rel>=90?'🟢 Excellent Reliability':
        rel>=70?'🟡 Good Reliability':
        '🔴 Needs Improvement';

    const accepted=jobs.filter(
        b=>['Accepted','Arrived','Completed'].includes(b.status)
    ).length;

    const rejected=jobs.filter(
        b=>b.status==='Rejected'||b.w_status==='Rejected'
    ).length;

    const earnings=earningsSummary(jobs,getIST());

    const violations=Number(standing?.active_violations??0);

    const standingVisible=Boolean(standing&&(
        w.emergency_available||
        standing.emergency_revoked||
        violations>0
    ));

    const standingLabel=standing?.emergency_revoked?'Revoked':
        standing?.currently_banned&&violations>=2?'Suspended':
        violations>=3?'Final Warning':
        violations===2?'Second Violation':
        violations===1?'Warning':'Good Standing';

    const standingTone=standing?.emergency_revoked||
        standing?.currently_banned||violations>=3?
        'danger':violations>0?'warning':'good';

    return <>


<a className="qf-skip-link" href="#main">Skip to main content</a>



<nav>
  <div className="navi">
    <button className="hbg" onClick={()=>setMenu(v=>!v)} aria-label="Open menu" aria-expanded={menu} aria-controls="navRight"><span></span><span></span><span></span></button>
    <a className="logo" href="#">
      <div className="lmark">Q</div>
      <span className="ltxt">Quick<span>Fix</span> <small className="logo-role">PROFESSIONAL</small></span>
    </a>
    <div className={"nav-overlay"+(menu?" on":"")} id="navOverlay" onClick={()=>setMenu(v=>!v)}></div>
    <div className={"nav-right"+(menu?" open":"")} id="navRight" inert={mobile&&!menu}>
      <svg width="0" height="0" style={{position:"absolute"}} aria-hidden="true" focusable="false">
        <defs>
          <symbol id="i-wrench" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></symbol>
          <symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></symbol>
          <symbol id="i-trophy" viewBox="0 0 24 24"><path d="M8 4.5h8v5a4 4 0 0 1-8 0v-5Z"/><path d="M8 6.5H5v1.5a3 3 0 0 0 3 3M16 6.5h3v1.5a3 3 0 0 1-3 3"/><path d="M12 13.5V17M10 17h4M8.5 20h7"/></symbol>
          <symbol id="i-cal" viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 3v3M16 3v3"/></symbol>
          <symbol id="i-out" viewBox="0 0 24 24"><path d="M9 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H9"/><path d="M16 8l4 4-4 4M20 12H9.5"/></symbol>
          <symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
          <symbol id="i-alert" viewBox="0 0 24 24"><path d="M12 3.5 2.5 20h19L12 3.5Z"/><path d="M12 10v4.5M12 17.5v.01"/></symbol>
          <symbol id="i-star" viewBox="0 0 24 24"><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8L12 3.5Z"/></symbol>
          <symbol id="i-flame" viewBox="0 0 24 24"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></symbol>
          <symbol id="i-gift" viewBox="0 0 24 24"><rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V20h14v-7.5M12 8.5V20"/><path d="M12 8.5C10 8.5 8 8 8 6.2 8 4.9 9 4 10.2 4 11.5 4 12 6 12 8.5Zm0 0c2 0 4-.5 4-2.3C16 4.9 15 4 13.8 4 12.5 4 12 6 12 8.5Z"/></symbol>
          <symbol id="i-wallet" viewBox="0 0 24 24"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><path d="M4 7.5V17a2 2 0 0 0 2 2h12.5a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 18.5 8H6.5A2.5 2.5 0 0 1 4 7.5Z"/><circle cx="16" cy="13.5" r="1"/></symbol>
          <symbol id="i-chart" viewBox="0 0 24 24"><path d="M4 20h16"/><path d="M7 20v-7M12 20V6M17 20v-10"/></symbol>
          <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></symbol>
          <symbol id="i-call" viewBox="0 0 24 24"><path d="M5 4.5h3.5l1.6 4-2.2 1.4a11 11 0 0 0 5.2 5.2l1.4-2.2 4 1.6V18a2 2 0 0 1-2 2A15 15 0 0 1 3 6.5a2 2 0 0 1 2-2Z"/></symbol>
          <symbol id="i-building" viewBox="0 0 24 24"><rect x="5" y="3.5" width="9" height="17" rx="1.5"/><path d="M14 9.5h3.5A1.5 1.5 0 0 1 19 11v9.5M9 8h1M9 12h1M9 16h1M3.5 20.5h17"/></symbol>
          <symbol id="i-bell" viewBox="0 0 24 24"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15L6 16.5Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></symbol>
          <symbol id="i-car" viewBox="0 0 24 24"><path d="M4 17h16v-4l-1.9-5.2a2 2 0 0 0-1.9-1.3H7.8a2 2 0 0 0-1.9 1.3L4 13v4Z"/><path d="M5.5 17v2.5M18.5 17v2.5M4 13h16M7.5 15h.01M16.5 15h.01"/></symbol>
          <symbol id="i-check-c" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.3 2.5 2.5 4.5-5"/></symbol>
          <symbol id="i-x-c" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/></symbol>
          <symbol id="i-hourglass" viewBox="0 0 24 24"><path d="M7 3.5h10M7 20.5h10M8 3.5v3.5a4 4 0 0 0 1.6 3.2L12 12l-2.4 1.8A4 4 0 0 0 8 17v3.5M16 3.5v3.5a4 4 0 0 1-1.6 3.2L12 12l2.4 1.8A4 4 0 0 1 16 17v3.5"/></symbol>
          <symbol id="i-camera" viewBox="0 0 24 24"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.2-2h5.6L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-9Z"/><circle cx="12" cy="13" r="3.5"/></symbol>
          <symbol id="i-chat" viewBox="0 0 24 24"><path d="M5 4.5h14A1.5 1.5 0 0 1 20.5 6v9a1.5 1.5 0 0 1-1.5 1.5h-8L7 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V6A1.5 1.5 0 0 1 5 4.5Z"/></symbol>
          <symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></symbol>
          <symbol id="i-inbox" viewBox="0 0 24 24"><path d="M3.5 13.5 6 5.5h12l2.5 8v5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-5Z"/><path d="M3.5 13.5h5l1 2.5h5l1-2.5h5"/></symbol>
          <symbol id="i-moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></symbol>
        </defs>
      </svg>
      <div className="nav-profile">
        <div className="nav-av"><svg className="ic" aria-hidden="true"><use href="#i-wrench"/></svg></div>
        <div className="nav-who">
          <div className="nav-name" id="navName">{qfSvgText((w.name||"—"))}</div>
          <div className="nav-role">Professional</div>
        </div>
        <button className="nav-close" onClick={()=>setMenu(v=>!v)} aria-label="Close menu"><svg className="ic" aria-hidden="true"><use href="#i-x"/></svg></button>
      </div>
      <button type="button" className="nl" id="qfRequestsNav" aria-current={requestsOpen?"page":undefined} onClick={()=>{setMenu(false);setModal("");setLeaveOpen(false);showRequests(true)}}><svg className="ic" aria-hidden="true"><use href="#i-inbox"/></svg>Service Requests <span className="tab-count" id="cntQuotationRequests">{qfSvgText((requests.length))}</span></button>
      <button className="nl" onClick={()=>window.location.assign("/professional/profile")}><svg className="ic" aria-hidden="true"><use href="#i-user"/></svg>My Profile</button>
      <button className="nl" onClick={()=>{setMenu(false);setModal("achievements")}}><svg className="ic" aria-hidden="true"><use href="#i-trophy"/></svg>Achievements</button>
      <button className="nl" onClick={()=>{setMenu(false);setMonth(new Date());setSelected(dateKey(new Date()));setModal("calendar")}}><svg className="ic" aria-hidden="true"><use href="#i-cal"/></svg>Calendar</button>
      <button type="button" className="nl" id="qfLeaveNav" aria-haspopup="dialog" aria-expanded={leaveOpen} onClick={()=>{setMenu(false);setModal("");setLeaveOpen(true)}}><svg className="ic" aria-hidden="true"><use href="#i-cal"/></svg>Leave Management</button>
      <button className="nl nl-signout" onClick={()=>{setMenu(false);setModal("logout")}}><svg className="ic" aria-hidden="true"><use href="#i-out"/></svg>Logout</button>
    </div>
    <div className="nav-tools">
      <ThemeToggle className="qf-theme-btn theme-toggle"/>
      <div className="clock" id="istClock"><div className="cdot"></div><span className="ctm" id="istTime">{qfSvgText((clock))}</span><span className="ctz">IST</span></div>
    </div>
  </div>
</nav>

<main className={'wrap'+(requestsOpen?' qf-requests-active':'')}
      id="main" tabIndex={-1}>



  <div className="profile-card">
    <div className="pc-av"><svg className="ic" aria-hidden="true"><use href="#i-wrench"/></svg></div>
    <div className="pc-info">
      <div className="pc-name" id="pcName">{qfSvgText((w.name||"—"))}</div>
      <div className="pc-meta">
        <span className="pc-skill" id="pcSkill">{qfSvgText((w.skill||"—"))}</span>
        <span className="pc-radius" id="pcPhone">{<><svg className="ic" aria-hidden="true"><use href="#i-call"/></svg>{qfSvgText((w.phone||"N/A"))}</>}</span>
        <span className="pc-radius" id="pcRadius">{qfSvgText((w.radius!=null?<><svg className="ic" aria-hidden="true"><use href="#i-pin"/></svg>{qfSvgText((w.radius))} km radius</>:null))}</span>
        <span className="pc-radius" id="pcArea">{qfSvgText((w.area?<><svg className="ic" aria-hidden="true"><use href="#i-building"/></svg>{qfSvgText((w.area))}</>:null))}</span>
      </div>
    </div>

    <button type="button"
            id="emergencyStanding"
            className="emergency-standing"
            onClick={()=>setModal("standing")} hidden={!standingVisible} data-tone={standingTone}>
      <span className="emergency-standing-label">
        Emergency Standing
      </span>
      <strong id="emergencyStandingText">{qfSvgText((standingLabel+" ›"))}</strong>
    </button>

    <div className="pc-toggles">
      <div className="avail-wrap">
        <span className="avail-lbl"><svg className="ic" aria-hidden="true"><use href="#i-alert"/></svg>Emergency</span>
        <label className="emerg-toggle">
          <input type="checkbox" id="emergToggle" checked={emergencyOnline} disabled={actions.busy||!emergency||!actions.emergencyEligible} onChange={e=>void actions.toggle(true,e.currentTarget.checked)}/>
          <div className="emerg-track"><div className="emerg-knob"></div></div>
        </label>
      </div>
      <div className="avail-wrap">
        <span className="avail-lbl">Status</span>
        <label className="avail-toggle">
          <input type="checkbox" id="availToggle" checked={normalOnline} disabled={actions.busy||emergency||!actions.accountEligible} onChange={e=>void actions.toggle(false,e.currentTarget.checked)}/>
          <div className="avail-track"><div className="avail-knob"></div></div>
        </label>
        <span className={"avail-status "+(normalOnline?"on":"off")} id="availStatusTxt">{qfSvgText((normalOnline?"Online":"Offline"))}</span>
      </div>
    </div>
    <div className="pc-stats">
      <div className="pc-stat"><strong id="statRating">{qfSvgText((s.rating==null?"0.0":Number(s.rating).toFixed(1)))}</strong><span><svg className="ic" aria-hidden="true"><use href="#i-star"/></svg>Rating</span></div>
      <div className="pc-stat"><strong id="statTotalJobs">{qfSvgText((jobs.filter(b=>["Accepted","Arrived","Completed","Cancelled"].includes(b.status)).length))}</strong><span>Total Jobs</span></div>
      <div className="pc-stat"><strong id="statEarnings">{qfSvgText((money(s.total_earnings)))}</strong><span>Earnings</span></div>
      <div className="pc-stat"><strong id="statStreak">{qfSvgText((w.positive_streak??0))}</strong><span><svg className="ic" aria-hidden="true"><use href="#i-flame"/></svg>Positive Streak</span></div>
      <div className="pc-stat"><strong id="statBonus">{qfSvgText((money(w.bonus_balance)))}</strong><span><svg className="ic" aria-hidden="true"><use href="#i-gift"/></svg>Bonus Earned</span></div>
    </div>
  </div>


  <div className="perf-grid">
    <div className="perf-card"><strong id="pAccepted">{qfSvgText((s.accepted_jobs??0))}</strong><span>Accepted Jobs</span></div>
    <div className="perf-card good"><strong id="pCompleted">{qfSvgText((s.completed_jobs??0))}</strong><span>Completed Jobs</span></div>
    <div className="perf-card bad"><strong id="pCancelled">{qfSvgText((s.cancelled_jobs??0))}</strong><span>Cancelled Jobs</span></div>
    <div className="perf-card bad"><strong id="pNoShow">{qfSvgText((s.no_show_count??0))}</strong><span>No-Show Count</span></div>
    <div className={"perf-card"+grade(rel)} id="pReliabilityCard"><strong id="pReliability">{qfSvgText((rel===null?"—":rel.toFixed(0)))}</strong><span>Reliability Score</span></div>
    <div className={"perf-card"+grade(comp)} id="pCompletionCard"><strong id="pCompletion">{qfSvgText((comp+"%"))}</strong><span>Completion Rate</span></div>
    <div className={"perf-card"+grade(activity)} id="pActivityCard"><strong id="pActivity">{qfSvgText((activity))}</strong><span>Activity Score</span></div>
    <div className={"perf-card"+grade(score)} id="pWorkerScoreCard"><strong id="pWorkerScore">{qfSvgText((score))}</strong><span>Professional Score</span></div>
  </div>


  <div className="worker-status-row">
    <span id="workerRankBadge" className={"rank-badge "+rankClass}>{qfSvgText((rankLabel))}</span>
    <span id="reliabilityPill" className={"rel-pill "+reliabilityClass}>{qfSvgText((reliabilityLabel))}</span>
  </div>


  <QfPhase5WorkerNotices key={w.id} workerId={w.id}/>
  <QfWarrantyPanel key={'warranty-'+w.id} role="worker" userId={w.id}/>
  <div id="cancelWarnBanner" className={"cancel-warn-banner "+(cancelled>3?"cancel-warn-severe":"cancel-warn-mild")} style={{display:cancelled?"flex":"none"}}>{qfSvgText((cancelled>3?"🚫 Too many cancellations may affect future bookings.":"⚠ Frequent cancellations reduce your reliability score."))}</div>


  <div className="section-hdr"><svg className="ic" aria-hidden="true"><use href="#i-wallet"/></svg>Earnings</div>
  <div className="earn-grid">
    <div className="earn-card"><strong id="earnToday">{qfSvgText((money(earnings.today)))}</strong><span>Today</span></div>
    <div className="earn-card"><strong id="earnWeek">{qfSvgText((money(earnings.week)))}</strong><span>This Week</span></div>
    <div className="earn-card"><strong id="earnMonth">{qfSvgText((money(earnings.month)))}</strong><span>This Month</span></div>
  </div>


  <div className="section-hdr"><svg className="ic" aria-hidden="true"><use href="#i-chart"/></svg>Acceptance Rate</div>
  <div className="accept-row">
    <div className="accept-card"><strong id="arAccepted">{qfSvgText((accepted))}</strong><span>Accepted Jobs</span></div>
    <div className="accept-card"><strong id="arRejected">{qfSvgText((rejected))}</strong><span>Rejected Jobs</span></div>
    <div className="accept-card"><strong id="arRate" className="accept-rate-val">{qfSvgText((accepted+rejected?Math.round(100*accepted/(accepted+rejected))+"%":"N/A"))}</strong><span>Acceptance Rate</span></div>
  </div>


  <div className="section-hdr"><svg className="ic" aria-hidden="true"><use href="#i-cal"/></svg>Upcoming Bookings</div>
  <div className="timeline-wrap" id="bookingTimeline">
    <Timeline jobs={jobs}/>
  </div>


  <div className={"offline-banner"+(!effective?" show":"")} id="offlineBanner">
    <div className="obi"><svg className="ic" aria-hidden="true"><use href="#i-moon"/></svg></div>
    <h3>You're currently Offline</h3>
    <p>Go online to start receiving job requests in your area.</p>
  </div>




  <div className="tabs">
    <button className={"tab"+(tab==="pending"?" on":"")} data-tab="pending" onClick={()=>setTab("pending")}><svg className="ic" aria-hidden="true"><use href="#i-bell"/></svg><span className="tab-lbl">Pending</span> <span className="tab-count" id="cntPending">{qfSvgText((byTab("pending").length))}</span></button>
    <button className={"tab"+(tab==="accepted"?" on":"")} data-tab="accepted" onClick={()=>setTab("accepted")}><svg className="ic" aria-hidden="true"><use href="#i-car"/></svg><span className="tab-lbl">Accepted</span> <span className="tab-count" id="cntAccepted">{qfSvgText((byTab("accepted").length))}</span></button>
    <button className={"tab"+(tab==="arrived"?" on":"")} data-tab="arrived" onClick={()=>setTab("arrived")}><svg className="ic" aria-hidden="true"><use href="#i-pin"/></svg><span className="tab-lbl">Arrived</span> <span className="tab-count" id="cntArrived">{qfSvgText((byTab("arrived").length))}</span></button>
    <button className={"tab"+(tab==="completed"?" on":"")} data-tab="completed" onClick={()=>setTab("completed")}><svg className="ic" aria-hidden="true"><use href="#i-check-c"/></svg><span className="tab-lbl">Completed</span> <span className="tab-count" id="cntCompleted">{qfSvgText((byTab("completed").length))}</span></button>
    <button className={"tab"+(tab==="cancelled"?" on":"")} data-tab="cancelled" onClick={()=>setTab("cancelled")}><svg className="ic" aria-hidden="true"><use href="#i-x-c"/></svg><span className="tab-lbl">Cancelled</span> <span className="tab-count" id="cntCancelled">{qfSvgText((byTab("cancelled").length))}</span></button>
  </div>

  <section id="quotationRequestsSection" className="quote-req-section" hidden={!requestsOpen}>
    <button type="button" className="qf-requests-back" onClick={()=>showRequests(false)}>&larr; Back to Dashboard</button>
    <div className="sec-hdr">
      <div>
        <div className="sec-title">
          <svg className="ic" aria-hidden="true"><use href="#i-inbox"/></svg>Incoming Service Requests
        </div>
        <div className="sec-sub">
          Review customer problems and submit your quotations.
        </div>
      </div>
    </div>

    <div className="qf-rq-tabs">
      {[['all','All'],['alert','Needs reply'],['wait','Waiting'],['good','Agreed']].map(([f,label])=>
        <button type="button" key={f} data-f={f} onClick={e=>{const s=e.currentTarget.closest('section');if(s)s.dataset.filter=f}}>{label}</button>)}
    </div>
    <p className="qf-rq-none">No requests in this tab.</p>
    <div className="job-grid" id="quotationRequestGrid"><RequestList key={requestsOpen?'requests-open':'requests-closed'} requests={requests} quotes={quotes} effective={effective} emergency={emergency} pricing={pricing} flow={flow}/></div></section>
  <div className="sec-hdr">
    <div>
      <div className="sec-title" id="secTitle">{qfSvgText((tabMeta[tab][0]))}</div>
      <div className="sec-sub" id="secSub">{qfSvgText((tabMeta[tab][1]))}</div>
    </div>
  </div>

  <div className="job-grid" id="jobGrid"><JobList jobs={byTab(tab)} tab={tab} pricing={pricing} actions={actions} workerId={w.id}/></div></main>

  {leaveOpen&&
    <WorkerLeavePage
      key={w.id}
      uid={w.id}
      close={()=>{
        setLeaveOpen(false);
        requestAnimationFrame(()=>{
          document.getElementById('main')?.focus({
            preventScroll:true
          });
        });
      }}
    />
  }

    {noticeCount>0&&
        <section className="qf-request-notice"
            aria-label="Service request notification">

            <div className="qf-request-notice-head">
                <svg className="ic" aria-hidden="true">
                    <use href="#i-bell"/>
                </svg>
                New Quotation Activity
            </div>

            <p role="status" aria-live="polite">
                {noticeCount===1
                    ?'A service request has new activity.'
                    :noticeCount+' service requests have new activity.'}
            </p>

            <div className="qf-request-notice-actions">
                <button type="button"
                    className="jbtn jbtn-arrive"
                    onClick={()=>{
                        const section=document.getElementById('quotationRequestsSection');
                        if(section)section.dataset.filter='all';

                        setMenu(false);
                        setModal('');
                        setLeaveOpen(false);
                        showRequests(true);
                    }}>
                    View Requests
                </button>

                <button type="button"
                    className="jbtn qf-request-notice-dismiss"
                    onClick={()=>setRequestNotice([])}>
                    Dismiss
                </button>
            </div>
        </section>
    }

    <WorkerActionDialogs actions={actions}/>
    <NegotiationDialog flow={flow} requests={requests} skill={w.skill}/>
    {qfSvgText((!leaveOpen&&awards.unlocked&&<UnlockDialog row={awards.unlocked} close={awards.dismiss}/>))}

    {qfSvgText((error&&<div role="alert" className="job-notes">
        {qfSvgText((error))}
    </div>))}


    {qfSvgText((modal==='calendar'&&
        <Calendar
            jobs={jobs}
            month={month}
            selected={selected}
            setMonth={setMonth}
            setSelected={setSelected}
            close={()=>setModal('')}
        />))}

    {qfSvgText((modal==='achievements'&&<AchievementsDialog stats={awards.stats} earned={awards.earned} close={()=>setModal('')}/>))}

    {qfSvgText((modal==='standing'&&standing&&
        <div className="modal-bg on"
            onClick={e=>{
                if(e.currentTarget===e.target)setModal('')
            }}>
            <div className="modal" role="dialog"
                aria-modal="true" aria-label="Emergency Standing">
                <div className="es-dialog-header">
                    <h3>Emergency Standing</h3>
                    <button className="es-close"
                        aria-label="Close"
                        onClick={()=>setModal('')}>×</button>
                </div>

                <WorkerObservation key={w.id} uid={w.id}/>
                <div className="es-detail-row">
                    <span>Active violations</span>
                    <strong>{qfSvgText((violations))} / 4</strong>
                </div>

                <div className="es-detail-row">
                    <span>Clean shifts</span>
                    <strong>
                        {qfSvgText((standing.clean_shifts??0))} / {qfSvgText((standing.reset_target??30))}
                    </strong>
                </div>

                <div className="es-detail-row">
                    <span>Action on next violation</span>
                    <strong>{
                        qfSvgText((({
                            none:'Not applicable',
                            warning:'Warning',
                            ban_12h:'12-hour suspension',
                            ban_72h_final_warning:'72-hour suspension and final warning',
                            emergency_revoked:'Emergency eligibility revoked'
                        } as Record<string,string>)[standing.next_action||'']||'—'))
                    }</strong>
                </div>

                {qfSvgText((standing.currently_banned&&standing.banned_until&&
                    <div className="es-detail-row">
                        <span>Account suspension ends</span>
                        <strong>{
                            qfSvgText((new Date(standing.banned_until)
                                .toLocaleString('en-IN',{
                                    timeZone:'Asia/Kolkata'
                                })))
                        } IST</strong>
                    </div>))}
            </div>
        </div>))}

    {qfSvgText((modal==='logout'&&
        <div className="qfd-bg" style={{display:'flex'}}
            onClick={e=>{
                if(e.currentTarget===e.target)setModal('')
            }}>
            <div className="qfd" role="dialog"
                aria-modal="true" aria-label="Confirm Logout">

                <div className="qfd-ico">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="12" cy="12" r="8.5"/>
                        <path d="M9.7 9.5a2.4 2.4 0 1 1 3.4 2.2c-.7.4-1.1.9-1.1 1.6M12 16.5v.01"/>
                    </svg>
                </div>

                <h3>Confirm Logout</h3>
                <p>Are you sure you want to log out?</p>

                <div className="qfd-acts">
                    <button className="qfd-btn qfd-cancel"
                        onClick={()=>setModal('')}>Cancel</button>
                    <button className="qfd-btn qfd-ok"
                        onClick={()=>void logout()}>Logout</button>
                </div>
            </div>
        </div>))}
    </>;
}

/* QuickFix Phase 5 - professional disciplinary notices */
type QfPhase5WorkerNotice={
 id:string;
 notice_type:string;
 message:string;
 suspension_until:string|null;
 created_at:string;
};

function QfPhase5WorkerNotices({workerId}:{workerId:string}){
 const [notices,setNotices]=useState<QfPhase5WorkerNotice[]>([]);
 const [pending,setPending]=useState<string[]>([]);
 const [error,setError]=useState('');
 const acknowledged=useRef(new Set<string>());

 useEffect(()=>{
   let current=true;
   let loading=false;

   async function load(){
     if(loading)return;
     loading=true;

     try{
       const {data,error}=await getBrowserClient()
         .from('qf_worker_job_watch_notices')
         .select('id,notice_type,message,suspension_until,created_at')
         .eq('worker_id',workerId)
         .is('acknowledged_at',null)
         .order('created_at',{ascending:false})
         .limit(20);

       if(error)throw error;

       if(current){
         setNotices((data||[]).filter(n=>!acknowledged.current.has(n.id)));
         setError('');
       }
     }catch(e){
       if(current)console.warn('Job Watch notices:',e);
     }finally{
       loading=false;
     }
   }

   void load();
   const timer=window.setInterval(()=>void load(),30000);

   return()=>{
     current=false;
     window.clearInterval(timer);
   };
 },[workerId]);

 async function acknowledge(id:string){
   if(pending.includes(id))return;

   setPending(v=>[...v,id]);
   setError('');

   try{
     const {data,error}=await getBrowserClient().rpc('qf_acknowledge_job_watch_notice',{
       p_notice_id:id
     });

     if(error)throw error;
     if(data?.success===false)throw Error(data.message||'Acknowledgement failed.');

     acknowledged.current.add(id);
     setNotices(v=>v.filter(n=>n.id!==id));
   }catch(e){
     setError(e&&typeof e==='object'&&'message' in e
       ?String(e.message):'Could not acknowledge notice.');
   }finally{
     setPending(v=>v.filter(x=>x!==id));
   }
 }

 if(!notices.length)return null;

 return <section aria-label="Professional notices">
   {notices.map(n=><div key={n.id}
     className="cancel-warn-banner cancel-warn-severe"
     style={{display:'flex',flexWrap:'wrap'}}>

     <span>
       {n.notice_type==='suspension'?'Suspension: ':'Warning: '}
       {n.message}
       {n.suspension_until?' Until '+new Date(n.suspension_until).toLocaleString('en-IN'):''}
     </span>

     <button type="button" className="mbtn-secondary"
       disabled={pending.includes(n.id)}
       onClick={()=>void acknowledge(n.id)}>
       {pending.includes(n.id)?'Saving...':'Acknowledge'}
     </button>
   </div>)}
   {error&&<p role="alert">{error}</p>}
 </section>;
}
