'use client';
import { qfSvgText } from "@/lib/original-svg-icons";


import {useEffect,useRef,useState} from 'react';
import QuotationRoadDetails from './quotation-road-details';
import {verifyOwner} from './use-customer-extras';
import {getBrowserClient} from '../../lib/supabase';
import {formatTime} from './booking-logic';
import QuotationFlow, {type QuoteAction} from './quotation-flow';

type RequestRow={
    id:string;
    user_id:string;
    status:string;
    expires_at:string|null;
    category:string;
    description_original:string;
    scheduled_date:string;
    scheduled_time:string;
    is_emergency:boolean;
    preferred_worker_id:string|null;
    preference_fee:number|null;
    preference_fallback_at?:string|null;
};

type QuoteRow={
    id:string;
    request_id:string;
    worker_id:string;
    amount:number;
    agreed_amount:number|null;
    customer_offer?:number|null;
    status:string;
    round:number;
};

type Worker={
    id:string;
    rating:number|null;
    exp:string|null;
};

type Distance={
    quote_id:string;
    distance_km:number|null;
};

type Snapshot={
    requests:RequestRow[];
    expired:RequestRow[];
    quotes:QuoteRow[];
    workers:Record<string,Worker>; stats:Record<string,QfStat>;
    distances:Record<string,number|null>;
    multiplier:number;
    visitFee:number;
    normalShare:number|null;
    emergencyShare:number|null;
};

const money=(n:number)=>
    Number.isFinite(n)&&n>=0
        ?'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2})
        :'—';

const round=(n:number)=>Math.round(Math.round(n*1e6)/1e6);

const formatDate=(date:string)=>
    date?new Date(date).toLocaleDateString('en-IN',{
        day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'
    }):'—';

type QfStat={worker_id:string;rating:number|null;review_count:number|null;completed_jobs:number|null}; function QfRating({request,quote,snapshot}:{request:RequestRow;quote:QuoteRow;snapshot:Snapshot}){ const s=snapshot.stats[quote.worker_id]; if(!s)return <div className="qf-rating">Rating unavailable</div>; const count=Number(s.review_count)||0; const score=Number(s.rating)||0; const jobs=Number(s.completed_jobs)||0; const stars=Math.max(0,Math.min(5,Math.round(score))); const level=count===0?["New","is-new"]:score>=4.5?["Excellent","is-excellent"]:score>=4?["Very good","is-good"]:score>=3?["Average","is-average"]:score>=2?["Below average","is-poor"]:["Poor","is-poor"]; const others=snapshot.quotes.filter(q=>q.request_id===request.id); const best=Math.max(0,...others.map(q=>{ const o=snapshot.stats[q.worker_id]; return o&&Number(o.review_count)>0?Number(o.rating):0; })); const top=others.length>1&&count>0&&score>=4&&score===best; return <div className="qf-rating">{count>0&&<><span className="qf-rating-stars" aria-hidden="true">{"\u2605".repeat(stars)+"\u2606".repeat(5-stars)}</span><strong>{score.toFixed(1)+" / 5"}</strong></>}<span className={"qf-rating-tag "+level[1]}>{level[0]}</span>{top&&<span className="qf-rating-tag is-top">Top rated here</span>}<span>{(count?count+(count===1?" review":" reviews"):"No reviews yet")+" \u00B7 "+jobs+(jobs===1?" job":" jobs")+" completed"}</span></div>; } function QuoteCard({
    request,quote,index,snapshot,onAction,userId
}:{
    request:RequestRow;
    quote:QuoteRow;
    index:number;
    snapshot:Snapshot;
    onAction:(action:QuoteAction)=>void;
    userId:string;
}){
    const worker=snapshot.workers[quote.worker_id];

    const amount=Number(
        quote.status==='agreed'?quote.agreed_amount:quote.amount
    );

    const rate=request.is_emergency?snapshot.multiplier:1;
    const base=round(amount*rate)+snapshot.visitFee;

    const preference=Number(request.preference_fee||0);
    const total=base+preference;

    const share=request.is_emergency
        ?snapshot.emergencyShare
        :snapshot.normalShare;

    const service=Math.max(0,base-snapshot.visitFee);
    const first=Math.min(service,200);
    const second=Math.min(Math.max(service-200,0),300);
    const remaining=Math.max(service-500,0);
    const fee=share!==null&&share>=0&&share<=1
        ?Math.max(0,base-round(
            first*(request.is_emergency?0.85:0.90)+
            second*(request.is_emergency?0.85:0.87)+
            remaining*(request.is_emergency?0.80:0.85)+
            snapshot.visitFee*share
        ))
        :0;

    const status=quote.status==='agreed'
        ?'✓ Price Agreed'
        :quote.status==='countered'
            ?'💬 Negotiating'
            :Number(quote.round)>0?'Revised Quote':'New Quote';

    const distance=snapshot.distances[quote.id];

    return <details
        className="quotation-card"
        data-quote-id={quote.id}
        name={'request-quotes-'+request.id}
    >
        <summary className="quotation-card-header">
            <div className="quotation-summary-top">
                <span className="quotation-card-label">
                    Quotation {qfSvgText((index+1))}
                </span>

                <span className="quotation-summary-total">
                    <small>Estimated total</small>
                    <strong className="quotation-card-price">
                        {qfSvgText((money(total)))}
                    </strong>
                </span>
            </div>

            <div className="quotation-summary-info">
                <QfRating request={request} quote={quote} snapshot={snapshot}/>

                <div>{qfSvgText("🛠️ ")}{qfSvgText((worker?.exp
                        ?(
                            /^\d+(\.\d+)?$/.test(String(worker.exp).trim())
                                ?String(worker.exp).trim()+' years'
                                :String(worker.exp).trim()
                        )+' experience'
                        :'Experience unavailable'))}
                </div>

                <div className="quotation-distance">{qfSvgText("📍 ")}{qfSvgText((distance!=null&&Number.isFinite(Number(distance))
                        ?Number(distance).toFixed(1)+' km away (approx.)'
                        :'Distance unavailable'))}
                </div>
            </div>

            <div className="quotation-summary-bottom">
                <span className={'quotation-summary-status'+
                    (quote.status==='agreed'?' is-agreed':'')}>
                    {qfSvgText((status))}
                </span>

                <span className="quotation-expand-label">Details</span>
            </div>
        </summary>

        <div className="quotation-expanded-content">
            <QuotationRoadDetails key={quote.id} quoteId={quote.id} userId={userId}/>
            <details className="quotation-cost-breakdown qf-quote-price-card">
                <summary className="quotation-breakdown-toggle">
                    <span className="qf-quote-price-head">
                        <span className="qf-quote-price-label">
                            <strong>
                                {qfSvgText((quote.status==='agreed'
                                    ?'Booking price'
                                    :'Estimated price'))}
                            </strong>

                            <small>
                                {qfSvgText((request.is_emergency
                                    ?'Emergency pricing included'
                                    :'Inclusive of applicable charges'))}
                            </small>
                        </span>

                        <strong className="qf-quote-price-value">
                            {qfSvgText((money(total)))}
                        </strong>
                    </span>

                    <span className="qf-quote-price-toggle">Price details</span>
                </summary>

                <div className="quotation-cost-content">
                    <div className="quotation-cost-row">
                        <span>
                            {qfSvgText((quote.status==='agreed'
                                ?'Agreed service price'
                                :'Quoted service price'))}
                        </span>
                        <strong>{qfSvgText((money(amount)))}</strong>
                    </div>

                    {request.is_emergency&&<div className="quotation-cost-row">
                        <span>Emergency surcharge</span>
                        <strong>{money(service-amount)}</strong>
                    </div>}

                    <div className="quotation-cost-row">
                        <span>Visiting fee</span>
                        <strong>{money(snapshot.visitFee)}</strong>
                    </div>

                    {qfSvgText((preference>0&&<div className="quotation-cost-row">
                        <span>Preferred professional fee</span>
                        <strong>{qfSvgText((money(preference)))}</strong>
                    </div>))}

                    <div className="quotation-cost-row quotation-cost-total">
                        <strong>Total before benefits</strong>
                        <strong>{qfSvgText((money(total)))}</strong>
                    </div>

                    <div className="qf-inclusive-price-note">
                        Platform charges included. No additional platform fee.
                    </div>

                    <div className="qf-included-benefits">
                        <strong>Included benefits</strong>
                        <ul>
                            <li>7-day service warranty on eligible bookings</li>
                            <li>Customer complaint support</li>
                            <li>OTP-verified job completion</li>
                        </ul>
                    </div>

                    {fee>0&&<details className="qf-included-share">
                        <summary>View included platform share</summary>
                        <div className="quotation-cost-row">
                            <span>QuickFix share (already included)</span>
                            <strong>{money(fee)}</strong>
                        </div>
                        <small className="qf-quote-price-note">
                            Included in service and visiting charges, not added to your total.
                        </small>
                    </details>}

                    <small className="qf-quote-price-note">
                        Eligible discounts and benefits are applied at checkout.
                    </small>
                </div>
            </details>


            {qfSvgText((quote.status==='agreed'&&
                <div className="negotiation-agreed">
                    <div className="quotation-agreed-heading">
                        <strong>✓ Price Agreed</strong>
                        <span>{qfSvgText((money(total)))}</span>
                    </div>

                    <p className="quotation-agreed-note">
                        Agreed quote (before visiting fee): {qfSvgText((money(Number(quote.agreed_amount))))}
                        {qfSvgText((' · Checkout pending'))}
                    </p>

                    <button type="button"
                        className="btn bp quotation-checkout-btn"
                        onClick={()=>onAction('checkout')}>
                        <span>Proceed to Checkout</span>
                        <svg className="qf-quote-checkout-arrow"
                            width="16" height="16" viewBox="0 0 24 24"
                            fill="none" stroke="currentColor"
                            strokeWidth="2" strokeLinecap="round"
                            strokeLinejoin="round" aria-hidden="true">
                            <path d="M5 12h14m-7-7 7 7-7 7"/>
                        </svg>
                    </button>

                    <div className="qf-quote-checkout-note">
                        <svg width="14" height="14" viewBox="0 0 24 24"
                            fill="none" stroke="currentColor"
                            strokeWidth="1.8" strokeLinecap="round"
                            strokeLinejoin="round" aria-hidden="true">
                            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/>
                            <path d="m9 12 2 2 4-4"/>
                        </svg>
                        <span>Review final amount at checkout</span>
                    </div>

                    <button type="button"
                        className="btn bo negotiation-view-btn"
                        onClick={()=>onAction('negotiate')}>{qfSvgText("💬 View Negotiation")}</button>

                    <button type="button"
                        className="btn bo negotiation-decline-btn"
                        onClick={()=>onAction('decline')}>
                        ✕ Decline
                    </button>
                </div>))}

            {qfSvgText((quote.status==='countered'&&
                <div className="negotiation-waiting">
                    <p>Your counter offer:
                        <strong>{qfSvgText((' '+money(Number(quote.customer_offer))))}</strong>
                    </p>

                    <p>{qfSvgText("⏳ Awaiting professional's response")}</p>

                    <button type="button"
                        className="btn bp negotiation-view-btn"
                        onClick={()=>onAction('negotiate')}>{qfSvgText("💬 View Negotiation")}</button>
                </div>))}

            {qfSvgText((quote.status==='quoted'&&
                <div className="quotation-card-actions">
                    <button type="button"
                        className="btn bp quotation-accept-btn"
                        onClick={()=>onAction('accept')}>
                        ✓ Accept Quote
                    </button>

                    {qfSvgText((Number(quote.round)<3&&Number(quote.amount)>1&&
                        <button type="button"
                            className="btn bo quotation-negotiate-btn"
                            onClick={()=>onAction('negotiate')}>{qfSvgText("💬 Negotiate")}</button>))}

                    <button type="button"
                        className="btn bo quotation-decline-btn"
                        onClick={()=>onAction('decline')}>
                        ✕ Decline
                    </button>
                </div>))}

        </div>
    </details>;
}

export default function RequestsPage({
    userId,notify,onBookings,onNormal
}:{
    userId:string;
    notify:(message:string)=>void;
    onBookings:()=>void;
    onNormal:(category:string)=>void;
}){
    const [action,setAction]=useState<{
        quote:QuoteRow;
        action:QuoteAction;
    }|null>(null);
    const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
    const [error,setError]=useState('');
    
    const [retry,setRetry]=useState(0);
    const [fallback,setFallback]=useState<RequestRow|null>(null);
    const [cancelBusy,setCancelBusy]=useState(false);
    const cancelLock=useRef(false);
    const fallbackDialog=useRef<HTMLDialogElement>(null);

    useEffect(()=>{
        const dialog=fallbackDialog.current;
        if(!dialog)return;
        if(fallback&&!dialog.open)dialog.showModal();
        else if(!fallback&&dialog.open)dialog.close();
    },[fallback]);

    async function cancelPreferred(){
        if(!fallback||cancelLock.current||
            !fallback.preferred_worker_id)return;

        const request=fallback;

        cancelLock.current=true;
        setCancelBusy(true);

        try{
            const sb=await verifyOwner(userId);

            const result=await sb.rpc('cancel_request',{
                p_request_id:request.id
            });

            if(result.error||result.data?.success!==true)
                throw Error(result.data?.error||
                    result.error?.message||'Unable to cancel request.');

            await verifyOwner(userId);

            setFallback(null);
            setRetry(value=>value+1);
            onNormal(request.category);

        }catch(e){
            notify(e instanceof Error?e.message:
                'Unable to cancel request.');
        }finally{
            cancelLock.current=false;
            setCancelBusy(false);
        }
    }


    useEffect(()=>{
        const sb=getBrowserClient();

        let alive=true;
        let loading=false;
        let queued=false;
        let debounce:ReturnType<typeof setTimeout>|null=null;

        async function load(){
            if(!alive)return;

            if(loading){
                queued=true;
                return;
            }

            loading=true;

            try{
                const verified=await sb.auth.getUser();

                if(verified.error||verified.data.user?.id!==userId){
                    throw new Error('Please log in to view your requests.');
                }

                const [requestResponse,settings]=await Promise.all([
                    sb.rpc('get_customer_requests'),
                    sb.from('app_settings').select('key,value')
                ]);

                if(requestResponse.error)throw requestResponse.error;

                const rows=((requestResponse.data||[]) as RequestRow[])
                    .filter(row=>row.user_id===userId);

                const now=Date.now();

                const requests=rows.filter(row=>
                    row.status==='open'&&
                    !!row.expires_at&&
                    new Date(row.expires_at).getTime()>now
                );

                const expired=rows.filter(row=>
                    row.status==='expired'||
                    (
                        row.status==='open'&&
                        !!row.expires_at&&
                        new Date(row.expires_at).getTime()<=now
                    )
                );

                let quotes:QuoteRow[]=[];
                let workers:Record<string,Worker>={}; let stats:Record<string,QfStat>={};
                let distances:Record<string,number|null>={};

                if(requests.length){
                    const ids=requests.map(row=>row.id);

                    const result=await sb.from('quotes')
                        .select('*')
                        .in('request_id',ids)
                        .in('status',['quoted','countered','agreed'])
                        .order('amount',{ascending:true});

                    if(result.error)throw result.error;

                    quotes=((result.data||[]) as QuoteRow[])
                        .filter(quote=>ids.includes(quote.request_id));

                    if(quotes.length){
                        const workerIds=[
                            ...new Set(quotes.map(quote=>quote.worker_id))
                        ];

                        const [profiles,distanceResponse]=await Promise.all([
                            sb.rpc('get_customer_worker_profiles',{
                                p_worker_ids:workerIds,
                                p_available_only:false
                            }),
                            sb.rpc('get_customer_quote_distances')
                        ]);

                        if(profiles.error)throw profiles.error; const ratings=await sb.rpc("get_customer_worker_stats",{p_worker_ids:workerIds}); if(!ratings.error)stats=Object.fromEntries(((ratings.data||[]) as QfStat[]).map(row=>[row.worker_id,row]));

                        workers=Object.fromEntries(
                            ((profiles.data||[]) as Worker[])
                                .map(worker=>[worker.id,worker])
                        );

                        if(!distanceResponse.error){
                            distances=Object.fromEntries(
                                ((distanceResponse.data||[]) as Distance[])
                                    .map(row=>[row.quote_id,row.distance_km])
                            );
                        }
                    }
                }

                const values:Record<string,number>={};

                for(const row of settings.data||[]){
                    const numeric=Number(row.value);

                    if(Number.isFinite(numeric))values[row.key]=numeric;
                }

                const verifiedAgain=await sb.auth.getUser();

                if(
                    !alive||
                    verifiedAgain.error||
                    verifiedAgain.data.user?.id!==userId
                )return;

                setSnapshot({
                    requests,expired,quotes,workers,distances, stats,
                    multiplier:values.emergency_multiplier??1.5,
                    visitFee:100,
                    normalShare:settings.data?.length
                        ?values.worker_share_normal??.85
                        :null,
                    emergencyShare:settings.data?.length
                        ?values.worker_share_emergency??.80
                        :null
                });

                setError('');
            }catch(exception){
                if(alive){
                    setSnapshot(null);

                    setError(
                        exception instanceof Error
                            ?exception.message
                            :'Please try again.'
                    );
                }
            }finally{
                loading=false;

                if(alive&&queued){
                    queued=false;
                    void load();
                }
            }
        }

        const schedule=()=>{
            if(!alive)return;

            if(debounce)clearTimeout(debounce);

            debounce=setTimeout(()=>void load(),250);
        };

        const channel=sb.channel(
            'customer-quotations-'+userId+'-'+Date.now()
        ).on('postgres_changes',{
            event:'INSERT',schema:'public',table:'quotes'
        },schedule).on('postgres_changes',{
            event:'UPDATE',schema:'public',table:'quotes'
        },schedule).on('postgres_changes',{
            event:'UPDATE',schema:'public',table:'service_requests',
            filter:'user_id=eq.'+userId
        },schedule).subscribe(status=>{
            if(status==='SUBSCRIBED')schedule();
        });

        void load();

        const timer=setInterval(()=>{
            if(!document.hidden&&navigator.onLine){
                void load();
            }
        },30000);

        window.addEventListener('focus',schedule);
        window.addEventListener('online',schedule);

        return ()=>{
            alive=false;

            if(debounce)clearTimeout(debounce);

            clearInterval(timer);
            window.removeEventListener('focus',schedule);
            window.removeEventListener('online',schedule);

            void sb.removeChannel(channel);
        };
    },[userId,retry]);

    return <div className="page on" id="page-requests">
        <div className="wrap">
            <div className="pghdr qf-static-display-align-items-2">
                <div>
                    <h2>My Service Requests</h2>
                    <p>View and compare quotations from professionals.</p>
                </div>
            </div>

            <section
                id="customerRequestsSection"
                className="qf-static-margin-bottom-3"
            >
                <div id="customerRequestList">
                    {qfSvgText((error?<div className="empty">
                        <h3>Unable to load service requests</h3>
                        <p>{qfSvgText((error))}</p>
                        <button
                            className="btn bo"
                            onClick={()=>setRetry(old=>old+1)}
                        >
                            Retry
                        </button>
                    </div>:!snapshot?<div role="status">
                        Loading service requests…
                    </div>:<>
                        {qfSvgText((!snapshot.requests.length&&<div className="empty">
                            <div className="emptyico qf-service-icon">
                                <svg className="ic" aria-hidden="true">
                                    <use href="#i-req"/>
                                </svg>
                            </div>

                            <h3>No active service requests</h3>
                            <p>Your open requests will appear here.</p>
                        </div>))}

                        {qfSvgText((snapshot.requests.map(request=>{
                            const quotes=snapshot.quotes.filter(
                                quote=>quote.request_id===request.id
                            );

                            return <div
                                key={request.id}
                                className="csec qf-static-margin-bottom-4"
                            >
                                <div className="qf-static-display-justify-content-4">
                                    <strong>{qfSvgText((request.category))}</strong>
                                    <span className="qf-static-color-font-size-5">
                                        {qfSvgText((request.is_emergency
                                            ?'🚨 Emergency'
                                            :'🟢 Open Request'))}
                                    </span>
                                </div>

                                {request.preference_fallback_at&&!request.preferred_worker_id&&<p className="qf-static-font-size-color-5" role="status"><strong>Request forwarded to eligible professionals.</strong> No preference fee applies.</p>}
                                {qfSvgText((request.preferred_worker_id&&<p
                                    className="qf-static-font-size-color-5"
                                >
                                    <strong>Preferred professional only</strong>
                                    {qfSvgText((' · '+money(Number(request.preference_fee))+
                                        ' preference fee'))}
                                </p>))}

                                
                                {qfSvgText((request.preferred_worker_id&&
                                    <button type="button"
                                        className="btn bo qf-preferred-request-fallback"
                                        disabled={cancelBusy}
                                        onClick={()=>setFallback(request)}>
                                        Cancel and use any professional
                                    </button>))}

                                <p className="qf-static-white-space-overflow-wrap">
                                    {qfSvgText((request.description_original||''))}
                                </p>

                                <p className="qf-static-font-size-color-5">{qfSvgText("📅 ")}{qfSvgText((formatDate(request.scheduled_date)))}
                                    {qfSvgText((' · 🕒 '+formatTime(request.scheduled_time)))}
                                </p>

                                <div className="qf-static-border-top-margin-top">
                                    <strong>
                                        Received Quotations ({qfSvgText((quotes.length))})
                                    </strong>

                                    {qfSvgText((quotes.length
                                        ?<div className="quotation-grid">
                                            {qfSvgText((quotes.map((quote,index)=>
                                                <QuoteCard
                                                    key={quote.id}
                                                    userId={userId}
                                                    request={request}
                                                    quote={quote}
                                                    index={index}
                                                    snapshot={snapshot}
                                                    onAction={kind=>setAction({quote,action:kind})}
                                                />
                                            )))}
                                        </div>
                                        :<div className="qf-static-padding-text-align-2">{qfSvgText("⏳ Waiting for professionals to submit quotations…")}</div>))}
                                </div>
                            </div>;
                        })))}

                        {qfSvgText((snapshot.expired.length>0&&<details
                            className="qf-expired-requests"
                        >
                            <summary>
                                Expired requests ({qfSvgText((snapshot.expired.length))})
                            </summary>

                            {qfSvgText((snapshot.expired.map(request=>
                                <article
                                    className="qf-expired-card"
                                    key={request.id}
                                >
                                    <strong>{qfSvgText((request.category||'Service'))}</strong>
                                    <span>Expired</span>
                                    <p>{qfSvgText((request.description_original||''))}</p>
                                    <small>
                                        {qfSvgText(([
                                            formatDate(request.scheduled_date),
                                            formatTime(request.scheduled_time)
                                        ].filter(Boolean).join(' | ')))}
                                        {qfSvgText((' - Start a new request from Home.'))}
                                    </small>
                                </article>
                            )))}
                        </details>))}
                    </>))}
                </div>
            </section>
        </div>

        
        <dialog ref={fallbackDialog}
            className="qfd-bg"
            aria-labelledby="preferredFallbackTitle"
            style={{
                display:fallback?'flex':'none',
                width:'100%',height:'100%',
                maxWidth:'none',maxHeight:'none',border:0
            }}
            onCancel={e=>{
                e.preventDefault();
                if(!cancelBusy)setFallback(null);
            }}>
            <div className="qfd">
                <h3 id="preferredFallbackTitle">
                    Change professional preference
                </h3>
                <p>Cancel this preferred request and start a new request
                    to nearby professionals?</p>
                <div className="qfd-acts">
                    <button type="button"
                        className="qfd-btn qfd-cancel"
                        disabled={cancelBusy}
                        onClick={()=>setFallback(null)}>
                        Keep request
                    </button>
                    <button type="button"
                        className="qfd-btn qfd-ok"
                        disabled={cancelBusy}
                        onClick={()=>void cancelPreferred()}>
                        {qfSvgText((cancelBusy?'Please wait…':'Cancel and continue'))}
                    </button>
                </div>
            </div>
        </dialog>

        {qfSvgText((action&&<QuotationFlow
            key={action.quote.id+':'+action.action}
            initialQuote={action.quote}
            initialAction={action.action}
            userId={userId}
            notify={notify}
            onClose={()=>setAction(null)}
            onRefresh={()=>setRetry(value=>value+1)}
            onBookings={onBookings}
        />))}
    </div>;
}
