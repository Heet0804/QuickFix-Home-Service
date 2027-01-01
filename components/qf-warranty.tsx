'use client';

import {useEffect,useRef,useState,type FormEvent} from 'react';
import {getBrowserClient} from '../lib/supabase';

type Role='customer'|'worker'|'admin';

type Claim={
 id:string;
 booking_id:string;
 customer_id:string;
 worker_id:string;
 service:string|null;
 description:string;
 status:string;
 warranty_expires_at:string;
 created_at:string;
 updated_at:string;
 admin_note:string|null;
 worker_note:string|null;
 customer_note:string|null;
};

type Candidate={
 id:string;
 service:string|null;
 status:string;
 worker_id:string|null;
 completed_at:string|null;
 payment_method:string|null;
 price:number|null;
 qf_paid_at:string|null;
 pass_used:boolean|null;
 pass_id:number|null;
 workload_revision:{state?:string}|null;
};

type History={
 actor_role:string;
 action:string;
 note:string|null;
 created_at:string;
};

const states:Record<string,string>={
 submitted:'Awaiting admin review',
 approved:'Rework approved',
 rework_reported:'Awaiting customer confirmation',
 needs_review:'Further review required',
 resolved:'Resolved',
 rejected:'Not covered'
};

const actions:Record<string,string>={
 approve:'Approve free rework',
 reject:'Reject warranty claim',
 admin_resolve:'Resolve after verification',
 report_reworked:'Report rework completed',
 report_unavailable:'Unable to complete rework',
 confirm_fixed:'Confirm issue fixed',
 report_not_fixed:'Issue still not fixed'
};

const when=(v:string|null|undefined)=>v?new Date(v).toLocaleString('en-IN'):'Not available';

function message(e:unknown){
 return e&&typeof e==='object'&&'message' in e
   ?String(e.message):'Warranty request failed.';
}

function allowed(role:Role,status:string):string[]{
 if(role==='admin'){
   if(status==='submitted')return ['approve','reject'];
   if(status==='needs_review')return ['approve','reject','admin_resolve'];
   if(status==='rework_reported')return ['admin_resolve'];
 }

 if(role==='worker'&&status==='approved'){
   return ['report_reworked','report_unavailable'];
 }

 if(role==='customer'&&status==='rework_reported'){
   return ['confirm_fixed','report_not_fixed'];
 }

 return [];
}

function eligible(b:Candidate){
 const completed=Date.parse(b.completed_at||'');
 const end=completed+168*3600000;

 if(!b.worker_id||b.status!=='Completed'||!Number.isFinite(end)||
    Date.now()<completed||Date.now()>end||
    b.workload_revision?.state==='pending')return false;

 return b.payment_method==='cash'||
   (b.payment_method==='gpay'&&(b.price===0||!!b.qf_paid_at))||
   (b.payment_method==='Service Pass'&&(b.pass_used===true||b.pass_id!=null));
}

function Line({label,value}:{label:string;value:unknown}){
 if(value===null||value===undefined||value==='')return null;
 return <p><strong>{label}: </strong>{String(value)}</p>;
}

function HistoryPanel({claimId,role}:{claimId:string;role:Role}){
 const [history,setHistory]=useState<History[]>([]);
 const [open,setOpen]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');

 async function load(){
   setOpen(true);
   setBusy(true);
   setError('');

   try{
     const {data,error}=await getBrowserClient()
       .from('qf_warranty_history')
       .select('actor_role,action,note,created_at')
       .eq('claim_id',claimId)
       .order('created_at',{ascending:false})
       .limit(50);

     if(error)throw error;
     setHistory((data||[]) as History[]);
   }catch(e){
     setError(message(e));
   }finally{
     setBusy(false);
   }
 }

 return <>
   <button type="button"
     className={role==='worker'?'mbtn-secondary':'btn bo'}
     disabled={busy}
     onClick={()=>void load()}>
     {busy?'Loading history...':'View claim history'}
   </button>

   {open&&<div>
     {error&&<p role="alert">{error}</p>}
     {!busy&&!error&&!history.length&&<p>No history available.</p>}

     {history.map((h,i)=><div key={h.created_at+'-'+i}>
       <Line label={h.actor_role+' - '+when(h.created_at)}
         value={actions[h.action]||h.action}/>
       <Line label="Note" value={h.note}/>
     </div>)}
   </div>}
 </>;
}

function ClaimCard({
 claim:c,role,onSaved,customerName,workerName
}:{
 claim:Claim;
 role:Role;
 onSaved:()=>void;
 customerName?:string;
 workerName?:string;
}){
 const [action,setAction]=useState('');
 const [note,setNote]=useState('');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const lock=useRef(false);

 const options=allowed(role,c.status);

 const primary=role==='worker'?'mbtn-primary':
   role==='admin'?'btn bt':'btn bp';

 const inputClass=role==='worker'?'qreq-input':'finput';
 const selectClass=role==='worker'?'qreq-input':'fselect';

 async function submit(e:FormEvent<HTMLFormElement>){
   e.preventDefault();

   if(lock.current||!options.includes(action))return;
   if(!window.confirm('Confirm this warranty action?'))return;

   lock.current=true;
   setBusy(true);
   setError('');

   try{
     const {data,error}=await getBrowserClient()
       .rpc('qf_update_warranty',{
         p_claim_id:c.id,
         p_action:action,
         p_note:note.trim()
       });

     if(error)throw error;
     if(data?.success===false)throw Error(data.message||data.error||'Warranty update failed.');

     setAction('');
     setNote('');
     onSaved();
   }catch(e){
     setError(message(e));
   }finally{
     lock.current=false;
     setBusy(false);
   }
 }

 return <article
   className={role==='worker'?'job-card':role==='customer'?'cbox':'tablewrap'}
   style={{padding:12,margin:'8px 0'}}>

   <details>
     <summary>{c.service||'Service'} - {states[c.status]||c.status}</summary>

     <Line label="Booking ID" value={c.booking_id}/>
     <Line label="Issue reported" value={c.description}/>
     <Line label="Claim submitted" value={when(c.created_at)}/>
     <Line label="Warranty deadline" value={when(c.warranty_expires_at)}/>

     {role==='admin'&&<>
       <Line label="Customer" value={customerName||c.customer_id}/>
       <Line label="Professional" value={workerName||c.worker_id}/>
     </>}

     <Line label="Admin decision / arrangements" value={c.admin_note}/>
     <Line label="Professional response" value={c.worker_note}/>
     <Line label="Customer response" value={c.customer_note}/>
     <Line label="Last updated" value={when(c.updated_at)}/>

     {['approved','rework_reported','needs_review'].includes(c.status)&&
       <p>Approved original-issue rework: no additional labour or visiting fee.</p>}

     <HistoryPanel claimId={c.id} role={role}/>

     {!!options.length&&<form onSubmit={submit}>
       <div className="fg">
         <label>Warranty action
           <select className={selectClass} required
             value={action} onChange={e=>setAction(e.target.value)}>
             <option value="">Choose action</option>
             {options.map(a=><option key={a} value={a}>{actions[a]}</option>)}
           </select>
         </label>
       </div>

       <div className="fg">
         <label>
           {role==='admin'
             ?'Decision and rework arrangements (shared with both parties)'
             :'Response'}
           <textarea className={inputClass}
             required={action!=='confirm_fixed'}
             minLength={action==='confirm_fixed'?0:5}
             maxLength={1500}
             rows={3}
             value={note}
             onChange={e=>setNote(e.target.value)}/>
         </label>
       </div>

       <button type="submit" className={primary} disabled={busy}>
         {busy?'Saving...':'Submit response'}
       </button>
       {error&&<p role="alert">{error}</p>}
     </form>}
   </details>
 </article>;
}

function RequestCard({booking:b,onSaved}:{
 booking:Candidate;
 onSaved:()=>void;
}){
 const [description,setDescription]=useState('');
 const [requestOpen,setRequestOpen]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const lock=useRef(false);

 async function submit(e:FormEvent<HTMLFormElement>){
   e.preventDefault();
   if(lock.current)return;

   lock.current=true;
   setBusy(true);
   setError('');

   try{
     const {data,error}=await getBrowserClient()
       .rpc('qf_request_warranty',{
         p_booking_id:b.id,
         p_description:description.trim()
       });

     if(error)throw error;
     if(data?.success===false)throw Error(data.message||data.error||'Warranty request failed.');

     onSaved();
   }catch(e){
     setError(message(e));
   }finally{
     lock.current=false;
     setBusy(false);
   }
 }

 const expires=new Date(Date.parse(b.completed_at||'')+168*3600000).toISOString();

 return <div style={{marginTop:6}}>
   <p style={{fontSize:'.8rem',color:'var(--text2)',margin:'4px 0 12px'}}>
     Valid until {new Date(expires).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}
   </p>

   <button type="button" className="btn bo"
     style={{width:'100%',fontSize:'.85rem',padding:'11px'}}
     onClick={()=>setRequestOpen(true)}>
     Request Rework
   </button>

   {requestOpen&&
     <div className="modal-bg on"
       onClick={e=>{if(e.target===e.currentTarget&&!busy)setRequestOpen(false);}}>
       <div role="dialog" aria-modal="true" aria-label="Request Rework"
         style={{width:'min(90vw,440px)',maxHeight:'85dvh',overflow:'auto',background:'var(--bg)',color:'var(--text)',border:'1px solid var(--border)',borderRadius:14,padding:20}}>
         <h3 style={{margin:'0 0 16px',fontSize:'1.1rem'}}>Request Rework</h3>
         <form onSubmit={submit}>
     <div className="fg">
       <label className="flabel">Describe the original service issue
         <textarea className="finput" required
           minLength={10} maxLength={1500} rows={3}
           value={description}
           onChange={e=>setDescription(e.target.value)}/>
       </label>
     </div>

     <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:10,marginTop:14}}>
           <button type="button" className="btn bo"
           style={{width:'100%',minHeight:42,margin:0,padding:'10px 6px',fontSize:'.85rem',textAlign:'center',display:'flex',alignItems:'center',justifyContent:'center'}}
           disabled={busy} onClick={()=>setRequestOpen(false)}>Close</button>
           <button style={{width:"100%",minHeight:42,margin:0,padding:"10px 6px",fontSize:".85rem",textAlign:"center",display:"flex",alignItems:"center",justifyContent:"center"}} type="submit" className="btn bp" disabled={busy}>
       {busy?'Submitting...':'Request Rework'}
     </button>
         </div>
       </form>
       </div>
     </div>}
 </div>;
}

export default function QfWarrantyPanel({
 role,userId,bookingId
}:{
 role:Role;
 userId:string;
 bookingId?:string;
}){
 const scoped=role==='customer'?bookingId:undefined;
 const [open,setOpen]=useState(false);
 const [filter,setFilter]=useState(role==='customer'?'all':'open');
 const [offset,setOffset]=useState(0);
 const [revision,setRevision]=useState(0);
 const [claims,setClaims]=useState<Claim[]>([]);
 const [candidates,setCandidates]=useState<Candidate[]>([]);
 const [customers,setCustomers]=useState<Record<string,string>>({});
 const [workers,setWorkers]=useState<Record<string,string>>({});
 const [total,setTotal]=useState(0);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');

 const limit=20;
 const secondary=role==='worker'?'mbtn-secondary':'btn bo';

 useEffect(()=>{
   if(!userId)return;
   let current=true;

   async function load(){
     setLoading(true);
     setError('');

     try{
       const sb=getBrowserClient();
       let query=sb.from('qf_warranty_claims').select('*',{count:'exact'});

       if(role==='customer')query=query.eq('customer_id',userId);
       if(scoped)query=query.eq('booking_id',scoped);
       if(role==='worker')query=query.eq('worker_id',userId);

       if(filter==='open'){
         query=query.in('status',['submitted','approved','rework_reported','needs_review']);
       }

       if(filter==='closed'){
         query=query.in('status',['resolved','rejected']);
       }

       const result=await query
         .order('created_at',{ascending:false})
         .range(offset,offset+limit-1);

       if(result.error)throw result.error;
       if(!current)return;

       const records=(result.data||[]) as Claim[];
       const count=result.count||0;

       setClaims(records);
       setTotal(count);

       if(!records.length&&offset>0){
         setOffset(Math.max(0,Math.floor(Math.max(0,count-1)/limit)*limit));
         return;
       }

       if(role==='admin'&&records.length){
         const [cr,wr]=await Promise.all([
           sb.from('users').select('id,name')
             .in('id',[...new Set(records.map(r=>r.customer_id))]),
           sb.from('workers').select('id,name')
             .in('id',[...new Set(records.map(r=>r.worker_id))])
         ]);

         if(current){
           setCustomers(Object.fromEntries((cr.data||[]).map(r=>[r.id,r.name])));
           setWorkers(Object.fromEntries((wr.data||[]).map(r=>[r.id,r.name])));
         }
       }

       if(role==='customer'){
         let bookingQuery=sb.from('bookings')
           .select('id,service,status,worker_id,completed_at,payment_method,price,qf_paid_at,pass_used,pass_id,workload_revision')
           .eq('user_id',userId)
           .eq('status','Completed')
           .gte('completed_at',new Date(Date.now()-168*3600000).toISOString())
           .order('completed_at',{ascending:false})
           .limit(100);
         if(scoped)bookingQuery=bookingQuery.eq('id',scoped);
         const bookingResult=await bookingQuery;

         if(bookingResult.error)throw bookingResult.error;

         const available=((bookingResult.data||[]) as Candidate[]).filter(eligible);

         if(available.length){
           const existing=await sb.from('qf_warranty_claims')
             .select('booking_id')
             .in('booking_id',available.map(b=>b.id));

           if(existing.error)throw existing.error;

           const claimed=new Set((existing.data||[]).map(c=>c.booking_id));

           if(current)setCandidates(available.filter(b=>!claimed.has(b.id)));
         }else if(current){
           setCandidates([]);
         }
       }
     }catch(e){
       if(current){
         setError(message(e));
         setClaims([]);
         setCandidates([]);
       }
     }finally{
       if(current)setLoading(false);
     }
   }

   void load();

   return()=>{current=false};
 },[role,userId,filter,offset,revision,scoped]);

 useEffect(()=>{
   if(open)return;

   const timer=window.setInterval(()=>setRevision(v=>v+1),30000);
   return()=>window.clearInterval(timer);
 },[open]);

 function refresh(){
   setRevision(v=>v+1);
 }

 if(scoped&&!error&&!claims.length&&!candidates.length)return null;

 return <details
   className={scoped?'qf-scoped-warranty-ui':role==='admin'?'qf-admin-warranty':role==='worker'?'qf-worker-warranty':undefined}
   open={role==='admin'||scoped?true:undefined}
   style={scoped?{margin:'14px 0 0',padding:'14px 0 0',border:0,borderTop:'1px solid var(--border)',background:'transparent',color:'var(--text)',fontSize:'.88rem',lineHeight:1.5}:{margin:'16px 0'}}
   onToggle={e=>setOpen(e.currentTarget.open)}>

   <summary
     hidden={role==='admin'}
     className={role==='admin'?'sec-title':undefined}
     style={scoped?{cursor:'default',listStyle:'none',fontSize:'.95rem',fontWeight:700,color:'var(--text)'}:{cursor:'pointer'}}
     onClick={e=>{if(scoped)e.preventDefault();}}>
     {role==='admin'?'Warranty claims':scoped?'7-Day Service Warranty':'7-day rework warranty'}
     {total>0?' ('+total+')':''}
   </summary>

   {!scoped&&   <p>
     {role==='customer'
       ?(scoped?'Request rework for an eligible service issue within 7 days. Approved rework has no additional labour charge.':'Request support within 7 days of completing an eligible QuickFix booking. Approved rework of the original service issue has no additional labour or visiting fee.')
       :role==='worker'
         ?'Approved rework of the original issue is free of additional labour charges.'
         :'Review original service defects and coordinate approved rework without additional labour or visiting charges.'}
   </p>}

   {!scoped&&   <div className={role==='admin'?'fbar qf-case-controls':role==='worker'?'qf-warranty-controls':'actionrow'} style={{display:'flex',flexWrap:'wrap',gap:8}}>
     <select
       className={role==='worker'?'qreq-input':'fselect'}
       hidden={!!scoped}
       aria-label="Filter warranty claims"
       disabled={loading}
       value={filter}
       onChange={e=>{setOffset(0);setFilter(e.target.value)}}>
       <option value="all">All claims</option>
       <option value="open">Active claims</option>
       <option value="closed">Closed claims</option>
     </select>

     <button type="button" className={secondary} disabled={loading}
       onClick={refresh}>Refresh</button>

     <button type="button" className={secondary}
       hidden={!!scoped||(role==='worker'&&offset===0)}
       disabled={loading||offset===0}
       onClick={()=>setOffset(v=>Math.max(0,v-limit))}>Previous</button>

     <button type="button" className={secondary}
       hidden={!!scoped||(role==='worker'&&offset+limit>=total)}
       disabled={loading||offset+limit>=total}
       onClick={()=>setOffset(v=>v+limit)}>Next</button>
   </div>}

   <p className={role==='admin'?'qf-case-status':undefined} role="status">
     {loading?'Loading warranty claims...':error||(scoped?'':role==='worker'?(total?total+' claim'+(total===1?'':'s'):''):`${claims.length} shown / ${total} claims`)}
   </p>

   {!error&&role==='customer'&&!!candidates.length&&<section>
     {!scoped&&<strong>Eligible completed bookings</strong>}

     {candidates.map(b=><RequestCard key={b.id}
       booking={b} onSaved={refresh}/>)}
   </section>}

   {!error&&claims.map(c=><ClaimCard
     key={c.id+'-'+c.status}
     claim={c}
     role={role}
     customerName={customers[c.customer_id]}
     workerName={workers[c.worker_id]}
     onSaved={refresh}/>)}

   {!scoped&&!loading&&!error&&!claims.length&&(
        role==='admin'
        ? <div className="tablewrap">
            <div className="empty">
                <div className="empty-title">No matching warranty claims</div>
            </div>
          </div>
        : <p className={role==='worker'?'qf-warranty-empty':undefined}>{role==='worker'?'No warranty claims for this filter.':'No matching warranty claims.'}</p>
    )}

 </details>;
}