'use client';
import { qfSvgText } from "@/lib/original-svg-icons";


import {useEffect,useRef,useState} from 'react';
import {getBrowserClient} from '../../lib/supabase';
import {money,type Booking} from './dashboard-logic';
import {BreakdownView,savedParts,type Parts} from './quote-breakdown';
import type {ServiceRequest,Quote,Achievement} from './dashboard-views';

import {
 validQuote,canWithdraw,validResponse,negotiationFixed,retryDelay,
 workloadText,whole,ACHIEVEMENTS,achievementUnlocked,
 type AchievementStats
} from './worker-extra-logic';

type Snapshot={
 worker:{id:string;skill?:string;preferred_language?:string};
 requests:ServiceRequest[];
 quotes:Quote[];
 bookings:Booking[];
 available:Booking[];
 achievements:Achievement[];
 stats:{
  completed_jobs?:number;
  rating?:number|null;
  reliability_score?:number|null;
  activity_score?:number;
  worker_score?:number;
 };
};

type EventRow={
 id:string|number;
 sender_role:string;
 action:string;
 amount?:number|null;
 round?:number;
 created_at:string;
};

type Negotiation={quote:Quote;events:EventRow[]};

type TranslationState={
 context:string;
 values:Record<string,string>;
 pending:string[];
};

async function verifiedClient(id:string){
 const sb=getBrowserClient();
 const v=await sb.auth.getUser();

 if(v.error||v.data.user?.id!==id)
  throw Error('Your session has changed. Please log in again.');

 return sb;
}

function message(e:unknown){
 return e&&typeof e==='object'&&'message' in e?
  String(e.message):'Unable to complete the request.';
}

export function useWorkerQuotations(
 source:Snapshot|null,
 effective:boolean,
 emergency:boolean,
 blocked:boolean,
 leaving:()=>boolean,
 refresh:()=>Promise<void>,
 notify:(m:string)=>void
){
 const id=source?.worker.id||'';
 const lang=String(source?.worker.preferred_language||'en').toLowerCase();
 const context=id+':'+lang;

 const latest=useRef({source,effective,emergency,blocked,leaving});
 latest.current={source,effective,emergency,blocked,leaving};

 const lock=useRef(false);
 const [busy,setBusy]=useState(false);
 const [selected,setSelected]=useState('');
 const [data,setData]=useState<Negotiation|null>(null);
 const [error,setError]=useState('');
 const [revision,setRevision]=useState(0);
 const [confirm,setConfirm]=useState(false);

 const [translation,setTranslation]=useState<TranslationState>({
  context:'',values:{},pending:[]
 });

 const current=()=>latest.current.source?.worker.id===id&&
  !latest.current.leaving();

 function close(){
  if(!lock.current){
   setSelected('');
   setData(null);
   setConfirm(false);
   setError('');
  }
 }

 function open(quoteId:string){
  if(lock.current||blocked||!current())return;
  setData(null);
  setError('');
  setConfirm(false);
  setSelected(quoteId);
 }

 useEffect(()=>{
  setSelected('');
  setData(null);
  setConfirm(false);
  setError('');
 },[id]);

 useEffect(()=>{
  if(!id||!selected)return;

  let alive=true,running=false;
  const controller=new AbortController();

  async function load(){
   if(running||!alive||!current()||lock.current)return;
   running=true;

   try{
    const sb=await verifiedClient(id);

    const q=await sb.from('quotes')
     .select('*').eq('id',selected)
     .eq('worker_id',id)
     .abortSignal(controller.signal).single();

    if(q.error||!q.data)
     throw q.error||Error('Quotation unavailable.');

    const h=await sb.from('quote_negotiation_history')
     .select('id,sender_role,action,amount,round,created_at')
     .eq('quote_id',selected)
     .order('id',{ascending:true})
     .abortSignal(controller.signal);

    if(h.error)throw h.error;

    if(alive&&current()&&!lock.current){
     setData({
      quote:q.data as Quote,
      events:(h.data||[]) as EventRow[]
     });
     setError('');
    }
   }catch(e){
    if(alive&&current())setError(message(e));
   }finally{running=false;}
  }

  void load();

  const timer=setInterval(()=>void load(),5000);

  return ()=>{
   alive=false;
   controller.abort();
   clearInterval(timer);
  };
 },[id,selected,revision]);

 async function run(
  fn:(sb:Awaited<ReturnType<typeof verifiedClient>>)=>Promise<void>
 ){
  if(lock.current||latest.current.blocked||!id||!current())return;

  lock.current=true;
  setBusy(true);

  try{
   const sb=await verifiedClient(id);
   if(!current()||latest.current.blocked)return;
   await fn(sb);
   return true;
  }catch(e){
   if(current())notify('⚠️ '+message(e));
  }finally{
   if(current()){
    try{await refresh();}catch{}
    setRevision(v=>v+1);
   }
   lock.current=false;
   setBusy(false);
  }
 }

 async function submit(requestId:string,n:unknown,parts:Parts){
  return run(async sb=>{
   const state=latest.current;
   const r=state.source?.requests.find(x=>x.id===requestId);
   const q=state.source?.quotes.find(x=>x.request_id===requestId);

   if(!state.effective||!r||r.status!=='open'||
    Date.parse(r.expires_at)<=Date.now()||
    Boolean(r.is_emergency)!==state.emergency)
     throw Error('This request is no longer available during your shift.');

   if(!validQuote(n,q))
    throw Error('Enter a whole amount between ₹1 and ₹100000, no higher than your previous quotation.');

   const result=await sb.rpc('submit_quote_itemized',{
    p_request_id:requestId,p_breakdown:parts
   });

   if(result.error||!result.data?.success)
    throw result.error||Error(result.data?.error||'Quotation failed.');

   if(current())notify('✅ Quotation submitted successfully!');
  });
 }

 async function declinePreferred(requestId:string){
  return run(async sb=>{
   const eligible=()=>{
    const state=latest.current;
    const r=state.source?.requests.find(x=>x.id===requestId);

    return state.effective&&!!r&&
     r.status==='open'&&
     Date.parse(r.expires_at)>Date.now()&&
     Boolean(r.is_emergency)===state.emergency&&
     Number(r.preference_fee)>0&&
     !state.source?.quotes.some(q=>q.request_id===requestId);
   };

   if(!eligible())
    throw Error('Preferred request is no longer available.');

   if(!window.confirm(
    'Decline this preferred request? It will be offered to other eligible professionals.'
   ))return;

   if(!current()||!eligible())return;

   const result=await sb.rpc('qf_decline_preferred_request',{
    p_request_id:requestId
   });

   if(result.error||result.data?.success!==true)
    throw result.error||
     Error(result.data?.error||'Unable to decline request.');

   if(current())
    notify('Preferred request released to eligible professionals.');
  });
 }

 async function respond(
  action:'accept'|'decline'|'requote',
  expected:number,n:unknown
 ){
  const shown=data?.quote;

  if(!shown||shown.id!==selected||
   !validResponse(shown,action,expected,n))return;

  return run(async sb=>{
   const fresh=await sb.from('quotes').select('*')
    .eq('id',shown.id).eq('worker_id',id).single();

   if(fresh.error||!fresh.data)
    throw fresh.error||Error('Quotation unavailable.');

   if(!current())return;

   if(!validResponse(fresh.data as Quote,action,expected,n)||
    Number(fresh.data.round)!==Number(shown.round)||
    Number(fresh.data.amount)!==Number(shown.amount))
     throw Error('Customer offer changed. Review the latest offer.');

   const result=await sb.rpc('worker_respond_quote',{
     p_quote_id:shown.id,p_action:action,p_expected_offer:expected,
     p_new_amount:action==='requote'?Number(n):null
    });

   if(result.error||!result.data?.success)
    throw result.error||Error(result.data?.error||'Unable to respond.');

   if(current())notify(
    action==='accept'?'✅ Offer accepted! Awaiting customer checkout.':
    action==='decline'?'✅ Negotiation declined.':
    '✅ Revised quotation sent successfully!'
   );
  });
 }

 async function withdraw(){
  const shown=data?.quote;

  if(!shown||!confirm||!canWithdraw(shown))return;

  return run(async sb=>{
   const fresh=await sb.from('quotes').select('*')
    .eq('id',shown.id).eq('worker_id',id).single();

   if(fresh.error||!fresh.data)
    throw fresh.error||Error('Quotation unavailable.');

   if(!current())return;

   if(!canWithdraw(fresh.data as Quote)||
    fresh.data.status!==shown.status||
    Number(fresh.data.round)!==Number(shown.round))
     throw Error('Negotiation changed. Review the latest quotation.');

   const result=await sb.rpc('withdraw_quote',{
    p_quote_id:shown.id
   });

   if(result.error||!result.data?.success)
    throw result.error||Error(result.data?.error||'Unable to withdraw.');

   if(current()){
    setConfirm(false);
    notify('✅ Quotation withdrawn successfully.');
   }
  });
 }

 useEffect(()=>{
  if(!selected)return;

  function escape(e:KeyboardEvent){
   if(e.key==='Escape'&&!lock.current){
    setSelected('');
    setData(null);
    setConfirm(false);
   }
  }

  window.addEventListener('keydown',escape);

  return ()=>window.removeEventListener('keydown',escape);
 },[selected]);

 useEffect(()=>{
  let active=true,running=false,pausedUntil=0,sessionBlocked=false;

  const values:Record<string,string>={};
  const attempts=new Map<string,{failures:number;at:number}>();
  const pending=new Set<string>();

  function publish(){
   if(active&&current())setTranslation({
    context,values:{...values},pending:[...pending]
   });
  }

  publish();

  if(!id||!['en','hinglish'].includes(lang))return;

  const alive=()=>active&&current()&&
   String(latest.current.source?.worker.preferred_language||'en')
    .toLowerCase()===lang&&
   latest.current.effective&&navigator.onLine;

  const ids=()=>(latest.current.source?.requests||[])
   .filter(r=>r.status==='open'&&Date.parse(r.expires_at)>Date.now())
   .map(r=>r.id);

  function retry(key:string,delay=0){
   const failures=(attempts.get(key)?.failures||0)+1;

   attempts.set(key,{
    failures,at:Date.now()+retryDelay(failures,delay)
   });
  }

  async function tick(){
   if(running||!alive())return;
   running=true;

   try{
    const sb=await verifiedClient(id);

    async function cache(){
     if(!alive())return;

     const missing=ids().filter(x=>!(x in values));

     if(!missing.length)return;

     const r=await sb.from('request_translations')
      .select('request_id,translated_text')
      .in('request_id',missing)
      .eq('lang',lang)
      .eq('translation_version',3)
      .abortSignal(AbortSignal.timeout(10000));

     if(r.error)throw r.error;
     if(!alive())return;

     for(const row of r.data||[]){
      if(ids().includes(row.request_id)&&
       typeof row.translated_text==='string'){
        values[row.request_id]=row.translated_text;
        attempts.delete(row.request_id);
      }
     }

     publish();
    }

    await cache();

    for(const key of ids().filter(
     x=>!(x in values)&&Date.now()>=(attempts.get(x)?.at||0)
    ).slice(0,3)){

     if(!alive()||sessionBlocked||
      Date.now()<pausedUntil)break;

     pending.add(key);
     publish();

     try{
      const r=await sb.functions.invoke('translate-request',{
       body:{request_id:key},
       signal:AbortSignal.timeout(35000)
      });

      if(!alive())break;

      if(r.error){
       const status=(r.error as {
        context?:{status?:number}
       }).context?.status;

       if(status===401||status===403)sessionBlocked=true;
       if(status===429)pausedUntil=Date.now()+60000;

       throw r.error;
      }

      if(!r.data?.success||r.data.failed?.includes(lang)){
       const reason=r.data?.reason;
       const delay=Math.max(
        0,Number(r.data?.retry_after_s)||0
       )*1000;

       if(reason==='credits'||reason==='auth')
        sessionBlocked=true;

       if(reason==='rate_limit')
        pausedUntil=Date.now()+Math.max(60000,delay);

       retry(key,delay);
      }else{
       await cache();
       if(!(key in values))retry(key);
      }
     }catch{retry(key);}
     finally{
      pending.delete(key);
      publish();
     }
    }
   }catch{}
   finally{running=false;}
  }

  void tick();

  const timer=setInterval(()=>void tick(),10000);

  return ()=>{
   active=false;
   clearInterval(timer);
  };
 },[context]);

 return {
  busy:busy||blocked,selected,data,error,confirm,setConfirm,
  open,close,submit,respond,withdraw,declinePreferred,lang,
  translation:translation.context===context?
   translation:{context,values:{},pending:[]}
 };
}

export type WorkerQuotationFlow=ReturnType<typeof useWorkerQuotations>;

export function RequestTranslation({
 request,flow
}:{
 request:ServiceRequest;
 flow:WorkerQuotationFlow;
}){
 const original=request.description_original||'';
 const translated=flow.translation.values[request.id];
 const pending=flow.translation.pending.includes(request.id);

 if(translated===undefined)return <div className="qreq-translation-content">
  <div className={'qreq-trans-note'+(pending?'':' is-unavailable')}>
   {qfSvgText((pending?'Translating… · Showing original':'Translation unavailable · Showing original'))}
  </div>
  <p className="qreq-desc">{qfSvgText((original))}</p>
 </div>;

 const same=translated===original;
 const {header,body}=workloadText(request.category,original,translated);

 return <div className="qreq-translation-content">
  <div className="qreq-trans-note">
   {qfSvgText((same?'✓ Original description':
   '✓ Translated to '+(flow.lang==='hinglish'?'Hinglish':'English')))}
  </div>
  {qfSvgText((header&&<p className="qreq-desc"><strong>{qfSvgText((header))}</strong></p>))}
  <p className="qreq-desc">{qfSvgText((body))}</p>
  {qfSvgText((!same&&<details className="qreq-orig">
   <summary>View Original</summary>
   <p className="qreq-desc qreq-desc-muted">{qfSvgText((original))}</p>
  </details>))}
 </div>;
}

const statuses:Record<string,string>={
 quoted:'Awaiting customer response',
 countered:'Awaiting your response',
 agreed:'Price agreed — Awaiting checkout',
 accepted:'Booking confirmed',
 declined:'Negotiation declined',
 withdrawn:'Quotation withdrawn'
};

const labels:Record<string,string>={
 initial_quote:'Initial quotation',
 updated_quote:'Updated quotation',
 counter_offer:'Counter offer',
 revised_quote:'Revised quotation',
 offer_accepted:'Offer accepted',
 offer_declined:'Offer declined',
 quote_withdrawn:'Quotation withdrawn',
 request_cancelled:'Request cancelled',
 booking_confirmed:'Booking confirmed'
};

export function NegotiationDialog({
 flow,requests,skill
}:{
 flow:WorkerQuotationFlow;
 requests:ServiceRequest[];
 skill?:string;
}){
 const q=flow.data?.quote;
 const events=flow.data?.events;
 const [edit,setEdit]=useState<string|null>(null);
 const history=useRef<HTMLDivElement>(null);
 const nearBottom=useRef(true);

 useEffect(()=>{
  setEdit(null);
  nearBottom.current=true;
 },[flow.selected,q?.round,q?.amount,q?.customer_offer]);

 useEffect(()=>{
  if(history.current&&nearBottom.current)
   history.current.scrollTop=history.current.scrollHeight;
 },[events?.length,flow.selected]);

 if(!flow.selected)return null;

 const parts=savedParts(q);
 const draft=edit??String(q?.amount??'');

 const request=requests.find(r=>r.id===q?.request_id);
 const offer=Number(q?.customer_offer);
 const fixed=q?negotiationFixed(q):null;
 const min=Math.max(offer+1,fixed??0),max=fixed===null?Number(q?.amount):100000;

 return <div className="modal-bg on" id="workerNegotiationModal"
  onClick={e=>{if(e.target===e.currentTarget)flow.close();}}>
  <div className="modal negotiation-modal negotiation-chat"
   role="dialog" aria-modal="true" aria-labelledby="workerNegotiationTitle">

   <div className="negotiation-header">
    <div className="negotiation-header-info">
     <h3 id="workerNegotiationTitle">
      <svg className="ic" aria-hidden="true"><use href="#i-chat"/></svg>
      Price Negotiation
     </h3>
     <p id="workerNegotiationCategory">
      {qfSvgText((request?.category||skill||'Service Request'))}
      {qfSvgText((request?.is_emergency?' · Emergency request':''))}
     </p>
    </div>

    <button type="button" disabled={flow.busy}
     className="cal-close-btn" aria-label="Close negotiation"
     onClick={flow.close}>×</button>
   </div>

   <div className="negotiation-chat-status">
    <span>Round {qfSvgText((q?.round||0))} / 3</span>
    <span>{qfSvgText((q?statuses[q.status]||q.status:'Loading...'))}</span>
   </div>

   <div className="negotiation-history"
    id="workerNegotiationHistory" role="log" aria-live="polite"
    ref={history} onScroll={e=>{
     const x=e.currentTarget;
     nearBottom.current=x.scrollHeight-x.scrollTop-x.clientHeight<60;
    }}>

    {qfSvgText((flow.error?<p className="negotiation-error">{qfSvgText((flow.error))}</p>:
     !events?<p className="negotiation-loading">Loading negotiation history...</p>:
     !events.length?<p className="negotiation-empty">No negotiation history available.</p>:
     <>
      <div className="negotiation-start">Negotiation started</div>
      {qfSvgText((events.map((e,i)=>{
       const role=e.sender_role==='worker'?'worker':
        e.sender_role==='customer'?'customer':'system';

       return <div key={e.id}
        className={'negotiation-message negotiation-message-'+role}>
        <div className={'negotiation-bubble'+
         (i===events.length-1?' negotiation-latest':'')+
         (['offer_accepted','booking_confirmed'].includes(e.action)?
          ' negotiation-success':'')}>

         <div className="negotiation-message-heading">
          <strong className="negotiation-sender">
           {qfSvgText((role==='worker'?'You':role==='customer'?'Customer':'QuickFix'))}
          </strong>
          <span className="negotiation-message-action">
           {qfSvgText((' · '+(labels[e.action]||e.action)))}
          </span>
         </div>

         <div className="negotiation-message-detail">
          {qfSvgText((e.amount!=null&&<strong className="negotiation-message-amount">
           {qfSvgText((money(e.amount)))}
          </strong>))}
          <span className="negotiation-message-time">
           {qfSvgText((new Date(e.created_at).toLocaleString('en-IN',{
            timeZone:'Asia/Kolkata'
           })))}
          </span>
         </div>
        </div>
       </div>;
      })))}
     </>))}
   </div>

   {qfSvgText((q&&!flow.error&&<div className="negotiation-actions"
    id="workerNegotiationActions">

    <BreakdownView quote={q}/>

    {qfSvgText((q.status==='quoted'&&<div className="negotiation-waiting">
     <strong>{qfSvgText("⏳ Waiting for customer's response")}</strong>
     <p>Your current quotation: {qfSvgText((money(q.amount)))}</p>
    </div>))}

    {qfSvgText((q.status==='agreed'&&<div className="negotiation-agreed">
     <strong>✓ Price Agreed</strong>
     <p>Agreed base price: {qfSvgText((money(q.agreed_amount)))}</p>
     <p>Waiting for customer checkout.</p>
    </div>))}

    {qfSvgText((q.status==='countered'&&<div className="worker-negotiation-response">

     {qfSvgText((Number(q.round)>=3&&<div className="negotiation-limit">
      <strong>Final Round — Decision Required</strong>
      <p>All three negotiation rounds are complete. Accept or decline the customer's final offer.</p>
     </div>))}

     {qfSvgText((Number(q.round)<3&&whole(offer)&&min<=max&&
      <form className="negotiation-counter-form" onSubmit={e=>{
       e.preventDefault();
       void flow.respond('requote',offer,draft);
      }}>
       <div className="negotiation-input-heading">
        <label htmlFor="workerRevisedAmount">Your revised quotation</label>
        <span id="workerRevisedRange" className="negotiation-amount-hint">
         ₹{qfSvgText((min))}–₹{qfSvgText((max))}
        </span>
       </div>

       <input type="number" id="workerRevisedAmount"
        className="negotiation-counter-input"
        min={min} max={max} step={1}
        placeholder="Enter revised price" inputMode="numeric"
        aria-describedby="workerRevisedRange"
        required value={draft} disabled={flow.busy}
        onChange={e=>setEdit(e.currentTarget.value)}/>

       <button type="submit"
        disabled={flow.busy||!validResponse(q,'requote',offer,draft)}
        className="mbtn-primary negotiation-send-btn"
        aria-label="Send revised quotation">➤</button>
       {parts&&fixed!==null&&<p className="negotiation-amount-hint" style={{gridColumn:'1 / -1'}} aria-live="polite">
        {qfSvgText((draft&&Number.isInteger(Number(draft))&&Number(draft)>=fixed?
            'Labour '+money(Number(parts.labour||0))+' · Parts '+money(Number(draft)-fixed)+' · Other '+money(Number(parts.other||0)):
            'Labour and other costs are fixed.'))}
       </p>}
      </form>))}

     <div className="negotiation-decision-row">
      <button type="button" disabled={flow.busy||!validResponse(q,'accept',offer,null)}
       className="mbtn-primary negotiation-accept-btn"
       onClick={()=>void flow.respond('accept',offer,null)}>
       ✓ Accept {qfSvgText((money(offer)))}
      </button>
      <button type="button" disabled={flow.busy||!whole(offer)}
       className="mbtn-secondary negotiation-decline-btn"
       onClick={()=>void flow.respond('decline',offer,null)}>
       ✕ Decline Offer
      </button>
     </div>
    </div>))}

    {qfSvgText((canWithdraw(q)?
     flow.confirm?<div className="negotiation-waiting">
      <strong>Withdraw Quotation?</strong>
      <p>The customer will no longer be able to confirm a booking using this quotation.</p>
      <div className="negotiation-decision-row">
       <button className="mbtn-secondary" disabled={flow.busy}
        onClick={()=>flow.setConfirm(false)}>Cancel</button>
       <button className="mbtn-primary" disabled={flow.busy}
        onClick={()=>void flow.withdraw()}>Withdraw</button>
      </div>
     </div>:
     <button className="mbtn-secondary negotiation-withdraw-btn"
      disabled={flow.busy} onClick={()=>flow.setConfirm(true)}>
      ✕ Withdraw Quotation
     </button>:
     !['quoted','countered','agreed'].includes(q.status)&&
      <p className="negotiation-closed">This negotiation is no longer active.</p>))}

   </div>))}
  </div>
 </div>;
}

function statsOf(source:Snapshot|null):AchievementStats{
 const s=source?.stats;

 return {
  completed_jobs:Number(s?.completed_jobs||0),
  rating:Number(s?.rating||0),
  reliability_score:Number(s?.reliability_score||0),
  activity_score:Number(s?.activity_score||0),
  worker_score:Number(s?.worker_score||0),
  has5Star:!!source?.bookings.some(
   b=>b.status==='Completed'&&Number(b.review_rating)===5
  )
 };
}

export function useWorkerAchievements(
 source:Snapshot|null,paused:boolean,refresh:()=>Promise<void>
){
 const id=source?.worker.id||'';
 const latest=useRef({source,paused});
 latest.current={source,paused};

 const [queue,setQueue]=useState<Achievement[]>([]);
 const [visible,setVisible]=useState(false);
 const stats=statsOf(source);

 useEffect(()=>{
  setQueue([]);
  setVisible(false);

  if(!id)return;

  let alive=true,running=false;
  const handled=new Set<string>();

  async function check(){
   const snap=latest.current.source;

   if(running||!alive||latest.current.paused||
    snap?.worker.id!==id)return;

   const earned=new Set(snap.achievements.map(a=>a.achievement_id));

   const candidates=ACHIEVEMENTS.filter(a=>
    !earned.has(a.id)&&!handled.has(a.id)&&
    achievementUnlocked(a,statsOf(snap))
   );

   if(!candidates.length)return;

   running=true;
   let changed=false;

   try{
    const sb=await verifiedClient(id);

    for(const a of candidates){
     if(!alive||latest.current.paused||
      latest.current.source?.worker.id!==id)break;

     const r=await sb.from('worker_achievements').insert({
      worker_id:id,
      achievement_id:a.id,
      category:a.category,
      name:a.name,
      description:a.desc
     }).select().single();

     if(!r.error&&r.data){
      handled.add(a.id);
      changed=true;

      if(alive&&latest.current.source?.worker.id===id)
       setQueue(q=>[...q,r.data as Achievement]);
     }else if(r.error?.code==='23505'){
      handled.add(a.id);
      changed=true;
     }
    }
   }catch{}
   finally{
    running=false;
    if(alive&&changed)void refresh();
   }
  }

  void check();

  const timer=setInterval(()=>void check(),10000);

  return ()=>{
   alive=false;
   clearInterval(timer);
  };
 },[id]);

 const head=queue[0];

 useEffect(()=>{
  setVisible(false);
  if(!head||paused)return;

  const timer=setTimeout(()=>setVisible(true),3000);

  return ()=>clearTimeout(timer);
 },[head?.achievement_id,paused]);

 return {
  stats,
  earned:source?.achievements||[],
  unlocked:visible&&!paused?head:undefined,
  dismiss:()=>{
   setVisible(false);
   setQueue(q=>q.slice(1));
  }
 };
}

const categories:Record<string,string>={
 Jobs:'🔨 Jobs',
 Rating:'⭐ Rating',
 Reliability:'🛡 Reliability',
 Activity:'⚡ Activity',
 'Professional Score':'🏅 Professional Score'
};

export function AchievementsDialog({
 stats,earned,close
}:{
 stats:AchievementStats;
 earned:Achievement[];
 close:()=>void;
}){
 const ids=new Set(earned.map(x=>x.achievement_id));

 return <div className="modal-bg on" id="achievementsModal"
  onClick={e=>{if(e.target===e.currentTarget)close();}}>
  <div className="modal" role="dialog" aria-modal="true"
   aria-label="My Achievements">

   <div className="ach-modal-hdr">
    <h3>
     <svg className="ic" aria-hidden="true"><use href="#i-trophy"/></svg>
     My Achievements
    </h3>
    <button aria-label="Close" className="cal-close-btn"
     onClick={close}>×</button>
   </div>

   <div id="achievementsBody">
    {qfSvgText((Object.entries(categories).map(([key,label])=>
     <div className="ach-section" key={key}>
      <div className="ach-section-title">{qfSvgText((label))}</div>

      {qfSvgText((ACHIEVEMENTS.filter(a=>a.category===key).map(a=>{
       const [value,target]=a.progress(stats);
       const unlocked=ids.has(a.id);
       const fill=unlocked?100:
        Math.max(0,Math.min(100,Math.round(value/target*100)));

       return <div className={'ach-card'+(unlocked?' unlocked':'')}
        key={a.id}>
        <div className="ach-ico">{qfSvgText((a.icon))}</div>

        <div className="ach-body">
         <div className="ach-title">{qfSvgText((a.name))}</div>
         <div className="ach-desc">{qfSvgText((a.desc))}</div>

         <div className="ach-prog-row">
          <span className="ach-prog-label">Progress</span>
          <span className="ach-prog-val">
           {qfSvgText((Math.min(value,target)))} / {qfSvgText((target))}
          </span>
         </div>

         <div className="ach-bar-track">
          <div className="ach-bar-fill" style={{width:fill+'%'}}/>
         </div>

         <div className="ach-badge">
          {qfSvgText((unlocked?'✅ Unlocked':
           stats.completed_jobs>=a.gate?'🔒 Locked':
           '🔒 Needs '+a.gate+'+ completed jobs'))}
         </div>
        </div>
       </div>;
      })))}
     </div>)))}

    <div className="ach-section">
     <div className="ach-section-title">{qfSvgText("🚨 Emergency")}</div>
     <div className="ach-coming">{qfSvgText("🚧 Emergency achievements — Coming Soon")}</div>
    </div>
   </div>

  </div>
 </div>;
}

export function UnlockDialog({
 row,close
}:{
 row:Achievement;
 close:()=>void;
}){
 return <div className="modal-bg on" id="achievementUnlockModal">
  <div className="modal" role="dialog" aria-modal="true"
   aria-label="Achievement unlocked">
   <div id="unlockIco" className="unlock-ico">
    {qfSvgText((ACHIEVEMENTS.find(a=>a.id===row.achievement_id)?.icon||'🏆'))}
   </div>
   <h3 className="unlock-title">{qfSvgText((row.name))}</h3>
   <p className="unlock-desc">{qfSvgText((row.description))}</p>
   <p className="unlock-date">
    Unlocked {qfSvgText((new Date(row.unlocked_at).toLocaleString()))}
   </p>
   <button className="modal-solo-btn modal-solo-btn-teal"
    onClick={close}>Dismiss</button>
  </div>
 </div>;
}

export function useWorkerSounds(
 source:Snapshot|null,toast:string,paused:boolean,onRequestNotice:(ids:string[])=>void
){
 const id=source?.worker.id||'';
 const latest=useRef({source,paused,toast,onRequestNotice});
 latest.current={source,paused,toast,onRequestNotice};

 const engine=useRef<{
  notify:(keys:string[])=>void;
  feedback:(kind:'success'|'error')=>void;
 }|null>(null);

 const seen=useRef<{
  id:string;
  jobs:Set<string>;
  requests:Set<string>;
  quotes:Map<string,Quote>;
 }|null>(null);

 const lastToast=useRef('');

 useEffect(()=>{
  if(!id)return;

  let alive=true;
  let audio:AudioContext|null=null;
  let lastTime=0;

  const pending=new Map<string,number>();
  const heard=new Set<string>();

  function emit(kind:'success'|'error'){
   if(!alive||latest.current.paused||audio?.state!=='running')
    return false;

   if(Date.now()-lastTime<350)return false;

   lastTime=Date.now();

   try{
    const notes=kind==='success'?
     [[660,0,.085,.075],[990,.105,.12,.075]]:
     [[420,0,.085,.06],[300,.075,.12,.06]];

    const start=audio.currentTime+.005;

    for(const [hz,delay,duration,volume] of notes){
     const o=audio.createOscillator();
     const g=audio.createGain();
     const t=start+delay;

     o.type='sine';
     o.frequency.value=hz;

     g.gain.setValueAtTime(.0001,t);
     g.gain.exponentialRampToValueAtTime(volume,t+.008);
     g.gain.exponentialRampToValueAtTime(.0001,t+duration-.005);

     o.connect(g);
     g.connect(audio.destination);

     o.onended=()=>{
      o.disconnect();
      g.disconnect();
     };

     o.start(t);
     o.stop(t+duration);
    }

    return true;
   }catch{return false;}
  }

  function flush(){
   if(!alive||latest.current.paused||audio?.state!=='running')
    return;

   const now=Date.now();

   for(const [key,at] of pending)
    if(now-at>60000)pending.delete(key);

   if(!pending.size)return;

   const play=()=>{
    if(!alive)return;

    const saved=new Map<string,number>();

    try{
     const raw=JSON.parse(
      localStorage.getItem('qf_audio_history_v2')||'[]'
     );

     if(Array.isArray(raw))
      for(const row of raw)
       if(Array.isArray(row)&&typeof row[0]==='string'&&
        Number.isFinite(row[1])&&Date.now()-row[1]<86400000)
         saved.set(row[0],row[1]);
    }catch{}

    const fresh=[...pending.keys()].filter(
     k=>!heard.has(k)&&!saved.has(k)
    );

    if(fresh.length&&!emit('success'))return;

    for(const k of pending.keys()){
     heard.add(k);
     saved.set(k,Date.now());
    }

    pending.clear();

    try{
     localStorage.setItem(
      'qf_audio_history_v2',
      JSON.stringify([...saved].sort((a,b)=>a[1]-b[1]).slice(-300))
     );
    }catch{}
   };

   if(navigator.locks?.request)
    void navigator.locks.request('qf-notification-audio-v1',play)
     .catch(()=>{});
   else play();
  }

  function unlock(e:Event){
   if(!e.isTrusted||!alive)return;
   if(navigator.userActivation && !navigator.userActivation.isActive)return;

   try{
    if(!audio){
     const Audio=window.AudioContext||
      (window as Window&{
       webkitAudioContext?:typeof AudioContext
      }).webkitAudioContext;

     if(Audio)audio=new Audio();
    }

    if(audio?.state==='suspended')
     void audio.resume().then(flush).catch(()=>{});
    else flush();
   }catch{}
  }

  const api={
   notify(keys:string[]){
    for(const k of keys)
     if(!heard.has(k)&&!pending.has(k))
      pending.set(k,Date.now());
    flush();
   },
   feedback(kind:'success'|'error'){emit(kind);}
  };

  engine.current=api;

  for(const e of ['click','keydown','touchend'])
   document.addEventListener(e,unlock,{
    capture:true,passive:true
   });

  const timer=setInterval(flush,1000);
  const sb=getBrowserClient();

  const channel=sb.channel('worker-react-sounds-'+id+'-'+Date.now())
   .on('postgres_changes',{
    event:'INSERT',
    schema:'public',
    table:'quote_negotiation_history'
   },payload=>{
    if(!alive||latest.current.source?.worker.id!==id||
     latest.current.paused)return;

    const row=payload.new;

    if(!row.quote_id||!row.id)return;

    if(!(
     (
      row.sender_role==='customer'&&
      ['counter_offer','offer_accepted','offer_declined'].includes(row.action)
     )||
     (
      row.sender_role==='system'&&row.action==='booking_confirmed'
     )
    ))return;

    if(!seen.current?.quotes.has(String(row.quote_id))&&
     !latest.current.source.quotes.some(
      q=>q.id===String(row.quote_id)
     ))return;

    api.notify([
     'worker:quote:'+id+':'+row.quote_id+':'+
     row.action+':'+Number(row.round||0)
    ]);
   }).subscribe();

  return ()=>{
   alive=false;
   engine.current=null;
   clearInterval(timer);

   for(const e of ['click','keydown','touchend'])
    document.removeEventListener(e,unlock,true);

   void sb.removeChannel(channel);

   if(audio)void audio.close().catch(()=>{});
  };
 },[id]);

 useEffect(()=>{
  if(!source||!id)return;

  const old=seen.current;

  if(!old||old.id!==id){
   seen.current={
    id,
    jobs:new Set(source.available.map(b=>b.id)),
    requests:new Set(source.requests.map(r=>r.id)),
    quotes:new Map(source.quotes.map(q=>[q.id,q]))
   };
   return;
  }

  const keys:string[]=[];
  const noticeIds:string[]=[];

  for(const b of source.available){
   if(!old.jobs.has(b.id))
    keys.push('worker:job:'+id+':'+b.id);

   old.jobs.add(b.id);
  }

  for(const r of source.requests){
   if(!old.requests.has(r.id)){
    keys.push('worker:request:'+id+':'+r.id);
    noticeIds.push(r.id);
   }

   old.requests.add(r.id);
  }

  for(const q of source.quotes){
   const before=old.quotes.get(q.id);
   let action='';

   if(before){
    if(q.status==='countered'&&(
     before.status!=='countered'||
     Number(q.round)!==Number(before.round)
    ))action='counter_offer';
    else if(q.status==='agreed'&&before.status==='quoted')
     action='offer_accepted';
    else if(q.status==='accepted'&&before.status!=='accepted')
     action='booking_confirmed';

    if(action==='counter_offer'&&source.requests.some(r=>r.id===q.request_id))noticeIds.push(q.request_id);

    if(action)keys.push(
     'worker:quote:'+id+':'+q.id+':'+action+':'+Number(q.round||0)
    );
   }

   old.quotes.set(q.id,q);
  }

  if(!paused&&noticeIds.length)latest.current.onRequestNotice(noticeIds);
  if(!paused&&keys.length)engine.current?.notify(keys);
 },[source,paused,id]);

 useEffect(()=>{
  if(!toast){
   lastToast.current='';
   return;
  }

  if(lastToast.current===toast||paused)return;

  lastToast.current=toast;

  if(/^⚠️/.test(toast))engine.current?.feedback('error');
  else if(/accepted|confirmed|completed|availability|online|offline/i.test(toast))
   engine.current?.feedback('success');
 },[toast,paused]);
}
