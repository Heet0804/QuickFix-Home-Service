'use client';
import {CONSTANTS} from '../../lib/constants';
import {AdminLeaveRequests,observationLabel} from '../phase5-leave';
import { qfSvgText, qfSvgTreeChildren } from "@/lib/original-svg-icons";

import {createElement,useState,useEffect,useRef,type ReactNode,type ChangeEvent,type FormEvent} from 'react';
import {getBrowserClient} from '../../lib/supabase';
import {createPortal} from 'react-dom';
import QfWarrantyPanel from '../qf-warranty';
import {authorizeAdmin,resolveRole} from '../../lib/auth';
import {dashboardPath} from '../../lib/routes';
import {ThemeToggle} from '../theme-provider';
import {adminShell,AdminIcon,type RenderNode} from './admin-shell';
import AdminMedia from './admin-media';

type Row=Record<string,unknown>;
type Data=Record<string,Row[]>;
type Field=Record<string,string>;
type Answer={data:unknown;error:unknown};
type Report={shift:Row;events:Row[];history:Row[]};
type Discipline={state:Row;records:Row[];history:Row[];observation:Row};
const row=(v:unknown):Row=>v!==null&&typeof v==='object'&&!Array.isArray(v)?v as Row:{};
const list=(v:unknown):Row[]=>Array.isArray(v)?v.map(row):[];
const str=(r:Row,k:string,f='')=>r[k]==null?f:String(r[k]);
const num=(r:Row,k:string)=>Number(r[k]??0);
const date=(v:unknown,full=false)=>v?new Date(String(v)).toLocaleString('en-IN',full?{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}:{day:'2-digit',month:'short',year:'numeric'}):'—';
const emTime=(v:unknown)=>v?new Date(String(v)).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}):'—';
const money=(v:number)=>'₹'+v.toLocaleString('en-IN');
const duration=(v:unknown)=>v==null?'—':Math.floor(Number(v)/3600)+'h '+String(Math.floor(Number(v)%3600/60)).padStart(2,'0')+'m';
const percent=(v:unknown)=>v==null?'—':Number(v).toFixed(1)+'%';
const active=(r:Row)=>r.status==='active'&&new Date(str(r,'expiry_date')).getTime()>=Date.now();
const banned=(r:Row)=>new Date(str(r,'banned_until')).getTime()>Date.now();
const index=(a:Row[],id:unknown)=>a.find(r=>String(r.id)===String(id))??{};
const tags=(r:Row)=>Array.isArray(r.tags)?r.tags.map(String):[];
const negative=['late','rude','unprofessional','poor_quality','overcharged','untidy'];
const disputeLabels:Record<string,string>={poor_quality:'Poor quality of work',incomplete:'Job left incomplete',damage:'Property damage',overcharge:'Overcharged',behavior:'Professional behavior',other:'Other'};
const tagLabels:Record<string,string>={well_mannered:'Well-mannered',punctual:'Punctual',professional:'Professional',well_spoken:'Well-spoken',skilled:'Skilled work',clean_work:'Clean & tidy',good_value:'Good value',friendly:'Friendly',late:'Late',rude:'Rude',unprofessional:'Unprofessional',poor_quality:'Poor quality work',overcharged:'Overcharged',untidy:'Left a mess',other:'Other'};
const titles:Record<string,string>={campaigns:'Campaigns',passes:'User Passes',analytics:'Analytics',users:'Users',workers:'Professionals',banned:'Banned Professionals',emergency:'Emergency Monitoring',media:'Photos & Videos',leaves:'Leave Requests',reviews:'Reviews',disputes:'Disputes',jobwatch:'Job Watch',warranty:'Warranty Claims',pricing:'Services & Prices'};
const labels:Record<string,string>={clear:'Clear',review:'Pending Review',confirmed:'Confirmed',dismissed:'Dismissed',active:'In Progress',excluded:'Excluded',none:'No disciplinary action',warning:'Warning',ban_12h:'12-hour suspension',ban_72h_final_warning:'72-hour suspension + final warning',emergency_revoked:'Emergency eligibility revoked'};
const emStatus=(r:Row,records:Row[])=>r.status==='active'?'active':r.status!=='completed'||r.tracking_complete!==true||r.availability_percentage==null?'excluded':str(records.find(x=>x.shift_id===r.id)??{},'decision',r.potential_violation===true?'review':'clear');
const valid=(s:string)=>['clear','review','confirmed','dismissed'].includes(s);
const errorText=(e:unknown)=>str(row(e),'message',e instanceof Error?e.message:'Request failed');
async function read(q:PromiseLike<Answer>){const r=await q;if(r.error)throw r.error;return r.data;}
async function pages(q:(a:number,b:number)=>PromiseLike<Answer>){const all:Row[]=[];for(let a=0;;a+=500){const p=list(await read(q(a,a+499)));all.push(...p);if(p.length<500)return all;}}
function shiftDate(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));const d=new Date(Date.UTC(+p.year,+p.month-1,+p.day));if(+p.hour*60 + +p.minute<1230)d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10)}
const isoDay=(v:unknown)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(String(v)));
const badge=(s:string,c=s==='active'||s==='resolved'||s==='approved'?'active':s==='rejected'||s==='dismissed'?'rejected':'inactive')=><span className={'badge badge-'+c}>{qfSvgText((s.toUpperCase()))}</span>;
const emBadge=(s:string)=><span className={'em-status '+s}>{qfSvgText((labels[s]??s))}</span>;
const progress=(v:unknown,vertical=false)=>{const p=Math.max(0,Math.min(100,Number(v)));const prop=vertical?'height':'width';return v==null?<span className="em-unknown" style={{[prop]:'100%'}}/>:<><span className="em-on" style={{[prop]:p+'%'}}/><span className="em-off" style={{[prop]:(100-p)+'%'}}/></>};
const tableRow=(key:unknown,cells:ReactNode[],classes:Record<number,string>={},names?:string[])=><tr key={String(key)}>{qfSvgText((cells.map((v,i)=><td key={i} className={classes[i]} data-label={names?.[i]}>{qfSvgText((v))}</td>)))}</tr>;
const action=(label:ReactNode,fn:()=>void,cls='bo')=><button type="button" className={'btn '+cls+' bs'} onClick={fn}>{qfSvgText((label))}</button>;
const blankCampaign:Field={cfId:'',cfTitle:'',cfService:'Electrician',cfDescription:'',cfPrice:'',cfVisits:'1',cfPurchaseMethod:'gpay',cfCoinPrice:'',cfValidity:'30',cfPriority:'1',cfStart:'',cfEnd:'',cfEmergency:'false',cfPriorityBooking:'false',cfStatus:'active'};
const initial:Field={...blankCampaign,gateEmail:'',gatePw:'',gateMfaCode:'',fSearch:'',fService:'',fStatus:'',fPriority:'',svcSearch:'',emDate:'',emSkill:'',emStatus:'',emSearch:'',emReportDate:'',banAmount:'5',banUnit:'hours'};

export default function AdminPanel(){
 const [gate,setGate]=useState('checking'),[uid,setUid]=useState(''),[fields,setFields]=useState<Field>(initial),[data,setData]=useState<Data|null>(null),[loadErr,setLoadErr]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loginStatus,setLoginStatus]=useState(''),[tab,setTab]=useState('campaigns'),[modal,setModal]=useState(''),[mobile,setMobile]=useState(false),[menu,setMenu]=useState(false),[pw,setPw]=useState(false),[clock,setClock]=useState('--:--:-- --'),[img,setImg]=useState(''),[result,setResult]=useState({title:'',message:'',ok:true}),[banTarget,setBanTarget]=useState<Row>({}),[shifts,setShifts]=useState<Row[]>([]),[emLoading,setEmLoading]=useState(false),[emError,setEmError]=useState(''),[records,setRecords]=useState<Row[]>([]),[report,setReport]=useState<Report|null>(null),[reportWorker,setReportWorker]=useState(''),[reportError,setReportError]=useState(''),[discipline,setDiscipline]=useState<Discipline|null>(null),[reason,setReason]=useState(''),[confirmBox,setConfirmBox]=useState<{message:string;title:string;ok:string;danger:boolean;fn:(v:boolean)=>void}|null>(null);
 const epoch=useRef(0),authRun=useRef(0),lock=useRef(false),refreshLock=useRef(false),emRun=useRef(0),reportRun=useRef(0),alive=useRef(true);
 const set=(k:string,v:string)=>setFields(f=>({...f,[k]:v}));
 const f=(k:string)=>fields[k]??'';
 const a=(k:string)=>data?.[k]??[];
 const cb=()=>getBrowserClient();
 const confirm=(message:string,title:string,ok='OK',danger=false)=>new Promise<boolean>(fn=>setConfirmBox({message,title,ok,danger,fn}));
 function clearPrivate(){epoch.current++;emRun.current++;reportRun.current++;setData(null);setUid('');setFields(old=>({...initial,gateEmail:old.gateEmail}));setModal('');setImg('');setReport(null);setReportWorker('');setShifts([]);setRecords([]);setDiscipline(null);setConfirmBox(old=>{old?.fn(false);return null});}
 function rejectAdminEntry(){
    clearPrivate();
    setGate('checking');
    try{sessionStorage.removeItem('qf_admin_entry_v1')}catch{}
    window.location.replace('/landing');
}

function allowAdminEntry(){
    try{
        const stamp=Number(sessionStorage.getItem('qf_admin_entry_v1')||0);
        sessionStorage.removeItem('qf_admin_entry_v1');
        const age=Date.now()-stamp;
        return stamp>0&&age>=0&&age<=15000;
    }catch{return false;}
}

async function authCheck(initialSessionPresent?:boolean){const run=++authRun.current;try{const {data:u,error:e}=await cb().auth.getUser();if(run!==authRun.current||!alive.current)return;if(e||!u.user){if(initialSessionPresent){rejectAdminEntry();return;}clearPrivate();setGate('login');return;}const role=await resolveRole(u.user);if(run!==authRun.current||!alive.current)return;if(role&&role!=='admin'){clearPrivate();setGate('checking');window.location.replace(dashboardPath(role));return;}if(!role){clearPrivate();setGate('denied');return;}const status=await authorizeAdmin(u.user);if(run!==authRun.current||!alive.current)return;if(status==='authorized'){setUid(u.user.id);setGate('authorized');setFields(old=>({...old,gatePw:'',gateMfaCode:''}));return true;}else{clearPrivate();setGate(status);}}catch{if(run===authRun.current&&alive.current){clearPrivate();setGate('denied')}}}
 useEffect(()=>{alive.current=true;const sb=cb();const {data:sub}=sb.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'){authRun.current++;rejectAdminEntry();return;}if(event==='INITIAL_SESSION'){if(!session?.user){authRun.current++;if(!allowAdminEntry()){rejectAdminEntry();return;}clearPrivate();setGate('login');return;}try{sessionStorage.removeItem('qf_admin_entry_v1')}catch{}setTimeout(()=>{if(alive.current)void authCheck(true)},0);return;}setTimeout(()=>{if(alive.current&&!lock.current)void authCheck(Boolean(session?.user))},0)});const timer=setInterval(()=>setClock(new Date().toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).toUpperCase()),1000);const media=window.matchMedia('(max-width:900px)');const sync=()=>{setMobile(media.matches);setMenu(false)};sync();media.addEventListener('change',sync);const hide=()=>setPw(false);document.addEventListener('visibilitychange',hide);const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenu(false)};document.addEventListener('keydown',esc);return()=>{alive.current=false;authRun.current++;epoch.current++;sub.subscription.unsubscribe();clearInterval(timer);media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',hide);document.removeEventListener('keydown',esc)}},[]);
 useEffect(()=>{document.body.classList.toggle('admin-menu-open',menu);return()=>document.body.classList.remove('admin-menu-open')},[menu]);
 async function check(){const {data:u}=await cb().auth.getUser();if(!u.user||u.user.id!==uid||await authorizeAdmin(u.user)!=='authorized'){clearPrivate();setGate('denied');throw Error('Admin authorization expired. Sign in again.');}}
 async function task(fn:()=>Promise<void>,where=''){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await fn()}catch(e){setError(errorText(e));if(!where)window.alert(errorText(e))}finally{lock.current=false;setBusy(false)}}
 async function login(mfa=false){setPw(false);await task(async()=>{setLoginStatus('pending');try{if(mfa){if(!/^\d{6}$/.test(f('gateMfaCode').trim()))throw Error('Enter a valid 6-digit code.');const {data:fac,error:e}=await cb().auth.mfa.listFactors();if(e)throw e;const factor=fac.totp.find(x=>x.status==='verified');if(!factor)throw Error('No verified authenticator.');const r=await cb().auth.mfa.challengeAndVerify({factorId:factor.id,code:f('gateMfaCode').trim()});if(r.error)throw Error('Invalid or expired code. Try again.');}else{const r=await cb().auth.signInWithPassword({email:f('gateEmail').trim(),password:f('gatePw')});if(r.error)throw r.error;}if(await authCheck()){setLoginStatus('success');await new Promise<void>(resolve=>setTimeout(resolve,window.matchMedia('(prefers-reduced-motion: reduce)').matches?850:1550));}}finally{setLoginStatus('');set('gateMfaCode','')}},'gate')}
 async function logout(){if(!await confirm('Are you sure you want to log out?','Confirm Logout','Logout'))return;clearPrivate();setGate('checking');const r=await cb().auth.signOut();if(r.error){setGate('denied');window.alert(r.error.message)}else rejectAdminEntry()}
 async function load(){if(refreshLock.current)return;refreshLock.current=true;const run=epoch.current;try{await check();const sb=cb();const specs=[['campaigns','created_at'],['user_passes','purchase_date'],['reviews','created_at'],['worker_bans','banned_at'],['users','created_at'],['workers','name'],['disputes','created_at'],['service_catalog','id'],['app_settings','key']];const values=await Promise.all(specs.map(([t,k])=>pages((x,y)=>sb.from(t).select('*').order(k,{ascending:['workers','service_catalog','app_settings'].includes(t)}).range(x,y))));const next:Data=Object.fromEntries(specs.map(([t],i)=>[t,values[i]]));next.money=await pages((x,y)=>sb.from('bookings').select('id,price,worker_earning,is_emergency,pass_used').eq('status','Completed').order('id').range(x,y));const ids=[...new Set(next.reviews.map(x=>str(x,'booking_id')).filter(Boolean))];next.services=[];for(let i=0;i<ids.length;i+=100)next.services.push(...list(await read(sb.from('bookings').select('id,service').in('id',ids.slice(i,i+100)))));if(run===epoch.current&&alive.current){setData(next);setLoadErr('')}}catch(e){if(run===epoch.current&&alive.current)setLoadErr(errorText(e))}finally{refreshLock.current=false}}
 useEffect(()=>{if(gate!=='authorized'||!uid)return;void load();const sb=cb();const channel=sb.channel('admin-react-refresh-'+uid);for(const t of ['reviews','users','workers','disputes'])channel.on('postgres_changes',{event:'*',schema:'public',table:t},()=>void load());channel.subscribe();const timer=setInterval(()=>void load(),15000);return()=>{clearInterval(timer);void sb.removeChannel(channel)}},[gate,uid]);
 async function mutate(fn:()=>Promise<unknown>,done?:()=>void,where=''){await task(async()=>{await check();await fn();done?.();await load()},where)}
 function openCampaign(r:Row={}){setError('');setFields(old=>({...old,...blankCampaign,...(r.id==null?{}:{cfId:str(r,'id'),cfTitle:str(r,'title'),cfService:str(r,'service','Electrician'),cfDescription:str(r,'description'),cfPrice:str(r,'price'),cfVisits:str(r,'number_of_visits','1'),cfPurchaseMethod:str(r,'purchase_method','gpay'),cfCoinPrice:str(r,'coin_price'),cfValidity:str(r,'validity_days','30'),cfPriority:str(r,'priority','1'),cfStart:str(r,'offer_start_date').slice(0,16),cfEnd:str(r,'offer_end_date').slice(0,16),cfEmergency:String(r.emergency_included===true),cfPriorityBooking:String(r.priority_booking===true),cfStatus:str(r,'status','active')})}));setModal('campaignModal')}
 async function publish(){await mutate(async()=>{const method=f('cfPurchaseMethod'),price=Number(f('cfPrice')),visits=Number(f('cfVisits')),validity=Number(f('cfValidity')),priority=Number(f('cfPriority')),coin=Number(f('cfCoinPrice')),start=new Date(f('cfStart')),end=new Date(f('cfEnd'));if(!f('cfTitle').trim()||!f('cfService')||!['gpay','coins'].includes(method)||!Number.isFinite(price)||price<0||![visits,validity,priority].every(x=>Number.isSafeInteger(x)&&x>=1)||!Number.isFinite(+start)||!(end>start)||method==='coins'&&(!Number.isSafeInteger(coin)||coin<1))throw Error('Enter valid campaign details, price, visits and dates.');const payload={title:f('cfTitle').trim(),service:f('cfService'),description:f('cfDescription').trim()||null,price:method==='coins'?0:price,number_of_visits:visits,validity_days:validity,emergency_included:f('cfEmergency')==='true',priority_booking:f('cfPriorityBooking')==='true',offer_start_date:start.toISOString(),offer_end_date:end.toISOString(),priority,status:f('cfStatus'),purchase_method:method,coin_price:method==='coins'?coin:0};await read(f('cfId')?cb().from('campaigns').update(payload).eq('id',f('cfId')):cb().from('campaigns').insert(payload))},()=>setModal(''),'campaign')}
 async function deleteCampaign(r:Row){if(await confirm('Permanently delete '+str(r,'title','this campaign')+'? This cannot be undone.','Delete campaign','Delete',true))await mutate(()=>read(cb().from('campaigns').delete().eq('id',str(r,'id'))))}
 function showResult(title:string,message:string,ok=true){setResult({title,message,ok});setModal('workerVerifyResultModal')}
 async function verify(r:Row,status:string){await mutate(()=>read(cb().from('workers').update({verification_status:status}).eq('id',str(r,'id'))),()=>showResult(status==='approved'?'Professional Approved':'Professional Rejected',status==='approved'?'This professional has been verified and approved.':'This professional has been marked as rejected.',status==='approved'))}
 async function showPhoto(r:Row,doc:boolean){await task(async()=>{await check();let url=str(r,'profile_photo_url');if(doc){const {data:d,error:e}=await cb().storage.from('worker-documents').createSignedUrl(str(r,'document_name'),300);if(e||!d?.signedUrl)throw e??Error('Document unavailable');url=d.signedUrl;}const parsed=new URL(url);if(parsed.protocol!=='https:')throw Error('Invalid image URL');setImg(url);setModal('adminImgViewModal')})}
 async function dispute(r:Row,status:string){const ok=status==='resolved';if(!await confirm((ok?'Resolve':'Dismiss')+' this dispute?',ok?'Resolve dispute':'Dismiss dispute',ok?'Resolve':'Dismiss',!ok))return;await mutate(async()=>{const v=await read(cb().from('disputes').update({status,resolved_at:new Date().toISOString()}).eq('id',str(r,'id')).eq('status','open').select('id').maybeSingle());if(!v)throw Error('Dispute is no longer open.')},()=>showResult(ok?'Dispute Resolved':'Dispute Dismissed',ok?'This dispute has been marked as resolved.':'This dispute has been dismissed.',ok))}
 async function openBan(r:Row){await task(async()=>{await check();const w=row(await read(cb().from('workers').select('id,name,ban_count,banned_until,emergency_disciplinary_banned_until').eq('id',str(r,'id')).single()));setBanTarget(w);const count=num(w,'ban_count');setFields(old=>({...old,banAmount:count===0?'5':count===1?'1':'5',banUnit:count===0?'hours':'days'}));setModal('banWorkerModal')})}
 async function applyBan(){await mutate(async()=>{const amount=Number(f('banAmount')),unit=f('banUnit'),ms:Record<string,number>={minutes:60000,hours:3600000,days:86400000,weeks:604800000};if(!banTarget.id||!Number.isFinite(amount)||amount<=0||!ms[unit])throw Error('Enter a valid ban duration.');const w=row(await read(cb().from('workers').select('ban_count').eq('id',str(banTarget,'id')).single()));const label=amount+' '+unit[0].toUpperCase()+unit.slice(1,amount===1?-1:undefined);const start=new Date(),end=new Date(+start+amount*ms[unit]);const updated=list(await read(cb().from('workers').update({banned_until:end.toISOString(),ban_count:num(w,'ban_count')+1,last_ban_duration_label:label,is_available:false}).eq('id',str(banTarget,'id')).select()));if(!updated.length)throw Error('Ban not applied.');const until=str(updated[0],'banned_until',end.toISOString());let message='Professional banned until '+date(until,true)+'. If they are currently logged in, they will be signed out automatically.';try{await read(cb().from('worker_bans').insert({worker_id:banTarget.id,duration_label:label,banned_at:start.toISOString(),banned_until:until}))}catch{message+=' The ban was applied, but its history entry could not be saved.'}setResult({title:'',message,ok:true});setModal('banSuccessModal')})}
 async function settings(r:Row){await mutate(async()=>{const k=str(r,'key'),v=Number(fields['set_'+k]??r.value);if(['fee_pct','fee_min','fee_max','worker_share','visit_fee','worker_share_normal','worker_share_emergency','emergency_multiplier','size_small_mult','size_large_mult'].includes(k)||!Number.isFinite(v)||v<0||(['worker_share_normal','worker_share_emergency'].includes(k)&&v>1))throw Error('Enter a valid number.');await read(cb().from('app_settings').update({value:v}).eq('key',k));window.alert('Saved. Customers see the new value on their next page load.')})}
 async function service(r:Row){await mutate(async()=>{const v=(k:string)=>fields['svc_'+r.id+'_'+k]??str(r,k);const base=Number(v('base_price')),extra=Number(v('extra_unit_price')),max=Number(v('max_qty'));if(![base,extra,max].every(Number.isSafeInteger)||base<0||extra<0||max<1)throw Error('Enter valid numbers.');await read(cb().from('service_catalog').update({base_price:base,extra_unit_price:extra,max_qty:max,allow_sizes:v('allow_sizes')==='true',small_desc:v('small_desc').trim()||null,std_desc:v('std_desc').trim()||null,large_desc:v('large_desc').trim()||null,active:v('active')==='true',updated_at:new Date().toISOString()}).eq('id',str(r,'id')));window.alert('Saved. Customers see the new price on their next page load.')})}
 async function observationForShift(id:string){
  const rows=list(await read(
   cb().rpc('qf_admin_emergency_review_queue').eq('shift_id',id)
  ));

  return rows.find(r=>r.shift_id===id)??{};
 }

 async function loadEmergency(day:string){if(!day)return;const run=++emRun.current;setEmLoading(true);setEmError('');try{await check();const sb=cb();const [sh,rec]=await Promise.all([pages((x,y)=>sb.from('emergency_shift_history').select('*').eq('shift_start',day+'T20:30:00+05:30').order('worker_id').range(x,y)),pages((x,y)=>sb.from('emergency_disciplinary_records').select('*').order('id').range(x,y))]);let queue:Row[]=[];

 try{
  queue=await pages((x,y)=>
   sb.rpc('qf_admin_emergency_review_queue')
    .eq('shift_start',day+'T20:30:00+05:30')
    .range(x,y)
  );
 }catch{}

 if(run===emRun.current){
  setShifts(sh.map(r=>({
   ...r,
   qfObservation:queue.find(q=>q.shift_id===r.id)??{}
  })));
  setRecords(rec);
 }}catch(e){if(run===emRun.current){setShifts([]);setEmError(errorText(e))}}finally{if(run===emRun.current)setEmLoading(false)}}
 async function loadReport(worker:string,day:string,known?:Row){const run=++reportRun.current;setReportWorker(worker);setReport(null);setReportError('Loading shift information...');try{await check();const sb=cb();const shift=known??row(await read(sb.from('emergency_shift_history').select('*').eq('worker_id',String(worker)).eq('shift_start',day+'T20:30:00+05:30').maybeSingle()));if(!shift.id){if(run===reportRun.current)setReportError('No emergency shift was recorded for this date.');return}const [events,history]=await Promise.all([pages((x,y)=>sb.from('emergency_activity_logs').select('id,event_type,event_source,event_time').eq('shift_id',str(shift,'id')).order('event_time').order('id').range(x,y)),read(sb.from('emergency_shift_history').select('*').eq('worker_id',String(worker)).lte('shift_start',str(shift,'shift_start')).order('shift_start',{ascending:false}).limit(7))]);if(run===reportRun.current){let observation:Row={};

 try{
  observation=await observationForShift(str(shift,'id'));
 }catch{}

 if(run!==reportRun.current)return;

 setReport({
  shift:{...shift,qfObservation:observation},
  events,
  history:list(history).reverse()
 });setReportError('')}}catch(e){if(run===reportRun.current)setReportError(errorText(e))}}
 async function openDiscipline(){if(!report)return;const run=reportRun.current,authEpoch=epoch.current;await task(async()=>{await check();const sb=cb(),worker=report.shift.worker_id;const [state,recs,hist]=await Promise.all([read(sb.rpc('get_emergency_disciplinary_state',{p_worker_id:String(worker)})),pages((x,y)=>sb.from('emergency_disciplinary_records').select('*').eq('worker_id',String(worker)).order('reviewed_at',{ascending:false}).order('id').range(x,y)),pages((x,y)=>sb.from('emergency_reinstatement_history').select('*').eq('worker_id',String(worker)).order('reinstated_at',{ascending:false}).order('id').range(x,y))]);let observation:Row={};

 try{
  observation=await observationForShift(str(report.shift,'id'));
 }catch{}

 if(run!==reportRun.current||authEpoch!==epoch.current)
  return;

 setDiscipline({
  state:row(state),
  records:recs,
  history:hist,
  observation
 });setReason('');setModal('discipline')})}
 async function disciplineAction(decision:string){if(!report||!reason.trim()||reason.trim().length>1000){window.alert('Enter a valid reason before continuing.');return;}if(!window.confirm(decision==='reinstate'?'Reinstate this professional’s emergency eligibility? Existing active account suspensions will remain in effect.':decision==='confirmed'?'Confirm this emergency violation? The applicable disciplinary action will be enforced automatically.':'Dismiss this potential violation without disciplinary action?'))return;await mutate(async()=>{if(decision==='confirmed'&&(await observationForShift(str(report.shift,'id'))).review_eligible!==true)throw Error('Observation incomplete or leave review pending. Refresh the report.');const v=row(await read(decision==='reinstate'?cb().rpc('reinstate_emergency_eligibility',{p_worker_id:str(report.shift,'worker_id'),p_reason:reason.trim()}):cb().rpc('review_emergency_violation',{p_shift_id:str(report.shift,'id'),p_decision:decision,p_reason:reason.trim()})));if(v.success!==true)throw Error(str(v,'message','Disciplinary action failed'));setModal('');await loadEmergency(f('emDate'));await loadReport(reportWorker,f('emReportDate'))})}

 const campaigns=a('campaigns').filter(r=>(!f('fSearch')||str(r,'title').toLowerCase().includes(f('fSearch').trim().toLowerCase()))&&(!f('fService')||r.service===f('fService'))&&(!f('fStatus')||r.status===f('fStatus'))&&(!f('fPriority')||String(r.priority)===f('fPriority')));
 const users=a('users').filter(r=>r.role==='user'&&!a('workers').some(w=>w.id===r.id));
 const passes=a('user_passes'),workers=a('workers'),reviews=a('reviews'),bans=a('worker_bans'),disputes=a('disputes');
 const worker=(id:unknown)=>index(workers,id),user=(id:unknown)=>index(a('users'),id);
 const anyBanned=reviews.some(r=>banned(worker(r.worker_id)));
 const slots:Record<string,ReactNode>={};
 const empties:Record<string,boolean>={};
 const table=(base:string,rows:ReactNode[],cols:number)=>{if(!data&&!loadErr)return;slots[base+'Body']=loadErr?<tr><td colSpan={cols}>Unable to load data. Please try again.</td></tr>:rows;empties[base+'Empty']=!loadErr&&!rows.length};
 table('campaigns',campaigns.map(r=>tableRow(r.id,[<strong key="t">{qfSvgText((str(r,'title')))}</strong>,str(r,'service'),r.purchase_method==='coins'?<><AdminIcon name="coin"/> Coins</>:<><AdminIcon name="payment"/> GPay</>,r.purchase_method==='coins'?<>{qfSvgText((str(r,'coin_price')))} <AdminIcon name="coin"/></>:money(num(r,'price')),num(r,'number_of_visits'),str(r,'validity_days','—')+' days',date(r.offer_start_date,true),date(r.offer_end_date,true),num(r,'priority'),badge(str(r,'status')),date(r.created_at),<div key="a" className="actionrow">{qfSvgText((action('Edit',()=>openCampaign(r))))}{qfSvgText((action(r.status==='active'?'Deactivate':'Activate',()=>void mutate(()=>read(cb().from('campaigns').update({status:r.status==='active'?'inactive':'active'}).eq('id',str(r,'id')))),r.status==='active'?'bd':'bt')))}{qfSvgText((action('Delete',()=>void deleteCampaign(r),'bd')))}</div>],{},['Title','Service','Method','Price / Coins','Visits','Validity','Start','End','Priority','Status','Created','Actions'])),12);
 table('passes',passes.map(r=>tableRow(r.id,[str(user(r.user_id),'name','—'),str(user(r.user_id),'email','—'),str(index(a('campaigns'),r.campaign_id),'title','—'),date(r.purchase_date),date(r.expiry_date),str(r,'visits_remaining')+' / '+str(r,'total_visits'),badge(r.status==='active'&&!active(r)?'expired':str(r,'status'),r.status==='active'&&!active(r)?'expired':r.status==='active'?'active':'inactive')])),7);
 table('users',users.map(r=>tableRow(r.id,[str(r,'name','—'),str(r,'email','—'),str(r,'phone','—'),str(r,'saved_address','—'),<>{qfSvgText((num(r,'quickcoins_balance')))} <AdminIcon name="coin"/></>,num(r,'total_completed_bookings'),date(r.created_at)],{3:'td-wrap td-mw-220'})),7);
 table('workers',workers.map(r=>tableRow(r.id,[str(r,'name','—'),str(r,'skill','—'),str(r,'phone','—'),str(r,'area','—'),r.radius==null?'—':str(r,'radius')+' km',<>{qfSvgText((num(r,'rating').toFixed(1)))} <AdminIcon name="star"/></>,<><AdminIcon name="flame"/> {qfSvgText((num(r,'positive_streak')))}</>,money(num(r,'bonus_balance')),r.document_name?action(<><AdminIcon name="document"/> View</>,()=>void showPhoto(r,true)):'—',r.profile_photo_url?action(<><AdminIcon name="photo"/> View</>,()=>void showPhoto(r,false)):'—',badge(str(r,'verification_status','pending')),r.verification_status==='approved'?'—':<div className="verify-actions-row"><button className="verify-pill verify-pill-approve" onClick={()=>void verify(r,'approved')}><AdminIcon name="check"/> Approve</button><button className="verify-pill verify-pill-reject" onClick={()=>void verify(r,'rejected')}><AdminIcon name="close"/> Reject</button></div>])),12);
 table('bannedWorkers',[...new Set(bans.map(r=>str(r,'worker_id')))].map(id=>{const w=worker(id),history=bans.filter(r=>String(r.worker_id)===id);return tableRow(id,[str(w,'name','—'),history.length,history.map((r,i)=><div key={i} className="ban-hist-line">{qfSvgText((str(r,'duration_label')))} — banned {qfSvgText((date(r.banned_at,true)))}, until {qfSvgText((date(r.banned_until,true)))}</div>),<>{qfSvgText((banned(w)?<span className="badge badge-inactive">Banned until {qfSvgText((date(w.banned_until,true)))}</span>:badge('active')))}{qfSvgText((new Date(str(w,'emergency_disciplinary_banned_until')).getTime()>Date.now()&&<div className="ban-hist-line">Disciplinary suspension until {qfSvgText((date(w.emergency_disciplinary_banned_until,true)))}</div>))}</>],{2:'td-mw-340'})}),4);
 table('reviews',reviews.map(r=>{const w=worker(r.worker_id),u=user(r.user_id),rating=Math.max(0,Math.min(5,Math.round(num(r,'rating'))));return tableRow(r.id,[<>{qfSvgText((str(u,'name','—')))}<div className="cell-sub">{qfSvgText((str(u,'email')))}</div></>,str(w,'name','—'),str(w,'skill','—'),str(index(a('services'),r.booking_id),'service','—'),'★'.repeat(rating)+'☆'.repeat(5-rating),tags(r).length?tags(r).map((t,i)=><span key={i} className="badge badge-inactive">{qfSvgText((tagLabels[t]??t))}</span>):'—',str(r,'comment','—'),date(r.created_at),...(anyBanned?[banned(w)?str(w,'last_ban_duration_label','—'):'—',banned(w)?date(w.banned_until,true):'—']:[]),!r.worker_id?'—':banned(w)?badge('banned'):rating<4&&tags(r).some(t=>negative.includes(t))?action(<><AdminIcon name="ban"/> Ban</>,()=>void openBan(w),'bd'):'—'],{5:'td-mw-220',6:'td-wrap td-mw-260'})}),anyBanned?11:9);
 table('disputes',disputes.map(r=>tableRow(r.id,[str(user(r.user_id),'name','—'),str(worker(r.worker_id),'name','—'),disputeLabels[str(r,'reason')]??str(r,'reason'),str(r,'description','—'),badge(str(r,'status')),date(r.created_at),r.status==='open'?<div className="actionrow">{qfSvgText((action('Resolve',()=>void dispute(r,'resolved'),'bt')))}{qfSvgText((action('Dismiss',()=>void dispute(r,'dismissed'),'bd')))}</div>:badge(str(r,'status'))],{3:'td-wrap td-mw-260'})),7);
 const input=(key:string,v:unknown,type='text',cls='finput')=>type==='checkbox'?<input type="checkbox" checked={(fields[key]??String(v))==='true'} onChange={e=>set(key,String(e.target.checked))}/>:<input className={cls} type={type} value={fields[key]??String(v??'')} onChange={e=>set(key,e.target.value)}/>;
 table('settings',a('app_settings').filter(r=>!['fee_pct','fee_min','fee_max','worker_share','visit_fee','worker_share_normal','worker_share_emergency','emergency_multiplier','size_small_mult','size_large_mult'].includes(str(r,'key'))).map(r=>tableRow(r.key,[({worker_share_normal:'Legacy normal worker share',worker_share_emergency:'Legacy emergency worker share'} as Record<string,string>)[str(r,'key')]??str(r,'key'),input('set_'+r.key,r.value,'number','finput set-input'),str(r,'description'),action('Save',()=>void settings(r))],{2:'td-wrap'})),4);
 const svcKeys=['base_price','extra_unit_price','max_qty','allow_sizes','small_desc','std_desc','large_desc','active'];
 table('svc',a('service_catalog').filter(r=>(str(r,'skill')+' '+str(r,'service_name')).toLowerCase().includes(f('svcSearch').trim().toLowerCase())).map(r=>tableRow(r.id,[str(r,'skill'),str(r,'service_name'),...svcKeys.map((k,i)=>input('svc_'+r.id+'_'+k,r[k],i<3?'number':i===3||i===7?'checkbox':'text',i<2?'finput pr-input-price':i===2?'finput pr-input-qty':'finput pr-input-desc')),action('Save',()=>void service(r))])),11);
 table('analytics',a('campaigns').map(r=>{const p=passes.filter(x=>String(x.campaign_id)===String(r.id));const count=p.filter(active).length;return tableRow(r.id,[<strong>{qfSvgText((str(r,'title')))}</strong>,p.length,count,p.length-count,money(p.length*num(r,'price'))])}),5);
 if(data){slots.analyticsOverview=[['Total Campaigns',a('campaigns').length],['Total Passes Sold',passes.length],['Active Passes',passes.filter(active).length],['Expired Passes',passes.filter(x=>!active(x)).length]].map(([label,value])=><div className="statcard" key={label}><div className="lb">{qfSvgText((label))}</div><div className="vl">{qfSvgText((value))}</div></div>);slots.bookingMoneyBody=[false,true].map(em=>{const all=a('money').filter(r=>(r.is_emergency===true)===em),known=all.filter(r=>r.price!=null&&r.worker_earning!=null),sum=(rr:Row[],k:string)=>rr.reduce((t,r)=>t+num(r,k),0),non=known.filter(r=>!r.pass_used),paid=sum(non,'price');return tableRow(String(em),[em?'Emergency':'Normal',all.length,money(paid),money(sum(known,'worker_earning')),money(sum(known.filter(r=>r.pass_used),'worker_earning')),all.length-known.length])})}
 const opts=(values:string[],label:string)=><><option value="">{label}</option>{qfSvgText((values.map(x=><option key={x} value={x}>{x}</option>)))}</>;
 slots.cfService=[...new Set([
    ...CONSTANTS.SERVICE_CATEGORIES,
    ...(f('cfId') && f('cfService') ? [f('cfService')] : [])
  ])].map(service =>
    <option key={service} value={service}>{service}</option>
  );

  slots.fService=opts([...new Set(a('campaigns').map(r=>str(r,'service')).filter(Boolean))],'All Services');slots.fPriority=opts([...new Set(a('campaigns').map(r=>str(r,'priority')).filter(Boolean))].sort((x,y)=>+x-+y),'All Priorities');
 const completed=shifts.filter(r=>valid(emStatus(r,records))),avg=completed.length?completed.reduce((n,r)=>n+num(r,'available_seconds'),0)/(completed.length*43200)*100:null;
 slots.emTotal=emLoading?'—':shifts.length;slots.emCompleted=emLoading?'—':completed.length;slots.emFlagged=emLoading?'—':completed.filter(r=>row(r.qfObservation).review_eligible===true).length;slots.emAverage=percent(emLoading?null:avg);slots.emOverallBar=progress(emLoading?null:avg);slots.emShiftLabel=f('emDate')+' · 8:30 PM – next day 8:30 AM IST';
 const filtered=shifts.filter(r=>{const w=worker(r.worker_id);return str(w,'name').toLowerCase().includes(f('emSearch').trim().toLowerCase())&&(!f('emSkill')||str(w,'skill').toLowerCase()===f('emSkill'))&&(!f('emStatus')||emStatus(r,records)===f('emStatus'))});
 empties.emEmpty=emLoading||!!emError||!filtered.length;slots.emWorkersBody=emLoading?[]:filtered.map(r=>{const w=worker(r.worker_id),s=emStatus(r,records),v=valid(s),p=v?r.availability_percentage:null;const open=()=>{const d=isoDay(r.shift_start);set('emReportDate',d);void loadReport(str(r,'worker_id'),d,r)};return tableRow(r.id,[str(w,'name','Professional'),str(w,'skill','—'),<>{qfSvgText((p==null?'':percent(p)))}<div className="em-progress">{qfSvgText((progress(p)))}</div></>,duration(v?r.available_seconds:null),duration(v?r.unavailable_seconds:null),s==='review'?<button className="em-status review em-review-link" onClick={open}>{observationLabel(row(r.qfObservation),true)}</button>:emBadge(s),<span title={emTime(r.last_reachability_checked_at)}>{qfSvgText((r.last_reachability_status==='reachable'?'GPS reachable at last check':r.last_reachability_status==='unreachable'?'GPS unreachable at last check':'No current GPS evidence'))}</span>,action('View Report',open)])});
 const w=worker(reportWorker),shift=report?.shift??{},state=emStatus(shift,records),ok=valid(state);
 slots.emAvatar=str(w,'name','P').charAt(0).toUpperCase();slots.emWorkerName=str(w,'name','Professional');slots.emWorkerInfo=[w.skill,w.area].filter(Boolean).join(' · ');slots.emWorkerBadge=report?emBadge(state):null;slots.emReportOn=duration(ok?shift.available_seconds:null);slots.emReportOff=duration(ok?shift.unavailable_seconds:null);slots.emReportPercent=percent(ok?shift.availability_percentage:null);slots.emReportViolation=ok?state==='clear'?'No':state==='review'?observationLabel(row(shift.qfObservation),true):labels[state]:'—';slots.emReportShiftLabel=report?emTime(shift.shift_start)+' – '+emTime(shift.shift_end):'';
 const segments:ReactNode[]=[];let timelineNote=reportError;
 if(report){const start=Date.parse(str(shift,'shift_start')),end=Date.parse(str(shift,'shift_end')),total=end-start,cut=Math.min(end,Math.max(start,Date.now()));let cursor=start,kind='unknown';const add=(from:number,to:number,k:string)=>{if(to>from&&total>0)segments.push(<span key={segments.length} className={'em-'+k} style={{width:(to-from)/total*100+'%'}} title={(k==='unknown'?'No confirmed data':'Emergency '+k.toUpperCase())+' · '+emTime(new Date(from))+' – '+emTime(new Date(to))}/>)};if(shift.tracking_complete!==true)add(start,end,'unknown');else{for(const e of report.events){const type=str(e,'event_type');if(!['automatic_on','automatic_off','manual_on','manual_off'].includes(type))continue;let t=Date.parse(str(e,'event_time'));if(!Number.isFinite(t)||t>=cut)continue;if(kind==='unknown'&&type==='automatic_on'&&t>=start&&t<=start+60000)t=start;if(t<cursor)continue;add(cursor,t,kind);kind=type.endsWith('_on')?'on':'off';cursor=t;}add(cursor,cut,kind);add(cut,end,'unknown')}timelineNote=total<=0?'Invalid shift duration.':shift.tracking_complete!==true?str(shift,'exclusion_reason','Incomplete tracking.'):shift.status==='active'?'Shift in progress. Final totals will appear after shift completion.':'Timeline represents recorded emergency toggle states. Hover over a segment to see its timestamps.'}
 slots.emTimeline=segments.length?segments:progress(null);slots.emTimelineNote=timelineNote;const eventNames:Record<string,string>={shift_started:'Shift Started',shift_ended:'Shift Ended',automatic_on:'Automatic Emergency ON',automatic_off:'Automatic Emergency OFF',manual_on:'Manual Emergency ON',manual_off:'Manual Emergency OFF',login:'Login Reported',logout:'Logout Requested',gps_unreachable:'GPS Unreachable',gps_reachable:'GPS Reachable',connection_lost:'Connection Lost',connection_restored:'Connection Restored'};const sources:Record<string,string>={system:'System',worker:'Professional',auth:'Application',connectivity:'GPS Monitoring'};
 slots.emActivityBody=report?.events.length?report.events.map(r=>tableRow(r.id,[emTime(r.event_time),eventNames[str(r,'event_type')]??str(r,'event_type'),sources[str(r,'event_source')]??str(r,'event_source')])):<tr><td colSpan={3}>No recorded activity.</td></tr>;
 slots.emHistoryChart=report?.history.length?report.history.map(r=>{const s=emStatus(r,records),v=valid(s)?r.availability_percentage:null;return <div className="em-history-day" key={String(r.id)}><strong>{qfSvgText((percent(v)))}</strong><div className="em-history-stack" title={date(r.shift_start)+' · '+labels[s]}>{qfSvgText((progress(v,true)))}</div><span>{qfSvgText((date(r.shift_start)))}</span></div>}):'No recorded shifts.';
 slots.gateMsg=gate==='checking'?'Checking your session…':gate==='login'?'Sign in with an admin account.':gate==='mfa-required'?'Enter the code from your authenticator app.':gate==='mfa-unavailable'?'No verified authenticator. Contact the project owner.':'Access Denied — this account is not an authorized admin.';
 slots.gateErr=error;slots.gateMfaErr=error;slots.istTime=clock;slots.adminPageTitle=titles[tab];slots.campaignModalTitle=f('cfId')?'Edit Campaign':'Create Campaign';slots.cfErr=error;slots.cfPublishBtn=busy?'Saving…':'Publish Campaign';slots.verifyResultTitle=result.title;slots.verifyResultMsg=result.message;slots.banSuccessMsg=result.message;slots.banWorkerName=str(banTarget,'name','Professional');slots.banWorkerHistory=num(banTarget,'ban_count')?'This professional has been banned '+num(banTarget,'ban_count')+' time(s) before.':'This will be this professional’s first ban.';slots.banCurrentStatus='Currently banned until '+date(banTarget.banned_until,true)+(new Date(str(banTarget,'emergency_disciplinary_banned_until')).getTime()>Date.now()?'. Active disciplinary suspension cannot be shortened.':'');slots.qfLoginStatusTitle=loginStatus==='success'?'Access granted':gate==='mfa-required'?'Verifying...':'Signing in...';slots.qfLoginStatusText=loginStatus==='success'?'Authentication successful.':gate==='mfa-required'?'Please wait while we verify your authentication code.':'Please wait while we verify your account.';
 function switchTab(name:string){setModal('');setImg('');setTab(name);setMenu(false);if(name==='emergency'){setReportWorker('');const d=f('emDate')||shiftDate();set('emDate',d);void loadEmergency(d)}}
 const staticAction=(token:string)=>{const match=token.match(/^switchAdminTab\('([a-z]+)'\)$/);if(match&&titles[match[1]])return switchTab(match[1]);if(token.startsWith('closeModal(')){setModal('');setImg('');return}switch(token){case "window.location.href='/landing.html'":window.location.href='/landing';break;case 'adminLogout()':void logout();break;case 'toggleAdminNav()':if(mobile)setMenu(x=>!x);break;case 'openCampaignForm()':openCampaign();break;case 'closeCampaignForm()':case 'closeBanModal()':setModal('');break;case 'publishCampaign()':void publish();break;case 'confirmBanWorker()':void applyBan();break;case 'loadEmergencyMonitoring()':void loadEmergency(f('emDate'));break;case 'closeEmergencyReport()':++reportRun.current;setReportWorker('');setReport(null);break;case 'openDisciplinaryDetails()':void openDiscipline();break;default:throw Error('Unknown admin action')}};
 const nav=()=> <div id="navActions" className="navactions">{qfSvgText((action(<><AdminIcon name="arrow"/> Landing</>,()=>{window.location.href='/landing'})))}{qfSvgText((action(<><AdminIcon name="logout"/> Sign Out</>,()=>void logout())))}</div>;
 const render:RenderNode=(tag,p,children)=>{const id=String(p.id??''),cls=String(p.className??''),actionToken=String(p.qf_onclick??'');const props={...p};for(const k of Object.keys(props))if(k.startsWith('qf_on'))delete props[k];
 if('data-theme-toggle'in p)return <ThemeToggle key={String(p.key)} className={cls}/>;
 if(id==='gate'&&gate==='authorized'||id==='app'&&gate!=='authorized'||cls.split(' ').includes('overlay')&&gate!=='authorized')return null;
 if(id==='gate')props.style={...(props.style as Record<string,unknown>),display:gate==='checking'?'none':'grid'};
 if(id==='app')props.style={display:'block'};
 if(cls==='wrap')children=[...children,<div key="qfAdminDetailHost" id="qfAdminDetailHost" className="qf-admin-detail-host"/>];
 if(id==='gateLoginForm')props.style={display:gate==='login'?'block':'none'};
 if(id==='gateMfaForm')props.style={display:['mfa-required','mfa-unavailable','denied'].includes(gate)?'block':'none'};
 if(id==='gateMfaCode'||id==='gateMfaVerify')props.disabled=busy||gate!=='mfa-required';
 if(id==='navActions')return mobile?null:nav();
 if(cls==='admin-sidebar'){props.className=cls+(menu?' open':'');if(mobile)children=[...children,nav()]}
 if(id==='hbg'){props.className=cls+(menu?' active':'');props['aria-expanded']=menu}
 if(id==='navOverlay')props.className=cls+(menu?' on':'');
 if(p['data-tab']){const on=p['data-tab']===tab;props.className='tab'+(on?' on':'');props['aria-current']=on?'page':undefined}
 if(p['data-tab']==='banned')return <div key={String(p.key)} style={{display:'contents'}}><button type="button" className={'tab'+(tab==='media'?' on':'')} data-tab="media" aria-current={tab==='media'?'page':undefined} onClick={()=>switchTab('media')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zM10 9l5 3-5 3z"/></svg><span>Photos &amp; Videos</span></button>{createElement(tag,{...props,key:'banned',onClick:()=>switchTab('banned')},...children)}</div>;
 if(id==='tab-leaves'&&tab==='media')return <div key={String(p.key)} id="tab-media" className="tabpane on">{gate==='authorized'&&<AdminMedia key={uid}/>}</div>;
 if(id==='tab-leaves')return <div key={String(p.key)} id={id} className={'tabpane'+(tab==='leaves'?' on':'')}>{gate==='authorized'&&tab==='leaves'&&<AdminLeaveRequests key={uid} uid={uid} workers={a('workers')}/>}</div>;
 if(id.startsWith('tab-'))props.className='tabpane'+(id==='tab-'+tab?' on':'');
 if(id==='adminCreateCampaign')props.hidden=tab!=='campaigns';
 if(cls.split(' ').includes('overlay')){if(modal!==id)return null;props.className='overlay on qf-admin-detail';}
 if(id==='emOverview')props.hidden=!!reportWorker;if(id==='emReport')props.hidden=!reportWorker;
 if(id==='emDisciplinaryButton')props.disabled=!report||busy;
 if(id in empties)props.style={display:empties[id]?'block':'none'};
 if(id==='cfCoinPriceGrp')props.style={display:f('cfPurchaseMethod')==='coins'?'':'none'};
 if(p.qf_price_group)props.style={display:f('cfPurchaseMethod')==='coins'?'none':''};
 if(id==='banCurrentStatus')props.style={display:banned(banTarget)?'':'none'};
 if(id==='adminImgViewSrc')props.src=img||undefined;
 if(id==='qfLoginStatusDialog'){if(!loginStatus)return null;props['data-state']=loginStatus;props.ref=(el:HTMLDialogElement|null)=>{if(el&&!el.open)el.showModal()};props.onCancel=(e:Event)=>e.preventDefault()}
 if(cls==='qf-login-status-icon')props.style={display:loginStatus==='pending'?'none':''};if(cls==='qf-round'||cls==='qf-tick'){props.opacity=loginStatus==='success'?1:0;props.strokeDashoffset=0;props.style={animation:cls==='qf-round'?'qf9-ring .85s ease-out both':'qf9-tick .35s .85s ease-out both'}}; if(id==='gatePw')props.type=pw?'text':'password';
 if(p['aria-controls']==='gatePw'){props.hidden=false;props['aria-label']=pw?'Hide password':'Show password';props.onClick=()=>setPw(x=>!x);if(pw)children=[<svg key="hide" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-3 3.8"/><path d="M6.5 6.5C3.6 8.4 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.1-.8"/></svg>]}
 if((tag==='input'||tag==='select'||tag==='textarea')&&id&&Object.hasOwn(fields,id)){const checkbox=p.type==='checkbox';delete props.defaultValue;delete props.defaultChecked;if(checkbox)props.checked=f(id)==='true';else props.value=f(id);props.onChange=(e:ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>)=>{const value=checkbox?String((e.currentTarget as HTMLInputElement).checked):e.currentTarget.value;set(id,value);if(id==='emDate')void loadEmergency(value);if(id==='emReportDate'&&reportWorker)void loadReport(reportWorker,value)}}
 if(actionToken==='closeEmergencyReport()')children=[<AdminIcon name="arrow" key="arrow"/>, ' All Professionals'];if(actionToken)props.onClick=()=>staticAction(actionToken);
 if(tag==='form'&&(id==='gateLoginForm'||id==='gateMfaForm'))props.onSubmit=(e:FormEvent)=>{e.preventDefault();void login(id==='gateMfaForm')};
 if(tag==='button'&&(p.type==='submit'||id==='cfPublishBtn'))props.disabled=busy||props.disabled===true;
 if(p.qf_review_header&&anyBanned)children=[...children.slice(0,-1),<th key="duration">Ban Duration</th>,<th key="until">Unban Time</th>,...children.slice(-1)];
 if(id==='emEmpty')children=[<div key="title" className="empty-title">{qfSvgText((emLoading?'Loading emergency shifts...':emError?'Could not load emergency shifts':'No tracked shifts match your filters'))}</div>,<div key="sub" className="empty-sub">{qfSvgText((emError?'Please check your connection or admin permissions.':'Try another date or adjust your filters.'))}</div>];
 if(cls==='verify-result-wrap')children=[<svg key={result.title} className={'verify-result-svg verify-result-'+(result.ok?'approve':'reject')} viewBox="0 0 52 52"><circle className="verify-result-circle" cx="26" cy="26" r="24" fill="none"/><path className="verify-result-mark" d={result.ok?'M14 27l7 7 16-16':'M17 17l18 18M35 17L17 35'}/></svg>];
 delete props.qf_price_group;delete props.qf_review_header;
 if(id==='tab-jobwatch'&&tab==='jobwatch'&&gate==='authorized'){
   children=[...children,<QfPhase5JobWatch key={'job-watch-'+uid}/>];
 }
 if(id==='tab-warranty'&&tab==='warranty'&&gate==='authorized'){
   children=[...children,<QfWarrantyPanel key={'warranty-'+uid} role="admin" userId={uid}/>];
 }
 if(id in slots)children=[slots[id]];
 if(id==='tab-pricing')children=[<p key="pricing-v2">Pricing V2: Professionals receive the agreed quotation in full. Platform and convenience fees vary by amount and booking type. No visiting fee applies to new bookings. Historical settings are retained for existing records.</p>,...children];
 if(cls.split(' ').includes('overlay')&&typeof document!=='undefined'){const host=document.getElementById('qfAdminDetailHost');if(host)return createPortal(createElement(tag,props,...qfSvgTreeChildren(tag,props,children)),host);}
 return createElement(tag,props,...qfSvgTreeChildren(tag, props, children));
 };
 const discRecord=discipline?.records.find(r=>r.shift_id===shift.id);
 const discState=discipline?.state??{};
 return <>{qfSvgText((adminShell(render)))}{qfSvgText((confirmBox&&<div className="qfd-bg" style={{display:'flex'}} role="dialog" aria-modal="true"><div className="qfd"><h3>{qfSvgText((confirmBox.title))}</h3><p>{qfSvgText((confirmBox.message))}</p><div className="qfd-acts"><button className="qfd-btn" onClick={()=>{confirmBox.fn(false);setConfirmBox(null)}}>Cancel</button><button className={'qfd-btn qfd-ok'+(confirmBox.danger?' qfd-danger':'')} onClick={()=>{confirmBox.fn(true);setConfirmBox(null)}}>{qfSvgText((confirmBox.ok))}</button></div></div></div>))}{qfSvgText((gate==='authorized'&&modal==='discipline'&&discipline&&report&&<dialog className="em-disciplinary-dialog" ref={el=>{if(el&&!el.open)el.showModal()}} onClose={()=>setModal('')}><div className="em-disc-header"><div><h3>Disciplinary Details</h3><p>{qfSvgText((str(w,'name','Professional')))}</p></div><button className="em-disc-close" onClick={()=>setModal('')} aria-label="Close">×</button></div>{qfSvgText(([['Active violations',num(discState,'active_violations')+' / 4'],['Clean shifts',num(discState,'clean_shifts')+' / 30'],['Pending reviews',num(discState,'pending_reviews')],['Action on next violation',labels[str(discState,'next_action')]??'—'],['Emergency eligibility',discState.emergency_revoked?'Revoked':'Not revoked'],...(discState.currently_banned?[['Account suspension ends',date(discState.banned_until,true)]]:[])].map(([k,v])=><div key={k} className="em-disc-row"><span>{qfSvgText((k))}</span><strong>{qfSvgText((v))}</strong></div>)))}{qfSvgText((state==='review'&&!discRecord&&<section className="em-disc-review"><h4>Review selected shift</h4><div className="em-disc-row"><span>Observation</span><strong>{observationLabel(discipline.observation,true)}</strong></div><p>Unavailable: <strong>{qfSvgText((duration(shift.unavailable_seconds)))}</strong> · Allowed: 6 hours</p><p>Confirmation is available only after the required observation period and leave checks. The database determines the final action.</p><label htmlFor="emDiscReason">Review reason</label><textarea id="emDiscReason" rows={3} maxLength={1000} value={reason} onChange={e=>setReason(e.target.value)}/><div className="em-disc-actions"><button className="btn bo" disabled={busy} onClick={()=>void disciplineAction('dismissed')}>Dismiss</button>{qfSvgText((discipline.observation.review_eligible===true&&!discState.emergency_revoked&&<button className="btn bo" disabled={busy} onClick={()=>void disciplineAction('confirmed')}>Confirm Violation</button>))}</div></section>))}{qfSvgText((discRecord&&<section className="em-disc-review"><h4>Selected shift decision</h4><p>{qfSvgText((labels[str(discRecord,'decision')]))} · {qfSvgText((labels[str(discRecord,'action_taken')]))}</p><p>{qfSvgText((str(discRecord,'review_reason')))}</p></section>))}{qfSvgText((discState.emergency_revoked===true&&<section className="em-disc-review"><h4>Emergency reinstatement</h4>{qfSvgText((num(discState,'pending_reviews')===0?<><label htmlFor="emReinstateReason">Reinstatement reason</label><textarea id="emReinstateReason" rows={3} maxLength={1000} value={reason} onChange={e=>setReason(e.target.value)}/><button className="btn bo" disabled={busy} onClick={()=>void disciplineAction('reinstate')}>Reinstate Emergency Eligibility</button></>:<p>Resolve all pending reviews before reinstating emergency eligibility.</p>))}</section>))}<details className="em-disc-history"><summary>Disciplinary History</summary>{qfSvgText((discipline.records.length?discipline.records.map(r=><div key={String(r.id)} className="em-disc-history-item"><strong>{qfSvgText((labels[str(r,'action_taken')]))}</strong><span>{qfSvgText((emTime(r.reviewed_at)))} · {qfSvgText((str(r,'decision')))}</span><p>{qfSvgText((str(r,'review_reason')))}</p></div>):<p>No disciplinary records.</p>))}{qfSvgText((discipline.history.map(r=><div key={String(r.id)} className="em-disc-history-item"><strong>Emergency eligibility reinstated</strong><span>{qfSvgText((emTime(r.reinstated_at)))}</span><p>{qfSvgText((str(r,'reason')))}</p></div>)))}</details><p className="em-disc-message" role="status">{qfSvgText((error))}</p></dialog>))}</>;
}

/* QuickFix Phase 5 - Admin Job Watch */
type QfPhase5Case = {
 id:string;
 booking_id:string;
 worker_name?:string;
 customer_name?:string;
 service?:string;
 event_type?:string;
 original_price?:number|null;
 revised_price?:number|null;
 price_increase?:number|null;
 customer_reason?:string|null;
 worker_reason?:string|null;
 customer_reported_completed?:boolean|null;
 worker_reported_completed?:boolean|null;
 customer_followup_reason?:string|null;
 worker_followup_reason?:string|null;
 evidence_path?:string|null;
 risk_flags?:unknown;
 compensation_status?:string;
 compensation_amount?:number|null;
 compensation_paid_at?:string|null;
 investigation_status?:string;
 case_decision?:string|null;
 disciplinary_action?:string|null;
 suspension_until?:string|null;
 admin_note?:string|null;
 worker_cases_last_30_days?:number;
 pair_cases_last_30_days?:number;
 created_at?:string;
};

const qfP5Shown=(v:unknown)=>v==null||v===''?'Not available':String(v);
const qfP5Money=(v:number|null|undefined)=>v==null?'Not available':'INR '+Number(v).toLocaleString('en-IN');
const qfP5Reported=(v:boolean|null|undefined)=>v===true?'Yes':v===false?'No':'Awaiting response';
const qfP5When=(v:string|null|undefined)=>v?new Date(v).toLocaleString('en-IN'):'Not available';

function QfPhase5CaseDetails({record:r,onResolved}:{record:QfPhase5Case;onResolved:()=>void}){
 const [decision,setDecision]=useState('');
 const [discipline,setDiscipline]=useState('none');
 const [note,setNote]=useState('');
 const [notice,setNotice]=useState('');
 const [hours,setHours]=useState('24');
 const [busy,setBusy]=useState(false);
 const [feedback,setFeedback]=useState('');
 const [evidence,setEvidence]=useState('');
 const [evidenceError,setEvidenceError]=useState('');
 const [evidenceBusy,setEvidenceBusy]=useState(false);

 async function openEvidence(){
   if(!r.evidence_path||evidenceBusy)return;
   setEvidenceBusy(true);
   setEvidenceError('');
   setEvidence('');
   try{
     const {data,error}=await getBrowserClient().storage
       .from('qf-price-evidence')
       .createSignedUrl(r.evidence_path,120);
     if(error)throw error;
     if(!data?.signedUrl)throw Error('Evidence is unavailable.');
     setEvidence(data.signedUrl);
   }catch(e){
     setEvidenceError(errorText(e));
   }finally{
     setEvidenceBusy(false);
   }
 }

 async function resolve(e:FormEvent<HTMLFormElement>){
   e.preventDefault();
   if(busy)return;
   if(!window.confirm('Record this investigation decision and apply the selected action?'))return;
   setBusy(true);
   setFeedback('');

   try{
     const {data,error}=await getBrowserClient().rpc('qf_resolve_job_watch',{
       p_booking_id:r.booking_id,
       p_decision:decision,
       p_admin_note:note.trim(),
       p_action:discipline,
       p_suspend_hours:discipline==='suspension'?Number(hours):null,
       p_worker_notice:discipline==='none'?null:notice.trim()
     });

     if(error)throw error;
     if(data?.success===false)throw Error(data.message||data.error||'Resolution failed.');

     setFeedback('Investigation resolved.');
     onResolved();
   }catch(e){
     setFeedback(errorText(e));
   }finally{
     setBusy(false);
   }
 }

 const details:[string,unknown][]=[
   ['Booking ID',r.booking_id],
   ['Event',r.event_type],
   ['Customer reason',r.customer_reason],
   ['Professional reason',r.worker_reason],
   ['Customer reports work completed',qfP5Reported(r.customer_reported_completed)],
   ['Customer follow-up',r.customer_followup_reason],
   ['Professional reports work completed',qfP5Reported(r.worker_reported_completed)],
   ['Professional follow-up',r.worker_followup_reason],
   ['Risk flags',r.risk_flags?JSON.stringify(r.risk_flags):'None'],
   ['Professional cases in last 30 days',r.worker_cases_last_30_days],
   ['Same customer-professional cases in last 30 days',r.pair_cases_last_30_days],
   ['Compensation paid',qfP5When(r.compensation_paid_at)],
   ['Decision',r.case_decision],
   ['Disciplinary action',r.disciplinary_action],
   ['Suspension until',qfP5When(r.suspension_until)],
   ['Admin note',r.admin_note]
 ];

 return <details>
   <summary>View case</summary>

   {details.map(([label,value])=>
     <p key={label}><strong>{label}: </strong>{qfP5Shown(value)}</p>
   )}

   {r.evidence_path&&<>
     <button type="button" className="btn bo bs" disabled={evidenceBusy}
       onClick={()=>void openEvidence()}>
       {evidenceBusy?'Loading evidence...':'View supporting photo'}
     </button>
     {evidence&&<p><a href={evidence} target="_blank" rel="noopener noreferrer">
       Open supporting photo
     </a></p>}
     {evidenceError&&<p role="alert">{evidenceError}</p>}
   </>}

   {r.investigation_status!=='closed'&&!r.case_decision&&
     <form onSubmit={resolve} style={{marginTop:12}}>
       <div className="fg">
         <label>Investigation decision
           <select required value={decision} onChange={e=>{
             setDecision(e.target.value);
             if(e.target.value!=='fraud')setDiscipline('none');
           }}>
             <option value="">Select decision</option>
             <option value="genuine">Genuine cancellation</option>
             <option value="fraud">Confirmed fraud</option>
             <option value="inconclusive">Insufficient evidence</option>
           </select>
         </label>
       </div>

       <div className="fg">
         <label>Admin note
           <textarea required minLength={5} maxLength={1000} rows={3}
             value={note} onChange={e=>setNote(e.target.value)}/>
         </label>
       </div>

       {decision==='fraud'&&<div className="fg">
         <label>Disciplinary action
           <select value={discipline} onChange={e=>setDiscipline(e.target.value)}>
             <option value="none">No disciplinary action</option>
             <option value="warning">Warning</option>
             <option value="suspension">Temporary suspension</option>
           </select>
         </label>
       </div>}

       {discipline==='suspension'&&<div className="fg">
         <label>Suspension hours (1-168)
           <input type="number" required min={1} max={168} step={1}
             value={hours} onChange={e=>setHours(e.target.value)}/>
         </label>
       </div>}

       {discipline!=='none'&&<div className="fg">
         <label>Message to professional
           <textarea required minLength={5} maxLength={500} rows={2}
             value={notice} onChange={e=>setNotice(e.target.value)}/>
         </label>
       </div>}

       <button type="submit" className="btn bt bs" disabled={busy}>
         {busy?'Resolving...':'Resolve investigation'}
       </button>
       <p role="status">{feedback}</p>
     </form>
   }
 </details>;
}

function QfPhase5JobWatch(){
 const [filter,setFilter]=useState('all');
 const [offset,setOffset]=useState(0);
 const [revision,setRevision]=useState(0);
 const [records,setRecords]=useState<QfPhase5Case[]>([]);
 const [total,setTotal]=useState(0);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const limit=20;

 useEffect(()=>{
   let current=true;

   async function load(){
     setLoading(true);
     setError('');

     try{
       const {data,error}=await getBrowserClient().rpc('qf_admin_job_watch',{
         p_filter:filter,
         p_limit:limit,
         p_offset:offset
       });

       if(error)throw error;
       if(data?.success===false)throw Error(data.message||'Access denied.');
       if(!current)return;

       const rows=Array.isArray(data?.records)?data.records as QfPhase5Case[]:[];
       const count=Number(data?.total||0);

       setRecords(rows);
       setTotal(count);

       if(!rows.length&&offset>0){
         setOffset(Math.max(0,Math.floor(Math.max(0,count-1)/limit)*limit));
       }
     }catch(e){
       if(current){
         setError(errorText(e));
         setRecords([]);
         setTotal(0);
       }
     }finally{
       if(current)setLoading(false);
     }
   }

   void load();
   return()=>{current=false};
 },[filter,offset,revision]);

 return <section aria-label="Job Watch">
   <div className="fbar qf-case-controls">
     <select aria-label="Filter Job Watch cases" value={filter} disabled={loading}
       onChange={e=>{setOffset(0);setFilter(e.target.value)}}>
       <option value="all">All cases</option>
       <option value="open">Open investigations</option>
       <option value="closed">Closed investigations</option>
       <option value="pending_compensation">Pending compensation</option>
       <option value="fraud">Confirmed fraud</option>
     </select>

     <button type="button" className="btn bo bs" disabled={loading}
       onClick={()=>setRevision(v=>v+1)}>Refresh</button>

     <button type="button" className="btn bo bs" disabled={loading||offset===0}
       onClick={()=>setOffset(v=>Math.max(0,v-limit))}>Previous</button>

     <button type="button" className="btn bo bs" disabled={loading||offset+limit>=total}
       onClick={()=>setOffset(v=>v+limit)}>Next</button>
   </div>

   <p className="qf-case-status" role="status">{loading?'Loading Job Watch...':error||`${records.length} shown / ${total} cases`}</p>

   <div className="tablewrap">
     <table>
       <thead><tr>
         <th>Booking / parties</th>
         <th>Quotation</th>
         <th>Investigation</th>
         <th>Details / actions</th>
       </tr></thead>
       <tbody>
         {!loading&&!error&&!records.length&&
           <tr>
        <td colSpan={4} className="qf-case-empty-cell">
            <div className="empty">
                <div className="empty-title">No matching Job Watch cases</div>
                <div className="empty-sub">Flagged cancellations and investigation cases will appear here.</div>
            </div>
        </td>
    </tr>}

         {!loading&&!error&&records.map(r=><tr key={r.id||r.booking_id}>
           <td>
             <strong>{r.service||'Service'}</strong>
             <p>Professional: {qfP5Shown(r.worker_name)}</p>
             <p>Customer: {qfP5Shown(r.customer_name)}</p>
             <p>{qfP5When(r.created_at)}</p>
           </td>

           <td>
             <p>Original: {qfP5Money(r.original_price)}</p>
             <p>Revised: {qfP5Money(r.revised_price)}</p>
             <p>Increase: {qfP5Money(r.price_increase)}</p>
    {Number(r.original_price)>0&&r.revised_price!=null&&
        <p>Quoted total change: {((r.revised_price-Number(r.original_price))/Number(r.original_price)*100).toFixed(1)}%</p>}
    {Array.isArray(r.risk_flags)&&r.risk_flags.includes('unusual_price_increase')&&
        <span className="badge badge-rejected">Suspicious increase</span>}
           </td>

           <td>
             <span className={'badge '+(r.investigation_status==='closed'?'badge-active':'badge-inactive')}>
               {(r.investigation_status||'not_required').replace(/_/g,' ').toUpperCase()}
             </span>
             <p>Compensation: {qfP5Shown(r.compensation_status)}</p>
             <p>{qfP5Money(r.compensation_amount)}</p>
           </td>

           <td>
             <QfPhase5CaseDetails record={r} onResolved={()=>setRevision(v=>v+1)}/>
           </td>
         </tr>)}
       </tbody>
     </table>
   </div>
 </section>;
}
