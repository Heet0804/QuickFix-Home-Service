'use client';

import {useEffect,useRef,useState,type FormEvent} from 'react';
import {getBrowserClient} from '../lib/supabase';
import {authorizeAdmin} from '../lib/auth';

type Row=Record<string,unknown>;

const txt=(value:unknown)=>value==null?'':String(value);

const err=(e:unknown)=>
 e&&typeof e==='object'&&'message' in e
 ?String(e.message)
 :'Request failed.';

const today=()=>
 new Intl.DateTimeFormat('sv-SE',{
  timeZone:'Asia/Kolkata',
  year:'numeric',
  month:'2-digit',
  day:'2-digit'
 }).format(new Date());

async function client(uid:string,admin=false){
 const sb=getBrowserClient();
 const v=await sb.auth.getUser();

 if(v.error||!v.data.user||v.data.user.id!==uid)
  throw Error('Session changed. Sign in again.');

 if(admin&&await authorizeAdmin(v.data.user)!=='authorized')
  throw Error('Admin authorization expired.');

 return sb;
}

export function observationLabel(row:Row,admin=false){
 if(row.observation_days==null)
  return 'Observation unavailable';

 const days=Number(row.observation_days)+' / '+
  (admin?3:Number(row.required_days)||3)+' days';

 const labels:Record<string,string>={
  approved_leave:'Approved leave',
  leave_review_pending:'Leave review pending',
  review_required:'Review required',
  observing:'Observing'
 };

 const status=admin
  ?txt(row.observation_status)
  :row.pending_leave_review
   ?'leave_review_pending'
   :row.eligible_for_review
    ?'review_required'
    :txt(row.status);

 return days+(labels[status]?' - '+labels[status]:'');
}

export function WorkerObservation({uid}:{uid:string}){
 const [label,setLabel]=useState('Loading...');

 useEffect(()=>{
  let active=true;

  void (async()=>{
   try{
    const sb=await client(uid);
    const r=await sb.rpc(
     'qf_get_emergency_observation',
     {p_worker_id:uid}
    );

    if(r.error)throw r.error;

    if(active)
     setLabel(observationLabel((r.data||{}) as Row));
   }catch{
    if(active)setLabel('Observation unavailable');
   }
  })();

  return()=>{active=false};
 },[uid]);

 return <div className="es-detail-row">
  <span>Emergency observation</span>
  <strong>{label}</strong>
 </div>;
}

function useLeaves(uid:string,admin:boolean){
 const [rows,setRows]=useState<Row[]>([]);
 const [loading,setLoading]=useState(true);
 const [message,setMessage]=useState('');
 const generation=useRef(0);

 async function load(){
  const run=++generation.current;

  setLoading(true);
  setMessage('');
  setRows([]);

  try{
   const sb=await client(uid,admin);
   const all:Row[]=[];

   for(let start=0;;start+=100){
    const r=await sb.rpc('qf_list_worker_leaves')
     .range(start,start+99);

    if(r.error)throw r.error;

    const part=(r.data||[]) as Row[];

    all.push(...part);

    if(run!==generation.current)return;
    if(part.length<100)break;
   }

   if(run===generation.current)
    setRows(admin?all:all.filter(r=>r.worker_id===uid));

  }catch(e){
   if(run===generation.current)setMessage(err(e));
  }finally{
   if(run===generation.current)setLoading(false);
  }
 }

 useEffect(()=>{
  void load();

  return()=>{generation.current++};
 },[uid,admin]);

 return {rows,loading,message,load};
}

export function WorkerLeavePage({
 uid,close
}:{
 uid:string;
 close:()=>void;
}){
 const leaves=useLeaves(uid,false);

 const [from,setFrom]=useState(today);
 const [to,setTo]=useState(today);
 const [reason,setReason]=useState('');
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);

 const guard=useRef(false);
 const alive=useRef(true);

 useEffect(()=>{
  alive.current=true;
  return()=>{alive.current=false};
 },[]);

 async function submit(e:FormEvent){
  e.preventDefault();

  if(guard.current)return;

  if(
   !from||!to||
   from<today()||to<from||
   !reason.trim()||
   reason.trim().length>1000
  ){
   setMessage('Enter valid dates and a reason.');
   return;
  }

  guard.current=true;
  setBusy(true);
  setMessage('Submitting...');

  try{
   const sb=await client(uid);

   const result=await sb.rpc('qf_submit_worker_leave',{
    p_from_date:from,
    p_to_date:to,
    p_reason:reason.trim()
   });

   if(result.error||result.data?.success!==true)
    throw result.error||
     Error(result.data?.error||'Leave request not saved.');

   if(!alive.current)return;

   setReason('');
   setMessage('Leave request submitted for admin review.');

   await leaves.load();

  }catch(e){
   if(alive.current)setMessage(err(e));
  }finally{
   guard.current=false;
   if(alive.current)setBusy(false);
  }
 }

  useEffect(()=>{
   const dialog=document.getElementById('qfLeaveDialog') as HTMLDialogElement|null;
   if(dialog&&!dialog.open) dialog.showModal();
   document.getElementById('qfLeaveTitle')?.focus({
      preventScroll:true
   });
   return ()=>{
     if(dialog?.open) dialog.close();
   };
 },[]);

 return <dialog id="qfLeaveDialog"
                className="modal"
                aria-labelledby="qfLeaveTitle"
                onCancel={event=>{
                  event.preventDefault();
                  if(!busy) close();
                }}>
 <section id="qfLeavePage"
          className="qf-leave-page"
          aria-labelledby="qfLeaveTitle">

   <header className="qf-leave-header">
     <h1 id="qfLeaveTitle" tabIndex={-1}>Leave Management</h1>
     <button type="button" className="qf-leave-back"
             disabled={busy} onClick={close}>
       Close
     </button>
   </header>

   <section className="qf-leave-card qf-leave-form"
            aria-labelledby="qfLeaveFormTitle">
     <h2 id="qfLeaveFormTitle">Request Leave</h2>

     <form onSubmit={submit}>
       <p className="es-dialog-note">
         Both dates are inclusive. Approved leave covers
         the full selected dates.
       </p>

       <div className="qf-leave-dates">
         <div>
           <label htmlFor="qfLeaveFrom">From Date</label>
           <input className="qreq-input"
                  id="qfLeaveFrom"
                  type="date"
                  required
                  min={today()}
                  value={from}
                  disabled={busy}
                  onChange={e=>{
                    const v=e.target.value;
                    setFrom(v);
                    if(to<v)setTo(v);
                  }}/>
         </div>

         <div>
           <label htmlFor="qfLeaveTo">To Date</label>
           <input className="qreq-input"
                  id="qfLeaveTo"
                  type="date"
                  required
                  min={from||today()}
                  value={to}
                  disabled={busy}
                  onChange={e=>setTo(e.target.value)}/>
         </div>
       </div>

       <label htmlFor="qfLeaveReason">Reason</label>
       <textarea className="qreq-input"
                 id="qfLeaveReason"
                 rows={4}
                 maxLength={1000}
                 required
                 value={reason}
                 disabled={busy}
                 onChange={e=>setReason(e.target.value)}/>

       <div className="modal-acts">
         <button className="mbtn-primary"
                 disabled={busy}
                 type="submit">
           Submit Request
         </button>
       </div>
     </form>

     <p className="es-dialog-note" role="status">
       {message}
     </p>
   </section>

   <section className="qf-leave-card qf-leave-observation"
            aria-label="Emergency observation">
     <h2>Emergency Observation</h2>
     <WorkerObservation uid={uid}/>
   </section>

   <section className="qf-leave-card qf-leave-history"
            aria-labelledby="qfLeaveHistoryTitle">

     <div className="qf-leave-card-header">
       <h2 id="qfLeaveHistoryTitle">Leave History</h2>
       <button type="button"
               className="cal-nav-btn"
               onClick={()=>void leaves.load()}
               disabled={leaves.loading||busy}>
         Refresh
       </button>
     </div>

     <div aria-live="polite">
       {leaves.loading
         ? 'Loading leave history...'
         : leaves.message
           || (!leaves.rows.length
             ? 'No leave requests yet.'
             : leaves.rows.map(r=>
                 <div className="cal-booking-list"
                      key={txt(r.id)}>
                   <strong>
                     {txt(r.from_date)} - {txt(r.to_date)}
                     {' | '}{txt(r.status)}
                   </strong>
                   <p className="es-dialog-note">
                     {txt(r.reason)}
                   </p>
                   {!!r.admin_remarks&&
                     <p className="es-dialog-note">
                       Admin remarks: {txt(r.admin_remarks)}
                     </p>
                   }
                 </div>
               )
             )
       }
     </div>
   </section>
 </section>
 </dialog>;
}

export function AdminLeaveRequests({
 uid,workers
}:{
 uid:string;
 workers:Row[];
}){
 const leaves=useLeaves(uid,true);

 const [filter,setFilter]=useState('');

 const [selected,setSelected]=useState<{
  id:string;
  decision:'approved'|'rejected';
 }|null>(null);

 const [remarks,setRemarks]=useState('');
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);

 const guard=useRef(false);
 const alive=useRef(true);

 useEffect(()=>{
  alive.current=true;
  return()=>{alive.current=false};
 },[]);

 const rows=leaves.rows.filter(
  r=>!filter||r.status===filter
 );

 async function review(e:FormEvent){
  e.preventDefault();

  if(
   guard.current||!selected||
   !remarks.trim()||
   remarks.trim().length>1000
  )return;

  guard.current=true;
  setBusy(true);
  setMessage('Saving decision...');

  try{
   const sb=await client(uid,true);

   const result=await sb.rpc('qf_review_worker_leave',{
    p_leave_id:selected.id,
    p_decision:selected.decision,
    p_remarks:remarks.trim()
   });

   if(result.error||result.data?.success!==true)
    throw result.error||
     Error(result.data?.error||'Decision not saved.');

   if(!alive.current)return;

   setSelected(null);
   setRemarks('');
   setMessage('');

   await leaves.load();

  }catch(e){
   if(alive.current)setMessage(err(e));
  }finally{
   guard.current=false;
   if(alive.current)setBusy(false);
  }
 }

 return <>
  <div className="em-heading">
   <h2>Leave Requests</h2>
   <p>Review professional leave requests and their history.</p>
  </div>

  <div className="em-panel">
   <label htmlFor="qfLeaveFilter">Status</label>
   <select
    className="finput"
    id="qfLeaveFilter"
    value={filter}
    onChange={e=>setFilter(e.target.value)}
   >
    <option value="">All</option>
    <option value="pending">Pending</option>
    <option value="approved">Approved</option>
    <option value="rejected">Rejected</option>
   </select>

   <button
    type="button"
    className="btn bo bs"
    disabled={leaves.loading||busy}
    onClick={()=>void leaves.load()}
   >Refresh</button>

   <p role="status">
    {leaves.loading?'Loading leave requests...':leaves.message}
   </p>
  </div>

  <div className="tablewrap">
   <table>
    <thead>
     <tr>
      {[
       'Professional','From Date','To Date',
       'Reason','Status','Admin remarks','Actions'
      ].map(s=><th key={s}>{s}</th>)}
     </tr>
    </thead>

    <tbody>
     {rows.map(r=>{
      const w=workers.find(w=>w.id===r.worker_id);

      return <tr key={txt(r.id)}>
       <td>
        {[w?.name,w?.skill].filter(Boolean)
         .map(txt).join(' - ')||'Professional'}
       </td>
       <td>{txt(r.from_date)}</td>
       <td>{txt(r.to_date)}</td>
       <td>{txt(r.reason)}</td>
       <td>{txt(r.status)}</td>
       <td>{txt(r.admin_remarks)||'—'}</td>

       <td>
        {r.status==='pending'
         ?(['approved','rejected'] as const).map(decision=>
          <button
           type="button"
           key={decision}
           disabled={busy}
           className="btn bo bs"
           onClick={()=>{
            setSelected({id:txt(r.id),decision});
            setRemarks('');
            setMessage('');
           }}
          >
           {decision==='approved'?'Approve':'Reject'}
          </button>
         )
         :'Reviewed'}
       </td>
      </tr>;
     })}

     {!leaves.loading&&!rows.length&&
      <tr><td colSpan={7}>No matching leave requests.</td></tr>}
    </tbody>
   </table>
  </div>

  {selected&&
   <dialog
    className="em-disciplinary-dialog"
    aria-label="Review leave request"
    ref={el=>{if(el&&!el.open)el.showModal()}}
    onClose={()=>setSelected(null)}
    onCancel={e=>{if(busy)e.preventDefault()}}
   >
    <div className="em-disc-header">
     <h3>
      {selected.decision==='approved'
       ?'Approve leave request'
       :'Reject leave request'}
     </h3>

     <button
      type="button"
      className="em-disc-close"
      disabled={busy}
      aria-label="Close"
      onClick={()=>setSelected(null)}
     >×</button>
    </div>

    <form className="em-disc-review" onSubmit={review}>
     <label htmlFor="qfAdminLeaveRemarks">Admin remarks</label>

     <textarea
      id="qfAdminLeaveRemarks"
      rows={3}
      maxLength={1000}
      required
      value={remarks}
      disabled={busy}
      onChange={e=>setRemarks(e.target.value)}
     />

     <p role="status" className="em-disc-message">
      {message}
     </p>

     <button className="btn bo" disabled={busy} type="submit">
      {selected.decision==='approved'?'Approve':'Reject'}
     </button>
    </form>
   </dialog>}
 </>;
}
