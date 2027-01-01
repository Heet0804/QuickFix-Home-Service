
'use client'; import {showRequestPhotos} from "../../lib/request-photos"; import {getBrowserClient} from "../../lib/supabase";
import { qfSvgText } from "@/lib/original-svg-icons";


import {useState} from 'react';
import JobWatchFollowup from '../job-watch-followup';
import {RequestTranslation,type WorkerQuotationFlow} from './worker-extras';
import {validQuote} from './worker-extra-logic';
import {BreakdownFields,BreakdownView,FinalRows,savedParts,sumParts,type Parts} from './quote-breakdown';
import {CustomerTrack} from './worker-customer-track';
import type {WorkerActions} from './worker-actions';
import {canReportWorkload,canComplete} from './dashboard-action-logic';
import type {Booking,Tab,Pricing} from './dashboard-logic';
import {
    money,dateKey,quotationEarning,shortTime
} from './dashboard-logic';
import {getIST} from '../../lib/utils';

export type ServiceRequest={
    id:string;
    category:string;
    status:string;
    expires_at:string;
    is_emergency:boolean;
    distance_km?:number|null;
    scheduled_date?:string;
    scheduled_time?:string;
    description_original?:string;
    preference_fee?:number;
};

export type Quote={
    id:string;
    request_id:string;
    status:string;
    amount:number;
    agreed_amount?:number;
    customer_offer?:number;
    round:number;
    breakdown?:Parts|null;
    initial_breakdown?:Parts|null;
};

export type Achievement={
    achievement_id:string;
    category:string;
    name:string;
    description:string;
    unlocked_at:string;
};

export const tabMeta:Record<Tab,[string,string]>={
    requests:['Incoming Service Requests','Review customer problems and submit your quotations.'],
    pending:[
        'Pending Requests',
        'New job requests waiting for your response'
    ],
    accepted:[
        'Accepted Jobs',
        'Jobs you have accepted — head to the customer location'
    ],
    arrived:[
        'Arrived',
        'Verify the Arrival OTP, complete the job, then verify Completion OTP'
    ],
    completed:[
        'Completed Jobs',
        'Jobs you have finished'
    ],
    cancelled:[
        'Cancelled / Rejected',
        'Jobs that did not go ahead'
    ]
};

const emptyMessages:Record<Tab,[string,string,string]>={
    requests:['inbox','No requests','New service requests will show up here.'],
    pending:[
        'bell','No pending requests',
        'New job requests will show up here as soon as they come in.'
    ],
    accepted:[
        'car','No accepted jobs',
        'Accept a pending request to see it here.'
    ],
    arrived:[
        'pin','No active arrivals',
        'Jobs you have marked as arrived will show up here.'
    ],
    completed:[
        'check-c','No completed jobs yet',
        'Finished jobs will appear here.'
    ],
    cancelled:[
        'x-c','No cancelled or rejected jobs',
        'Rejected or cancelled bookings will show up here.'
    ]
};

const statuses:Record<string,[string,string]>={
    Pending:['bdg-pending','🔔 Pending'],
    Accepted:['bdg-accepted','🚗 Accepted'],
    Arrived:['bdg-arrived','📍 Arrived'],
    Completed:['bdg-completed','✅ Completed'],
    Rejected:['bdg-rejected','❌ Rejected'],
    Cancelled:['bdg-cancelled','❌ Cancelled']
};

function Empty({icon,title,description}:{
    icon:string;
    title:string;
    description:string;
}){
    return <div className="empty">
        <div className="empty-ico">
            <svg className="ic" aria-hidden="true">
                <use href={'#i-'+icon}/>
            </svg>
        </div>
        <h3>{qfSvgText((title))}</h3>
        <p>{qfSvgText((description))}</p>
    </div>;
}

function VisitReceipt({booking}:{booking:Booking}){
    const [busy,setBusy]=useState(false);
    const [acknowledged,setAcknowledged]=useState(false);
    const [error,setError]=useState('');

    async function confirm(){
        if(busy||acknowledged)return;
        setBusy(true);
        setError('');
        try{
            const result=await getBrowserClient().rpc('qf_confirm_visit_charge',{
                p_booking_id:booking.id
            });
            if(result.error)throw result.error;
            setAcknowledged(true);
        }catch(e){
            setError(e instanceof Error?e.message:'Unable to confirm compensation.');
        }finally{setBusy(false);}
    }

    return <div className="job-acts">
        <button className="jbtn jbtn-accept"
            disabled={busy||acknowledged}
            onClick={()=>void confirm()}>
            {acknowledged?'Cash acknowledged':'Confirm Rs 50 cash received'}
        </button>
        {error&&<p role="alert">{error}</p>}
    </div>;
}

export function JobList({jobs,tab,pricing,actions,workerId}:{
    workerId:string;
    jobs:Booking[];
    tab:Tab;
    pricing:Pricing|null;
    actions:WorkerActions;
}){
    if(!jobs.length){
        const [icon,title,description]=emptyMessages[tab];

        return <Empty icon={icon}
            title={title} description={description}/>;
    }

    return <>
        {qfSvgText((jobs.map(b=>{
            const cls=b.status==='Accepted'?'accepted':
                b.status==='Completed'?'completed-card':
                ['Rejected','Cancelled'].includes(b.status)?
                    'cancelled-card':b.is_emergency?'urgent':'';

            const [badge,label]=statuses[b.status]??
                ['bdg-status',b.status||'—'];

            return <div key={b.id}
                className={'job-card '+cls}
                id={'jcard-'+b.id}>

                <div className="job-top">
                    <div className="job-left">
                        <div className={
                            'job-ico '+(b.is_emergency?'urg':'')
                        }>
                            {qfSvgText((b.is_emergency?'🚨':'🔧'))}
                        </div>

                        <div className="job-info">
                            <div className="job-name">
                                {qfSvgText((b.service||'Service'))}
                                {qfSvgText((Number(b.quantity??1)>1?
                                    ' × '+Number(b.quantity):''))}

                                {qfSvgText((b.job_size==='small'&&
                                    <span className="badge bdg-size">Small job</span>))}

                                {qfSvgText((b.job_size==='large'&&
                                    <span className="badge bdg-size">Large job</span>))}

                                {qfSvgText((b.is_emergency&&
                                    <span className="badge bdg-emerg">{qfSvgText("🚨 Emergency")}</span>))}
                            </div>

                            <div className="job-meta">
                                <span className={'badge '+badge}>
                                    {qfSvgText((label))}
                                </span>
                            </div>

                            {qfSvgText((b.address&&
                                <div className="job-addr">{qfSvgText("📍 ")}{qfSvgText((b.address))}</div>))}

                            {qfSvgText((b.notes&&
                                <div className="job-notes">{qfSvgText((b.notes))}</div>))}
                        </div>
                    </div>

                    <div>
                        <div className="job-price">{qfSvgText((money(b.qf_pricing_version===2?(["Cancelled","Rejected"].includes(b.status)?0:b.worker_earning):b.price)))}</div>
                    </div>
                </div>

                {qfSvgText((b.workload_revision&&
                    <div className="job-notes">
                        <strong>Price adjustment: {qfSvgText((b.workload_revision.state))}</strong>
                        <p>{qfSvgText((b.workload_revision.reason))}</p>
                        {b.workload_revision.state==='approved'&&b.payment_method==='gpay'&&
                            <p><strong>Payment: {b.qf_paid_at?'Paid':'Pending'}</strong></p>}
                        {Boolean((b.workload_revision as any).breakdown)&&<details className="qf-fp-drop">
                            <summary>{b.workload_revision.state==='approved'?'Final quote':'Quotation breakdown'}</summary>
                            <FinalRows r={b.workload_revision} cls="qb-row" box="qb-view qb-block" finalOnly={b.workload_revision.state==='approved'}/>
                        </details>}
                        {b.workload_revision.compensation_status==='pending_review'&&
                            <p><strong>Cancellation case under admin review.</strong></p>}
                        {['fraud','not_applicable'].includes(b.workload_revision.compensation_status||'')&&
                            <p><strong>Compensation: Rs 0</strong></p>}
                        {Number(b.workload_revision.visit_charge)===50&&
                            <p><strong>{b.workload_revision.visit_paid_at?'Compensation acknowledged: ':'Compensation due: '}{money(50)}</strong></p>}
                        {b.payment_method==='cash'&&b.workload_revision.compensation_status==='eligible'&&!b.workload_revision.visit_paid_at&&
                            <VisitReceipt booking={b}/>}
                        <p className="qf-fp-totals">
                            <span>Earlier quotation: {money(b.qf_pricing_version===2?(b.workload_revision as any).old_earning:b.workload_revision.old_price)}</span>
                            <span>Revised quotation: {money(b.qf_pricing_version===2?(b.workload_revision as any).new_earning:b.workload_revision.new_price)}</span>
                        </p>
                    </div>))}

                {b.status==='Cancelled'&&b.workload_revision?.compensation_status&&
                    <JobWatchFollowup bookingId={b.id} role="worker"/>}

                {qfSvgText((canReportWorkload(b)&&
                    <div className="job-acts">
                        <button
                            disabled={actions.busy}
                            className="jbtn jbtn-accept"
                            onClick={()=>actions.open('workload',b)}
                        >
                            Adjust Price
                        </button>
                    </div>))}

                {qfSvgText((b.status==='Arrived'&&b.workload_revision?.state==='pending'&&
                    <div className="job-acts">
                        <button
                            disabled={actions.busy}
                            className="jbtn jbtn-reject"
                            onClick={()=>actions.open('withdraw',b)}
                        >
                            Withdraw Price Adjustment
                        </button>
                    </div>))}

                {qfSvgText((b.status==='Pending'&&
                    <div className="job-acts">
                        <button disabled={actions.busy} onClick={()=>actions.open("accept",b)} className="jbtn jbtn-accept">{qfSvgText("✅ Accept")}</button>
                        <button disabled={actions.busy} onClick={()=>actions.open("reject",b)} className="jbtn jbtn-reject">
                            ✖ Reject
                        </button>
                    </div>))}

                {qfSvgText((b.status==='Accepted'&&
                    <div className="job-acts">
                        <button disabled={actions.busy} onClick={()=>actions.open("arrival",b)} className="jbtn jbtn-arrive">{qfSvgText("📍 Mark Arrived")}</button>
                        {qfSvgText((actions.contacts[b.user_id||""]&&<a className="jbtn jbtn-call" href={"tel:"+actions.contacts[b.user_id||""]}>{qfSvgText("📞 Call Customer")}</a>))}
                        <button disabled={actions.busy} onClick={()=>actions.open("cancel",b)} className="jbtn jbtn-reject">
                            ✖ Cancel Booking
                        </button>
                    </div>))}

                {qfSvgText((b.status==='Arrived'&&
                    <div className="job-acts">
                        {qfSvgText((canComplete(b)?<button disabled={actions.busy} onClick={()=>actions.open("completion",b)} className="jbtn jbtn-complete">{qfSvgText("✅ Verify Completion OTP")}</button>:<span>{b.workload_revision?.state==='pending'?'Waiting for customer approval.':'Waiting for customer payment.'}</span>))}
                    </div>))}
                {b.status==='Arrived'&&!b.qf_paid_at&&
                    <div className="job-acts">
                        <button disabled={actions.busy}
                            className="jbtn jbtn-reject"
                            onClick={()=>actions.open('cancel',b)}>
                            Cancel Booking
                        </button>
                    </div>}
                {qfSvgText((b.status==='Accepted'&&<CustomerTrack booking={b} userId={workerId}/>))}
            </div>;
        })))}
    </>;
}

function requestNotice(r:ServiceRequest,quote?:Quote){
    if(!quote)return ['alert','New',Number(r.preference_fee||0)>0?
        'A returning customer requested you':
        'New request: send your quote'];
    if(quote.status==='countered')return ['alert','Counter',
        'Customer offered '+money(quote.customer_offer)+': reply now'];
    if(quote.status==='agreed')return ['good','Agreed',
        'Price agreed at '+money(quote.agreed_amount)+': awaiting checkout'];
    if(quote.status==='quoted')return ['wait','Quoted',
        'You quoted '+money(quote.amount)+': waiting for customer'];
    if(quote.status==='withdrawn')return ['alert','Withdrawn',
        'Quote withdrawn: you can send a new one'];
    return ['wait','Update','Quotation '+quote.status];
}

/* QF_DIRECT_UI_V4 */
function RequestCard({r,quote,pricing,multiple,flow,editor,onEdit,onBack}:{
    flow:WorkerQuotationFlow;
    r:ServiceRequest;
    quote?:Quote;
    pricing:Pricing|null;
    multiple:boolean;
    editor:boolean;
    onEdit:()=>void;
    onBack:()=>void;
}){
    const [edit,setEdit]=useState<Parts|null>(null);

    const canQuote=!quote||
        (['quoted','withdrawn'].includes(quote.status)&&
        Number(quote.round)===0);

    const parts:Parts=edit??savedParts(quote)??{};
    const total=sumParts(parts);
    const amount=total?String(total):
        (!edit&&canQuote?String(quote?.amount??''):'');

    const earningAmount=canQuote?amount:
        quote?.status==='agreed'?quote.agreed_amount:
        quote?.status==='countered'?quote.customer_offer:
        quote?.amount;

    const earning=quotationEarning(
        earningAmount,r.is_emergency,r.preference_fee,pricing
    );


    const distance=r.distance_km!=null&&
        Number.isFinite(Number(r.distance_km))?
        Number(r.distance_km).toFixed(1)+' km':
        'Distance unavailable';

    const content=<div className="qreq-body">
        <div className="job-name">
            {qfSvgText((r.category))}
            {qfSvgText((r.is_emergency&&
                <span className="badge bdg-emerg">{qfSvgText("🚨 Emergency")}</span>))}
        </div>

        {qfSvgText((Number(r.preference_fee||0)>0&&
            <p className="qreq-emerg">
                <strong>Returning customer · Requested you</strong>

            </p>))}

        {Number(r.preference_fee||0)>0&&!quote&&<button type="button" className="jbtn negotiation-withdraw-btn" disabled={flow.busy} onClick={()=>void flow.declinePreferred(r.id)}>Decline preferred request</button>}
        <div className="qreq-meta">
            <div className="quotation-distance">{qfSvgText("📍 ")}{qfSvgText((distance))}</div>
            <div className="qreq-sched">{qfSvgText("📅 ")}{qfSvgText((r.scheduled_date||'—'))}{qfSvgText(" · 🕒 ")}{qfSvgText((shortTime(r.scheduled_time)||'—'))}
            </div>
        </div>

        <div className="qreq-block">
            <strong>Customer's problem</strong>

            <RequestTranslation request={r} flow={flow}/>
            <button type="button" className="qfp-btn" onClick={()=>void showRequestPhotos(getBrowserClient(),r.id)}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 7h3l2-2h6l2 2h3v12H4z"/><circle cx="12" cy="13" r="3.5"/></svg>
                View photos & video
            </button>
        </div>

        {qfSvgText((r.is_emergency&&
            <p className="qreq-emerg">
                {qfSvgText(('Emergency booking'))}
            </p>))}

        {qfSvgText((quote&&
            <div className="worker-quotation-summary">
                <strong className="worker-quote-heading">
                    {qfSvgText((quote.status==='agreed'?
                        'Original quotation':'Your quotation'))}:
                    {qfSvgText((' '+money(quote.amount)))}
                </strong>

                <BreakdownView quote={quote}/>

                {qfSvgText((quote.status==='countered'&&
                    <div className="negotiation-counter-received">
                        <strong>{qfSvgText("💬 Customer's counter offer:")}{qfSvgText((' '+money(quote.customer_offer)))}
                        </strong>
                        <p>Round {qfSvgText((Number(quote.round)))} / 3</p>
                    </div>))}

                {qfSvgText((quote.status==='agreed'&&
                    <div className="negotiation-agreed">
                        <strong>✓ Agreed price: {qfSvgText((money(quote.agreed_amount)))}</strong>
                        <p>Awaiting customer checkout.</p>
                    </div>))}

                <button disabled={flow.busy} onClick={()=>flow.open(quote.id)}
                    className="jbtn jbtn-accept negotiation-view-btn">{qfSvgText("💬 View Negotiation")}</button>
            </div>))}

        {qfSvgText((canQuote?
            <div className="qreq-quote-form">
                <BreakdownFields id={r.id} parts={parts} disabled={flow.busy} onChange={setEdit} inline/>
                <div className="qreq-price-field">
                    <label htmlFor={'quote-'+r.id}>
                        Total quote (₹)
                    </label>

                    <input
                        type="number"
                        readOnly
                        min="1"
                        max="100000"
                        step="1"
                        id={'quote-'+r.id}
                        value={amount}
                        className="qreq-input"
                        placeholder="Enter amount"
                    />
                </div>

                <div className="qreq-earnings-field">
                    <span className="qreq-field-label">
                        Your earnings
                    </span>

                    <div className="qreq-earnings">
                        <strong aria-live="polite">
                            {qfSvgText((earning===null?'—':money(earning)))}
                        </strong>
                    </div>
                </div>



                <button disabled={flow.busy||!validQuote(total,quote)} className="jbtn jbtn-accept" onClick={async()=>{if(await flow.submit(r.id,total,parts)){setEdit(null);onBack();}}}>
                    {qfSvgText((quote?.status==='quoted'?
                        'Update Quotation':'Submit Quotation'))}
                </button>
            </div>:
            <div className="qreq-earnings">
                <span>Your earnings</span>
                <strong>{qfSvgText((earning===null?'—':money(earning)))}</strong>

            </div>))}
    </div>;

    const [tone,label,note]=requestNotice(r,quote);

    if(editor)return <div className="job-card qreq-card qf-quote-editor" data-request-id={r.id}>
        <button type="button" className="qf-requests-back" onClick={onBack}>
            Back to Incoming Requests
        </button>
        <h2 className="qf-editor-heading">Prepare Quotation</h2>
        {content}
    </div>;

    return <div className="job-card qreq-card qf-compact-quote" data-request-id={r.id}>
        <div className="qf-rq-sum">
                <span className="qf-rq-ico"><svg className="ic" aria-hidden="true"><use href="#i-wrench"/></svg></span>
                <span className="qf-rq-info">
                    <span className="qf-rq-title">{qfSvgText((r.category))}{r.is_emergency&&<span className="badge bdg-emerg">Emergency</span>}</span>
                    <span className="qf-rq-desc">{r.description_original||''}</span>
                    <span className="qf-rq-meta"><span>{distance}</span><span>{r.scheduled_date||'-'}</span><span>{shortTime(r.scheduled_time)||'-'}</span>{quote&&<span className="price">{money(quote.status==='agreed'?quote.agreed_amount:quote.amount)}</span>}</span>
                </span>
                <span className="qf-rq-status">{label}</span>
                <span className={'qf-rq-note '+tone}><span className="qf-rq-dot"></span>{note}</span>
        </div>
        <div className="qf-quote-actions">
            {canQuote&&<button type="button" className="jbtn jbtn-accept"
                disabled={flow.busy} onClick={onEdit}>
                {quote?'Edit Quotation':'Send Quotation'}
            </button>}
            {quote&&<button type="button" className="jbtn"
                disabled={flow.busy} onClick={()=>flow.open(quote.id)}>
                View Negotiation
            </button>}
            {!canQuote&&<button type="button" className="jbtn" onClick={onEdit}>
                View Details
            </button>}
        </div>
    </div>;
}

export function RequestList({
    requests,quotes,effective,emergency,pricing,flow
}:{
    flow:WorkerQuotationFlow;
    requests:ServiceRequest[];
    quotes:Quote[];
    effective:boolean;
    emergency:boolean;
    pricing:Pricing|null;
}){
    const [editorId,setEditorId]=useState<string|null>(null);
    const activeEditor=requests.some(r=>r.id===editorId)?editorId:null;

    function closeEditor(){
        setEditorId(null);
        window.scrollTo(0,0);
    }

    if(!effective)return <Empty icon="moon"
        title="You are offline"
        description={emergency?
            'Enable emergency availability to receive emergency requests.':
            'Go online to receive quotation requests.'}/>;

    if(!requests.length)return <Empty icon="inbox"
        title="No incoming requests"
        description="Eligible customer requests will appear here."/>;

    return <>
        {qfSvgText((requests.filter(r=>!activeEditor||r.id===activeEditor).map(r=>
            <RequestCard key={r.id}
                r={r}
                quote={quotes.find(q=>q.request_id===r.id)}
                pricing={pricing}
                multiple={requests.length>1}
                editor={r.id===activeEditor}
                onEdit={()=>{setEditorId(r.id);window.scrollTo(0,0);}}
                onBack={closeEditor}
                flow={flow}
            />
        )))}
    </>;
}

export function Timeline({jobs}:{jobs:Booking[]}){
    const upcoming=jobs.filter(b=>[
        'Pending','Confirmed','Scheduled','Accepted','Arrived'
    ].includes(b.status)).sort(
        (a,b)=>Date.parse(a.created_at||'')-
            Date.parse(b.created_at||'')
    );

    if(!upcoming.length)
        return <div className="tl-empty">No upcoming bookings</div>;

    const groups=new Map<string,Booking[]>();

    for(const b of upcoming){
        const key=b.created_at?.split('T')[0]||'Unknown';
        groups.set(key,[...(groups.get(key)||[]),b]);
    }

    const ist=getIST();
    const today=ist.toISOString().split('T')[0];
    const tomorrow=new Date(ist);

    tomorrow.setDate(tomorrow.getDate()+1);

    return <>
        {qfSvgText(([...groups.keys()].sort().map(key=>
            <div key={key}>
                <div className="tl-day-lbl">{qfSvgText("📅 ")}{qfSvgText((key===today?'Today':
                        key===tomorrow.toISOString().split('T')[0]?
                            'Tomorrow':key))}
                </div>

                {qfSvgText((groups.get(key)?.map(b=>
                    <div className="tl-item" key={b.id}>
                        <div className="tl-dot"/>
                        <div>
                            <div className="tl-name">
                                {qfSvgText((b.service_name||b.service||'Service'))}
                            </div>
                            <div className="tl-meta">
                                {qfSvgText((b.address||'No address'))} ·
                                <span className="tl-status">
                                    {qfSvgText((b.status))}
                                </span>
                            </div>
                        </div>
                    </div>
                )))}
            </div>
        )))}
    </>;
}

export function Calendar({
    jobs,month,selected,setMonth,setSelected,close
}:{
    jobs:Booking[];
    month:Date;
    selected:string;
    setMonth:(d:Date)=>void;
    setSelected:(s:string)=>void;
    close:()=>void;
}){
    const y=month.getFullYear();
    const m=month.getMonth();

    const offset=new Date(y,m,1).getDay();
    const count=new Date(y,m+1,0).getDate();
    const today=dateKey(new Date());

    const monthLabel=month.toLocaleDateString('en-US',{
        month:'long',
        year:'numeric'
    });

    const selectedJobs=jobs.filter(
        b=>String(b.date||'').split('T')[0]===selected
    );

    return <div className="modal-bg on" id="calendarModal"
        onClick={e=>{if(e.currentTarget===e.target)close()}}>
        <div className="modal cal-modal-box" role="dialog"
            aria-modal="true" aria-label="Booking Calendar">

            <div className="cal-hdr">
                <h3>Booking Calendar</h3>

                <button aria-label="Close calendar"
                    className="cal-close-btn" onClick={close}>×</button>
            </div>

            <div className="cal-nav">
                <button aria-label="Previous month"
                    className="cal-nav-btn"
                    onClick={()=>setMonth(new Date(y,m-1,1))}>
                    ‹
                </button>

                <span className="cal-month-lbl">{qfSvgText((monthLabel))}</span>

                <button aria-label="Next month"
                    className="cal-nav-btn"
                    onClick={()=>setMonth(new Date(y,m+1,1))}>
                    ›
                </button>
            </div>

            <div className="cal-weekdays">
                {qfSvgText((['Su','Mo','Tu','We','Th','Fr','Sa'].map(day=>
                    <span key={day}>{qfSvgText((day))}</span>
                )))}
            </div>

            <div className="cal-grid">
                {qfSvgText((Array.from({length:offset},(_,i)=>
                    <div className="cal-cell cal-empty" key={'empty-'+i}/>
                )))}

                {qfSvgText((Array.from({length:count},(_,i)=>{
                    const key=dateKey(new Date(y,m,i+1));
                    const total=jobs.filter(b=>
                        String(b.date||'').split('T')[0]===key
                    ).length;

                    const level=total>=3?'cal-high':
                        total>=1?'cal-mid':'cal-none';

                    return <div className="cal-cell" key={key}>
                        <button type="button"
                            onClick={()=>setSelected(key)}
                            className={
                                'cal-day '+level+
                                (key===today?' cal-today':'')+
                                (key===selected?' cal-selected':'')
                            }>
                            <span className="cal-daynum">{qfSvgText((i+1))}</span>
                            {qfSvgText((total>0&&
                                <span className="cal-badge">{qfSvgText((total))}</span>))}
                        </button>
                    </div>;
                })))}
            </div>

            <div className="cal-list-title">
                Bookings for {qfSvgText((selected))}
            </div>

            <div className="cal-booking-list">
                {qfSvgText((!selectedJobs.length?
                    <div className="cal-empty-list">
                        No bookings for this date.
                    </div>:
                    selectedJobs.map(b=>
                        <div key={b.id} className="cal-booking-item">
                            <div>{qfSvgText("🕒 ")}{qfSvgText((b.time||'—'))}</div>
                            <div>{qfSvgText("🔧 ")}{qfSvgText((b.service_name||b.service||'Service'))}</div>
                            {qfSvgText((b.address&&<div>{qfSvgText("🏠 ")}{qfSvgText((b.address))}</div>))}
                            <div>{qfSvgText("📍 ")}{qfSvgText((b.status))}</div>
                        </div>
                    )))}
            </div>
        </div>
    </div>;
}
