
'use client';
import { qfSvgText } from "@/lib/original-svg-icons";


import {useEffect,useRef,useState} from 'react';
import {ThemeToggle} from '../theme-provider';
import {getBrowserClient} from '../../lib/supabase';
import {resolveRole} from '../../lib/auth';
import {dashboardPath} from '../../lib/routes';
import {getIST,qfAuthPhoneValid} from '../../lib/utils';
import {CONFIG} from '../../lib/config';
import {CONSTANTS} from '../../lib/constants';

type Worker={
    id:string;
    name?:string;
    phone?:string;
    skill?:string;
    exp?:string|number;
    area?:string;
    radius?:number;
    lat?:number;
    lng?:number;
    verification_status?:string;
    banned_until?:string|null;
    is_available?:boolean;
    emergency_available?:boolean;
    emergency_online?:boolean;
    emergency_revoked?:boolean;
};

type Stats={
    rating?:number|null;
    accepted_jobs?:number;
    completed_jobs?:number;
    cancelled_jobs?:number;
    no_show_count?:number;
    total_earnings?:number;
    reliability_score?:number|null;
    completion_rate?:number|null;
    activity_score?:number|null;
    worker_score?:number|null;
};

type Job={
    id:string;
    service?:string;
    worker_earning?:number;
    scheduled_date?:string;
    created_at?:string;
};

type Badge={
    achievement_id:string;
    category:string;
    name:string;
    description:string;
    unlocked_at:string;
};

type Tag={tag:string;count:number};
type Area={id:string|number;name:string;lat:number;lng:number};

type Draft={
    eName:string;
    ePhone:string;
    eSkill:string;
    eExperience:string;
    eArea:string;
    eRadius:string;
};

const emptyDraft:Draft={
    eName:'',
    ePhone:'',
    eSkill:'',
    eExperience:'',
    eArea:'',
    eRadius:''
};

const labels:Record<string,string>={
    well_mannered:'😊 Well-mannered',
    punctual:'⏰ Punctual',
    professional:'💼 Professional',
    well_spoken:'🗣️ Well-spoken',
    skilled:'🛠️ Skilled work',
    clean_work:'✨ Clean & tidy',
    good_value:'💰 Good value',
    friendly:'🤝 Friendly'
};

const icons:Record<string,string>={
    'job-1':'🥇','job-10':'🏅','job-25':'🥈',
    'job-50':'🥇','job-100':'🏆',
    'rate-5first':'⭐','rate-45':'🌟',
    'rate-48':'💫','rate-50':'✨',
    'rel-90':'🛡','rel-95':'🔰','rel-100':'💎',
    'act-25':'⚡','act-50':'🔥','act-75':'💪',
    'wsc-40':'🥉','wsc-60':'🥈',
    'wsc-80':'🥇','wsc-95':'💎'
};

const icon=(id:string)=>icons[id]||'🏅';

const money=(n:unknown)=>
    '₹'+Number(n??0).toLocaleString('en-IN');

const date=(d?:string)=>d?
    new Date(d).toLocaleDateString('en-IN',{
        day:'2-digit',
        month:'short',
        year:'numeric'
    }):'—';

const num=(n:number|null)=>
    n==null?'—':Number(n).toFixed(0);

const pct=(n:number|null)=>
    n==null?'—':Number(n).toFixed(0)+'%';

const experienceLabel=(value:unknown)=>{
    const exp=String(value??'').trim();
    return exp?(/^\d+(?:\.\d+)?$/.test(exp)?exp+(Number(exp)===1?' year':' years'):exp):'—';
};

const grade=(n:number|null)=>
    n==null?'':n>=75?' good':n>=50?' warn':' bad';

export default function WorkerProfile(){
    const [worker,setWorker]=useState<Worker|null>(null);
    const [stats,setStats]=useState<Stats>({});
    const [jobs,setJobs]=useState<Job[]>([]);
    const [badges,setBadges]=useState<Badge[]>([]);
    const [tags,setTags]=useState<Tag[]>([]);
    const [loaded,setLoaded]=useState(false);
    const [accessError,setAccessError]=useState('');
    const [editing,setEditing]=useState(false);
    const [draft,setDraft]=useState<Draft>(emptyDraft);
    const [invalid,setInvalid]=useState<string[]>([]);
    const [areas,setAreas]=useState<Area[]>([]);
    const [areaBusy,setAreaBusy]=useState(false);
    const [areaNote,setAreaNote]=useState('');
    const [busy,setBusy]=useState(false);
    const [menu,setMenu]=useState(false);
    const [mobile,setMobile]=useState(false);
    const [badgeOpen,setBadgeOpen]=useState(false);
    const [confirm,setConfirm]=useState(false);
    const [toast,setToast]=useState('');

    const saving=useRef(false);
    const loadingAreas=useRef(false);
    const signingOut=useRef(false);

    const toastTimer=useRef<
        ReturnType<typeof setTimeout>|null
    >(null);

    function notify(message:string){
        if(toastTimer.current!==null)
            clearTimeout(toastTimer.current);

        setToast(message);
        toastTimer.current=setTimeout(()=>setToast(''),3500);
    }

    useEffect(()=>{
        let active=true;
        let identity='';
        const sb=getBrowserClient();

        async function boot(){
            try{
                const {data:{session},error}=await sb.auth.getSession();

                if(!active)return;
                if(error)throw error;

                if(!session?.user){
                    window.location.replace('/auth.html?role=worker');
                    return;
                }

                const role=await resolveRole(session.user);

                if(!active)return;

                if(role!=='worker'){
                    window.location.replace(
                        role?dashboardPath(role):
                        '/auth.html?role=worker'
                    );
                    return;
                }

                identity=session.user.id;

                const result=await sb.from('workers')
                    .select('*')
                    .eq('id',identity)
                    .single();

                if(!active)return;
                if(result.error||!result.data)throw Error('Profile unavailable');

                const profile=result.data as Worker;

                if(profile.banned_until&&
                    Date.parse(profile.banned_until)>Date.now()){
                    window.location.replace('/worker-dashboard.html');
                    return;
                }

                const [bookingResult,statResult,badgeResult,tagResult]=
                    await Promise.all([
                        sb.from('bookings')
                            .select('id,status,worker_earning,service,created_at,scheduled_date,scheduled_time,review_rating')
                            .eq('worker_id',identity)
                            .eq('status','Completed')
                            .order('created_at',{ascending:false})
                            .limit(100),
                        sb.rpc('get_worker_stats',{
                            p_worker_id:identity
                        }),
                        sb.from('worker_achievements')
                            .select('*')
                            .eq('worker_id',identity),
                        sb.rpc('get_worker_positive_tags')
                    ]);

                if(!active)return;

                const verified=await sb.auth.getUser();

                if(!active)return;

                if(verified.error||verified.data.user?.id!==identity)
                    throw Error('Session verification failed');

                if(bookingResult.error||statResult.error||
                    badgeResult.error||tagResult.error){
                    throw Error('Profile information could not be loaded');
                }

                const s=Array.isArray(statResult.data)?
                    statResult.data[0]:statResult.data;

                setWorker(profile);
                setStats((s??{}) as Stats);
                setJobs((bookingResult.data??[]) as Job[]);
                setBadges((badgeResult.data??[]) as Badge[]);
                setTags(((tagResult.data??[]) as Tag[]).filter(
                    t=>Object.prototype.hasOwnProperty.call(labels,t.tag)
                ));

                sessionStorage.setItem('qf_role','worker');
                setLoaded(true);

            }catch{
                if(active){
                    setWorker(null);
                    setLoaded(false);
                    setAccessError('Could not load profile. Please retry.');
                }
            }
        }

        void boot();

        const listener=sb.auth.onAuthStateChange((event,session)=>{
            if(event==='SIGNED_OUT'||
                (identity&&session?.user.id!==identity)){
                setWorker(null);
                setLoaded(false);
                window.location.replace('/auth.html?role=worker');
            }
        });

        function resize(){
            const small=window.innerWidth<=1023;
            setMobile(small);
            if(!small)setMenu(false);
        }

        resize();
        window.addEventListener('resize',resize);

        return ()=>{
            active=false;
            listener.data.subscription.unsubscribe();
            window.removeEventListener('resize',resize);
            if(toastTimer.current!==null)
                clearTimeout(toastTimer.current);
        };
    },[]);

    useEffect(()=>{
        function key(event:KeyboardEvent){
            if(event.key==='Escape'){
                if(confirm)setConfirm(false);
                else if(badgeOpen)setBadgeOpen(false);
                else setMenu(false);
            }
        }

        window.addEventListener('keydown',key);
        return ()=>window.removeEventListener('keydown',key);
    },[confirm,badgeOpen]);

    const w:Worker=worker??{id:''};

    const names=(w.name||'').trim().split(/\s+/);
    const initials=(names[0]?.[0]||'')+(names[1]?.[0]||'')||'?';

    const ist=getIST();
    const minutes=ist.getHours()*60+ist.getMinutes();
    const emergency=minutes>=1230||minutes<510;

    const eligible=w.verification_status==='approved'&&
        !(w.banned_until&&Date.parse(w.banned_until)>Date.now());

    const online=eligible&&(
        emergency?
            w.emergency_revoked!==true&&
            w.emergency_available===true&&
            w.emergency_online===true&&
            CONSTANTS.isEmergencyServiceCategory(w.skill):
            w.is_available===true
    );

    const qualified=(stats.accepted_jobs??0)>=
        CONFIG.RELIABILITY_MIN_ACCEPTED_JOBS;

    const rel=stats.reliability_score==null?null:
        qualified?Number(stats.reliability_score):0;

    const comp=stats.completion_rate==null?null:
        Math.round(Number(stats.completion_rate)*100);

    const act=stats.activity_score==null?null:
        Number(stats.activity_score);

    const score=stats.worker_score==null?null:
        qualified?Number(stats.worker_score):0;

    const categories=new Map<string,Badge>();

    for(const badge of badges){
        const existing=categories.get(badge.category);

        if(!existing||Date.parse(badge.unlocked_at)>
            Date.parse(existing.unlocked_at)){
            categories.set(badge.category,badge);
        }
    }

    const top=[...categories.values()].slice(0,5);

    function fieldClass(base:string,id:string){
        return base+(invalid.includes(id)?' err':'');
    }

    function change(id:keyof Draft,value:string){
        setDraft(current=>({...current,[id]:value}));
        setInvalid(current=>current.filter(field=>field!==id));
    }

    async function loadAreas(){
        if(!worker||loadingAreas.current||saving.current)return;

        loadingAreas.current=true;
        setAreaBusy(true);
        setAreas([]);
        setAreaNote('Loading service areas…');

        try{
            const {data,error}=await getBrowserClient()
                .from('areas')
                .select('id,name,lat,lng')
                .order('name',{ascending:true})
                .abortSignal(AbortSignal.timeout(10000));

            if(error)throw error;

            const rows=(data??[]) as Area[];

            if(!rows.length){
                setAreaNote('No service areas are currently configured.');
                return;
            }

            setAreas(rows);

            const current=rows.find(a=>a.name===worker.area);

            setDraft(d=>({
                ...d,
                eArea:current?String(current.id):''
            }));

            setAreaNote(current?
                'Your selected area is used for nearby job matching.':
                'Select a valid service area before saving.');

        }catch{
            setAreaNote('Could not load service areas. Please retry.');
        }finally{
            loadingAreas.current=false;
            setAreaBusy(false);
        }
    }

    function start(){
        if(!worker||saving.current)return;

        setDraft({
            eName:worker.name||'',
            ePhone:worker.phone||'',
            eSkill:worker.skill||'',
            eExperience:String(worker.exp??''),
            eArea:'',
            eRadius:String(worker.radius??'')
        });

        setInvalid([]);
        setEditing(true);
        void loadAreas();
    }

    async function save(){
        if(!worker||!editing||saving.current||
            loadingAreas.current)return;

        const name=draft.eName.trim();
        const phone=draft.ePhone.trim();
        const skill=draft.eSkill;
        const experience=draft.eExperience.trim();

        const area=areas.find(
            a=>String(a.id)===draft.eArea
        );

        const radiusRaw=draft.eRadius.trim();
        const radius=radiusRaw?Number(radiusRaw):null;

        const errors:string[]=[];

        if(!name||name.length>80)errors.push('eName');
        if(!qfAuthPhoneValid(phone))errors.push('ePhone');
        if(!skill)errors.push('eSkill');
        if(!area)errors.push('eArea');

        if(experience&&
            experience!==String(worker.exp??'').trim()&&
            !/^\d+(\.\d+)?$/.test(experience)){
            errors.push('eExperience');
        }

        if(radius!==null&&(
            !Number.isInteger(radius)||radius<1||radius>100
        ))errors.push('eRadius');

        setInvalid(errors);

        if(errors.length||!area){
            notify('⚠️ Please fix the highlighted fields');
            return;
        }

        const updates:Partial<Worker>={
            name,
            phone,
            skill,
            area:area.name,
            lat:area.lat,
            lng:area.lng
        };

        if(experience)updates.exp=experience;
        if(radius!==null)updates.radius=radius;

        saving.current=true;
        setBusy(true);

        try{
            const sb=getBrowserClient();
            const verified=await sb.auth.getUser();

            if(verified.error||
                verified.data.user?.id!==worker.id){
                throw Error('Session changed');
            }

            const {data,error}=await sb.from('workers')
                .update(updates)
                .eq('id',worker.id)
                .select('id')
                .single();

            if(error||!data)
                throw Error('No profile was updated');

            setWorker({...worker,...updates});
            setEditing(false);
            setInvalid([]);
            notify('✅ Profile updated successfully');

        }catch{
            notify('⚠️ Could not confirm the profile update. Please retry.');
        }finally{
            saving.current=false;
            setBusy(false);
        }
    }

    async function logout(){
        if(signingOut.current)return;
        signingOut.current=true;
        setConfirm(false);

        try{
            const sb=getBrowserClient();

            try{
                await sb.rpc('record_worker_session_activity',{
                    p_event_type:'logout'
                });
            }catch{}

            const {error}=await sb.auth.signOut();

            if(error)throw error;

            for(const key of [
                'qf_user','qf_role','qf_bookings_cache'
            ])sessionStorage.removeItem(key);

            window.location.replace(
                '/auth.html?role=worker&form=login'
            );

        }catch{
            notify('Could not log out. Please retry.');
        }finally{
            signingOut.current=false;
        }
    }

    if(!worker)return (
        <div
            role="status"
            aria-live="polite"
            style={{
                position:'fixed',
                inset:0,
                display:'flex',
                alignItems:'center',
                justifyContent:'center',
                flexDirection:'column',
                gap:12,
                padding:24,
                background:'var(--bg)',
                color:'var(--text2)',
                textAlign:'center',
                fontSize:'.9rem'
            }}
        >
            <p>{qfSvgText((accessError||'Checking access…'))}</p>
            {qfSvgText((accessError&&
                <button
                    id="qfAccessRetry"
                    onClick={()=>window.location.reload()}
                >Retry</button>))
            }
        </div>
    );

    return <>

<a className="qf-skip-link" href="#main">Skip to main content</a>




<nav>
  <div className="navi">
    <button className="hbg" onClick={()=>setMenu(v=>!v)} aria-label="Open menu" aria-expanded={menu} aria-controls="navRight"><span></span><span></span><span></span></button>
    <a className="logo" href="/worker-dashboard.html">
      <div className="lmark">Q</div>
      <span className="ltxt">Quick<span>Fix</span> <small className="logo-role">PROFESSIONAL</small></span>
    </a>
    <ThemeToggle className="qf-theme-btn qf-theme-btn--end"/>
    <div className={"nav-overlay"+(menu?" on":"")} id="navOverlay" onClick={()=>setMenu(v=>!v)}></div>
    <div className={"nav-right"+(menu?" open":"")} id="navRight" inert={mobile&&!menu}>
      <svg width="0" height="0" style={{position:"absolute"}} aria-hidden="true" focusable="false">
        <defs>
          <symbol id="i-wrench" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></symbol>
          <symbol id="i-back" viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></symbol>
          <symbol id="i-out" viewBox="0 0 24 24"><path d="M9 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H9"/><path d="M16 8l4 4-4 4M20 12H9.5"/></symbol>
          <symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
        </defs>
      </svg>
      <a className="nav-back" href="/worker-dashboard.html"><svg className="ic" aria-hidden="true"><use href="#i-back"/></svg>Back to Dashboard</a>
      <div className="nav-profile">
        <div className="nav-av"><svg className="ic" aria-hidden="true"><use href="#i-wrench"/></svg></div>
        <div className="nav-who">
          <div className="nav-name" id="navName">{qfSvgText(((w.name)??"—"))}</div>
          <div className="nav-role">Professional</div>
        </div>
        <button className="nav-close" onClick={()=>setMenu(v=>!v)} aria-label="Close menu"><svg className="ic" aria-hidden="true"><use href="#i-x"/></svg></button>
      </div>
      <button className="nav-logout" onClick={()=>{setMenu(false);setConfirm(true)}}><svg className="ic" aria-hidden="true"><use href="#i-out"/></svg>Logout</button>
    </div>
  </div>
</nav>


<main className="wrap" id="main" tabIndex={-1}>

  
  <div className="loading-overlay qf-sk-profile" id="loadingState" style={{display:loaded?"none":undefined}}><div className="qf-sk-set qf-sk-grid" data-qf-skeleton role="status" aria-label="Loading professional profile and statistics"><div className="qf-sk-card" aria-hidden="true"><div className="qf-sk-head"><span className="qf-sk-avatar"></span><div><span className="qf-sk-line qf-sk-medium" aria-hidden="true"></span><span className="qf-sk-line qf-sk-short" aria-hidden="true"></span></div></div><span className="qf-sk-line " aria-hidden="true"></span><span className="qf-sk-line qf-sk-medium" aria-hidden="true"></span><div className="qf-sk-foot"><span className="qf-sk-line qf-sk-short" aria-hidden="true"></span><span className="qf-sk-line qf-sk-short" aria-hidden="true"></span></div></div><div className="qf-sk-card" aria-hidden="true"><div className="qf-sk-head"><span className="qf-sk-avatar"></span><div><span className="qf-sk-line qf-sk-medium" aria-hidden="true"></span><span className="qf-sk-line qf-sk-short" aria-hidden="true"></span></div></div><span className="qf-sk-line " aria-hidden="true"></span><span className="qf-sk-line qf-sk-medium" aria-hidden="true"></span><div className="qf-sk-foot"><span className="qf-sk-line qf-sk-short" aria-hidden="true"></span><span className="qf-sk-line qf-sk-short" aria-hidden="true"></span></div></div><div className="qf-sk-card" aria-hidden="true"><div className="qf-sk-head"><span className="qf-sk-avatar"></span><div><span className="qf-sk-line qf-sk-medium" aria-hidden="true"></span><span className="qf-sk-line qf-sk-short" aria-hidden="true"></span></div></div><span className="qf-sk-line " aria-hidden="true"></span><span className="qf-sk-line qf-sk-medium" aria-hidden="true"></span><div className="qf-sk-foot"><span className="qf-sk-line qf-sk-short" aria-hidden="true"></span><span className="qf-sk-line qf-sk-short" aria-hidden="true"></span></div></div></div></div>

  
  <div id="profileContent" style={{display:loaded?"block":"none"}}>

    
    <div className="profile-card">
      <div className="pc-top">
        <div className="pc-av">
          <span className="pc-av-initials" id="pcInitials">{(qfSvgText((initials)))}</span>
        </div>
        <div className="pc-info">
          <div className="pc-name" id="pcName">{qfSvgText(((w.name)??"—"))}</div>
          <div><span className="pc-skill-tag" id="pcSkill">{qfSvgText(((w.skill)??"—"))}</span></div>
          <div className="pc-meta-row">
            <span className="pc-meta-item" id="pcPhone" style={{display:w.phone?"inline-flex":"none"}}><svg className="qf-svg-icon" data-qf-icon="handset" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M6 3 3 5c0 9 7 16 16 16l2-3-5-4-3 3c-3-1-5-3-6-6l3-3Z"/></svg><span data-qf-raw-icon hidden aria-hidden="true">&#128222;</span> <span id="pcPhoneVal">{qfSvgText(((w.phone)??"—"))}</span></span>
            <span className="pc-meta-item" id="pcAreaWrap" style={{display:w.area?"inline-flex":"none"}}><svg className="qf-svg-icon" data-qf-icon="building" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h1m6 0h1M8 11h1m6 0h1M8 15h1m6 0h1M10 21v-3h4v3"/></svg><span data-qf-raw-icon hidden aria-hidden="true">&#127961;&#65039;</span> <span id="pcArea">{qfSvgText(((w.area)??"—"))}</span></span>
            <span className="pc-meta-item" id="pcRadiusWrap" style={{display:w.radius!=null?"inline-flex":"none"}}><svg className="qf-svg-icon" data-qf-icon="pin" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg><span data-qf-raw-icon hidden aria-hidden="true">&#128205;</span> <span id="pcRadius">{qfSvgText(((w.radius)??"—"))}</span> km radius</span>
            <span className={"pc-status "+(online?"online":"offline")} id="pcStatus">{(qfSvgText((online?(emergency?"🟢 Emergency Online":"🟢 Online"):"⚪ Offline")))}</span>
          </div>
        </div>
      </div>

      
      <div className="pc-stats">
        <div className="pc-stat"><strong id="statRating">{(qfSvgText((stats.rating==null?"—":Number(stats.rating).toFixed(1))))}</strong><span><svg className="qf-svg-icon" data-qf-icon="star" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2.8 14.8 9l6.7.7-5 4.6 1.5 6.6-6-3.4-6 3.4 1.5-6.6-5-4.6L9.2 9Z"/></svg><span data-qf-raw-icon hidden aria-hidden="true">&#11088;</span> Rating</span></div>
        <div className="pc-stat"><strong id="statTotalJobs">{(qfSvgText((stats.accepted_jobs??0)))}</strong><span>Total Jobs</span></div>
        <div className="pc-stat"><strong id="statCompleted">{(qfSvgText((stats.completed_jobs??0)))}</strong><span>Completed</span></div>
        <div className="pc-stat"><strong id="statEarnings">{(qfSvgText((money(stats.total_earnings))))}</strong><span>Earnings</span></div>
      </div>

      
      <div className="pc-actions">
        <button className="btn-cancel" id="cancelBtn" style={{display:editing?"inline-flex":"none"}} disabled={busy} onClick={()=>setEditing(false)}>✕ Cancel</button>
        <button className="btn-edit save" id="saveBtn" style={{display:editing?"inline-flex":"none"}} disabled={busy||areaBusy||!areas.length} onClick={()=>void save()}>{qfSvgText((busy?"Saving…":"✓ Save Changes"))}</button>
        <button className="btn-edit" id="editBtn" style={{display:editing?"none":"inline-flex"}} onClick={start}><svg className="qf-svg-icon" data-qf-icon="edit" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M4 20h4L20 8l-4-4L4 16zM14 6l4 4"/></svg><span data-qf-raw-icon hidden aria-hidden="true">&#9999;&#65039;</span> Edit Profile</button>
      </div>
    </div>

    
    <div className="perf-grid">
      <div className="perf-card"><strong id="pAccepted">{(qfSvgText((stats.accepted_jobs??0)))}</strong><span>Accepted Jobs</span></div>
      <div className="perf-card good"><strong id="pCompleted">{(qfSvgText((stats.completed_jobs??0)))}</strong><span>Completed Jobs</span></div>
      <div className="perf-card bad"><strong id="pCancelled">{(qfSvgText((stats.cancelled_jobs??0)))}</strong><span>Cancelled Jobs</span></div>
      <div className="perf-card bad"><strong id="pNoShow">{(qfSvgText((stats.no_show_count??0)))}</strong><span>No-Show Count</span></div>
      <div className={"perf-card"+grade(rel)} id="pReliabilityCard"><strong id="pReliability">{(qfSvgText((num(rel))))}</strong><span>Reliability Score</span></div>
      <div className={"perf-card"+grade(comp)} id="pCompletionCard"><strong id="pCompletion">{(qfSvgText((pct(comp))))}</strong><span>Completion Rate</span></div>
      <div className={"perf-card"+grade(act)} id="pActivityCard"><strong id="pActivity">{(qfSvgText((num(act))))}</strong><span>Activity Score</span></div>
      <div className={"perf-card"+grade(score)} id="pWorkerScoreCard"><strong id="pWorkerScore">{(qfSvgText((num(score))))}</strong><span>Professional Score</span></div>
    </div>

    
    <div className="badges-section" id="badgesSection" style={{display:badges.length?"block":"none"}}>
      <div className="badges-hdr"><svg className="qf-svg-icon" data-qf-icon="medal" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="15" r="5"/><path d="M8 11 5 3h5l2 5 2-5h5l-3 8"/></svg><span data-qf-raw-icon hidden aria-hidden="true">&#127941;</span> Badges</div>
      
<div id="badgesContainer">
    <div className="badges-grid">
        {qfSvgText((top.map(b=>
            <div className="badge-card earned" key={b.achievement_id}>
                <span className="badge-ico">{qfSvgText((icon(b.achievement_id)))}</span>
                <span className="badge-name">{qfSvgText((b.name))}</span>
                <span className="badge-meta">{qfSvgText((b.category))}</span>
            </div>
        )))}
    </div>
    {qfSvgText((badges.length>top.length&&
        <div className="badges-footer">
            <button className="badges-more-btn"
                onClick={()=>setBadgeOpen(true)}>
                +{qfSvgText((badges.length-top.length))} More
            </button>
        </div>))
    }
</div>
    </div>

    
    <div className="badges-section" id="feedbackSection" style={{display:tags.length?"block":"none"}}>
      <div className="badges-hdr"><svg className="qf-svg-icon" data-qf-icon="star" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2.8 14.8 9l6.7.7-5 4.6 1.5 6.6-6-3.4-6 3.4 1.5-6.6-5-4.6L9.2 9Z"/></svg><span data-qf-raw-icon hidden aria-hidden="true">&#127775;</span> What Customers Say</div>
      <div id="feedbackTagsContainer" className="fdbtags">
            {qfSvgText((tags.map(t=>
                <span className="fdbtag" key={t.tag}>
                    {qfSvgText((labels[t.tag]??t.tag))}
                    <span className="fdbcount">{qfSvgText((t.count))}</span>
                </span>
            )))}
        </div>
    </div>

    
    <div className="section-card">
      <div className="sec-hdr">
        <span className="sec-title"><svg className="qf-svg-icon" data-qf-icon="user" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg><span data-qf-raw-icon hidden aria-hidden="true">&#128100;</span> Profile Details</span>
      </div>

      
      <div className={"vmode"+(editing?" hide":"")} id="viewMode">
        <div className="info-grid">
          <div className="irow">
            <div className="ilbl">Full Name</div>
            <div className="ival" id="vName">{qfSvgText(((w.name)??"—"))}</div>
          </div>
          <div className="irow">
            <div className="ilbl">Phone Number</div>
            <div className="ival" id="vPhone">{qfSvgText(((w.phone)??"—"))}</div>
          </div>
          <div className="irow">
            <div className="ilbl">Skill / Trade</div>
            <div className="ival" id="vSkill">{qfSvgText(((w.skill)??"—"))}</div>
          </div>
          <div className="irow">
            <div className="ilbl">Experience</div>
            <div className="ival" id="vExperience">{qfSvgText(experienceLabel(w.exp))}</div>
          </div>
          <div className="irow">
            <div className="ilbl">Service Area</div>
            <div className="ival" id="vArea">{qfSvgText(((w.area)??"—"))}</div>
          </div>
          <div className="irow">
            <div className="ilbl">Service Radius</div>
            <div className="ival" id="vRadius">{(qfSvgText((w.radius==null?"—":w.radius+" km")))}</div>
          </div>
        </div>
      </div>

      
      <div className={"eform"+(editing?" on":"")} id="editMode">
        <div className="frow">
          <div className="fg">
            <label className="flabel" htmlFor="eName">Full Name</label>
            <input className={fieldClass("finput","eName")} id="eName" value={draft.eName} disabled={busy} onChange={e=>change("eName",e.currentTarget.value)} autoComplete="name" type="text" maxLength={80} placeholder="Your full name"/>
          </div>
          <div className="fg">
            <label className="flabel" htmlFor="ePhone">Phone Number</label>
            <input className={fieldClass("finput","ePhone")} id="ePhone" value={draft.ePhone} disabled={busy} onChange={e=>change("ePhone",e.currentTarget.value)} autoComplete="tel" type="tel" maxLength={15} placeholder="+91 9XXXXXXXXX"/>
          </div>
        </div>
        <div className="frow">
          <div className="fg">
            <label className="flabel" htmlFor="eSkill">Skill / Trade</label>
            <select className={fieldClass("fselect","eSkill")} id="eSkill" value={draft.eSkill} disabled={busy} onChange={e=>change("eSkill",e.currentTarget.value)}>
  <option value="">— Select skill —</option>
  <option>Electrician</option>
  <option>Plumber</option>
  <option>Carpenter</option>
  <option>Painter</option>
  <option>Cleaner</option>
  <option>Mason</option>
  <option>Pest Control</option>
  <option>Appliance Repair</option>
  <option>Locksmith</option>
  <option>Packers &amp; Movers</option>
  <option>Househelp</option>
  <option>Massage &amp; Wellness</option>
</select>
          </div>
          <div className="fg">
            <label className="flabel" htmlFor="eExperience">Experience</label>
            <input className={fieldClass("finput","eExperience")} id="eExperience" value={draft.eExperience} disabled={busy} onChange={e=>change("eExperience",e.currentTarget.value)} type="text" maxLength={60} placeholder="e.g. 0.5 or 5 years"/>
            <div className="fhint">Shown on your public profile</div>
          </div>
        </div>
        <div className="frow">
          <div className="fg">
            <label className="flabel" htmlFor="eArea">Service Area</label>
            
<select
    className={fieldClass("finput fselect","eArea")}
    id="eArea"
    aria-describedby="eAreaNote"
    disabled={busy||areaBusy||!areas.length}
    value={draft.eArea}
    onChange={e=>change("eArea",e.currentTarget.value)}
>
    <option value="">
        {areaBusy?"Loading areas…":areas.length?
            "Select your area…":"Could not load areas"}
    </option>
    {areas.map(a=>
        <option key={a.id} value={String(a.id)}>{a.name}</option>
    )}
</select>

<div className="fhint" id="eAreaNote" role="status">{qfSvgText((areaNote))}</div>

<button
  type="button"
  className="btn-cancel"
  id="eAreaRetry"
  style={{display:!areaBusy&&!areas.length?"inline-flex":"none",marginTop:".5rem"}} disabled={busy} onClick={()=>void loadAreas()}
>
  Retry
</button>
          </div>
          <div className="fg">
            <label className="flabel" htmlFor="eRadius">Service Radius (km)</label>
            <input className={fieldClass("finput","eRadius")} id="eRadius" value={draft.eRadius} disabled={busy} onChange={e=>change("eRadius",e.currentTarget.value)} type="number" min="1" max="100" placeholder="e.g. 10"/>
          </div>
        </div>
      </div>
    </div>

    
    <div className="section-card">
      <div className="sec-hdr">
        <span className="sec-title"><svg className="qf-svg-icon" data-qf-icon="wallet" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><path d="M4 7.5V17a2 2 0 0 0 2 2h12.5a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 18.5 8H6.5A2.5 2.5 0 0 1 4 7.5Z"/><circle cx="16" cy="13.5" r="1"/></svg><span data-qf-raw-icon hidden aria-hidden="true">&#128176;</span> Recent Earnings</span>
        <span className="earn-total" id="earnTotalLabel">{qfSvgText((jobs.length?"Total: "+money(stats.total_earnings):""))}</span>
      </div>
      <div id="earnList">
        
{qfSvgText((jobs.length?
    <>
        <div className="earn-list">
            {qfSvgText((jobs.slice(0,10).map(b=>
                <div className="earn-item" key={b.id}>
                    <div className="ei-left">
                        <span className="ei-ico">{qfSvgText("🔧")}</span>
                        <div>
                            <div className="ei-svc">{qfSvgText((b.service||"Job"))}</div>
                            <div className="ei-date">
                                {qfSvgText((date(b.scheduled_date||b.created_at?.slice(0,10))))}
                            </div>
                        </div>
                    </div>
                    <div className="ei-amt">{qfSvgText((money(b.worker_earning)))}</div>
                </div>
            )))}
        </div>
        {qfSvgText((jobs.length>10&&
            <div className="mt-empty">Showing last 10 completed jobs</div>))
        }
    </>:
    <div className="mt-empty">
        No completed jobs yet. Earnings will appear here once you complete jobs.
    </div>))
}
      </div>
    </div>

  </div>
</main>


<div className={"badges-modal-bg"+(badgeOpen?" on":"")} id="badgesModal" onClick={e=>{if(e.target===e.currentTarget)setBadgeOpen(false)}}>
  <div className="badges-modal">
    <div className="badges-modal-hdr">
      <h3><svg className="qf-svg-icon" data-qf-icon="medal" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="15" r="5"/><path d="M8 11 5 3h5l2 5 2-5h5l-3 8"/></svg><span data-qf-raw-icon hidden aria-hidden="true">&#127941;</span> All Badges</h3>
      <button aria-label="Close" className="badges-modal-close" onClick={()=>setBadgeOpen(false)}>×</button>
    </div>
    
<div id="badgesModalBody">
    {qfSvgText(([...badges].sort(
        (a,b)=>Date.parse(b.unlocked_at)-Date.parse(a.unlocked_at)
    ).map(b=>
        <div className="badge-modal-item" key={b.achievement_id}>
            <div className="badge-modal-ico">{qfSvgText((icon(b.achievement_id)))}</div>
            <div className="badge-modal-body">
                <div className="badge-modal-name">{qfSvgText((b.name))}</div>
                <div className="badge-modal-desc">{qfSvgText((b.description))}</div>
                <div className="badge-modal-unlock">
                    Unlocked on: {qfSvgText((date(b.unlocked_at)))}
                </div>
            </div>
        </div>
    )))}
</div>
  </div>
</div>

<div className={"toast"+(toast?" on":"")} id="toast" aria-hidden="true">{qfSvgText((toast))}</div>

<div
  className="qf-sr-only"
  id="qfToastStatus" role="status" aria-atomic="true">{toast}</div>

<div
  className="qf-sr-only"
  id="qfToastAlert"
  role="alert"
  aria-atomic="true"
></div>

        {qfSvgText((confirm&&
            <div className="qfd-bg" style={{display:'flex'}}
                onClick={e=>{
                    if(e.target===e.currentTarget)setConfirm(false)
                }}>
                <div className="qfd" role="dialog" aria-modal="true"
                    aria-labelledby="qfWorkerLogoutTitle">
                    <div className="qfd-ico" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r="8.5"/>
                            <path d="M9.7 9.5a2.4 2.4 0 1 1 3.4 2.2c-.7.4-1.1.9-1.1 1.6M12 16.5v.01"/>
                        </svg>
                    </div>
                    <h3 id="qfWorkerLogoutTitle">Confirm Logout</h3>
                    <p>Are you sure you want to log out?</p>
                    <div className="qfd-acts">
                        <button className="qfd-btn qfd-cancel"
                            onClick={()=>setConfirm(false)}>
                            Cancel
                        </button>
                        <button className="qfd-btn qfd-ok"
                            onClick={()=>void logout()}>
                            Logout
                        </button>
                    </div>
                </div>
            </div>))
        }
    </>;
}
