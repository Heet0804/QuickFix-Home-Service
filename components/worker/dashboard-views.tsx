
'use client';

import {useState} from 'react';
import {RequestTranslation,type WorkerQuotationFlow} from './worker-extras';
import {validQuote} from './worker-extra-logic';
import {CustomerTrack} from './worker-customer-track';
import type {WorkerActions} from './worker-actions';
import {canReportWorkload,canComplete} from './dashboard-action-logic';
import type {Booking,Tab,Pricing} from './dashboard-logic';
import {
    money,dateKey,earningLabel,quotationEarning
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
};

export type Achievement={
    achievement_id:string;
    category:string;
    name:string;
    description:string;
    unlocked_at:string;
};

export const tabMeta:Record<Tab,[string,string]>={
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
        <h3>{title}</h3>
        <p>{description}</p>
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
        {jobs.map(b=>{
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
                            {b.is_emergency?'🚨':'🔧'}
                        </div>

                        <div className="job-info">
                            <div className="job-name">
                                {b.service||'Service'}
                                {Number(b.quantity??1)>1?
                                    ' × '+Number(b.quantity):''}

                                {b.job_size==='small'&&
                                    <span className="badge bdg-size">Small job</span>}

                                {b.job_size==='large'&&
                                    <span className="badge bdg-size">Large job</span>}

                                {b.is_emergency&&
                                    <span className="badge bdg-emerg">
                                        🚨 Emergency
                                    </span>}
                            </div>

                            <div className="job-meta">
                                <span className={'badge '+badge}>
                                    {label}
                                </span>
                            </div>

                            {b.address&&
                                <div className="job-addr">📍 {b.address}</div>}

                            {b.notes&&
                                <div className="job-notes">{b.notes}</div>}
                        </div>
                    </div>

                    <div>
                        <div className="job-price">{money(b.price)}</div>
                        <div className="job-earn">
                            You earn {earningLabel(b,pricing)}
                        </div>
                    </div>
                </div>

                {b.workload_revision&&
                    <div className="job-notes">
                        <strong>Workload revision: {b.workload_revision.state}</strong>
                        <p>{b.workload_revision.reason}</p>
                        <p>
                            Original total: {money(b.workload_revision.old_price)}
                            {' · Proposed total: '}
                            {money(b.workload_revision.new_price)}
                        </p>
                    </div>}

                {canReportWorkload(b)&&
                    <div className="job-acts">
                        <button
                            disabled={actions.busy}
                            className="jbtn jbtn-accept"
                            onClick={()=>actions.open('workload',b)}
                        >
                            Report workload mismatch
                        </button>
                    </div>}

                {b.status==='Arrived'&&b.workload_revision?.state==='pending'&&
                    <div className="job-acts">
                        <button
                            disabled={actions.busy}
                            className="jbtn jbtn-reject"
                            onClick={()=>actions.open('withdraw',b)}
                        >
                            Withdraw revision
                        </button>
                    </div>}

                {b.status==='Pending'&&
                    <div className="job-acts">
                        <button disabled={actions.busy} onClick={()=>actions.open("accept",b)} className="jbtn jbtn-accept">
                            ✅ Accept
                        </button>
                        <button disabled={actions.busy} onClick={()=>actions.open("reject",b)} className="jbtn jbtn-reject">
                            ✖ Reject
                        </button>
                    </div>}

                {b.status==='Accepted'&&
                    <div className="job-acts">
                        <button disabled={actions.busy} onClick={()=>actions.open("arrival",b)} className="jbtn jbtn-arrive">
                            📍 Mark Arrived
                        </button>
                        {actions.contacts[b.user_id||""]&&<a className="jbtn jbtn-call" href={"tel:"+actions.contacts[b.user_id||""]}>📞 Call Customer</a>}
                        <button disabled={actions.busy} onClick={()=>actions.open("cancel",b)} className="jbtn jbtn-reject">
                            ✖ Cancel Booking
                        </button>
                    </div>}

                {b.status==='Arrived'&&
                    <div className="job-acts">
                        {canComplete(b)?<button disabled={actions.busy} onClick={()=>actions.open("completion",b)} className="jbtn jbtn-complete">✅ Verify Completion OTP</button>:<span>Awaiting customer approval or withdrawal.</span>}
                    </div>}
                {b.status==='Accepted'&&<CustomerTrack booking={b} userId={workerId}/>}
            </div>;
        })}
    </>;
}

function RequestCard({r,quote,pricing,multiple,flow}:{
    flow:WorkerQuotationFlow;
    r:ServiceRequest;
    quote?:Quote;
    pricing:Pricing|null;
    multiple:boolean;
}){
    const [draft,setDraft]=useState<string|null>(null);

    const canQuote=!quote||
        (['quoted','withdrawn'].includes(quote.status)&&
        Number(quote.round)===0);

    const amount=draft??
        (canQuote?String(quote?.amount??''):'');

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
            {r.category}
            {r.is_emergency&&
                <span className="badge bdg-emerg">🚨 Emergency</span>}
        </div>

        {Number(r.preference_fee||0)>0&&
            <p className="qreq-emerg">
                <strong>Returning customer · Requested you</strong>
                {' · Extra earnings '}
                {money(Math.round(Number(r.preference_fee)*0.30))}
            </p>}

        <div className="qreq-meta">
            <div className="quotation-distance">📍 {distance}</div>
            <div className="qreq-sched">
                📅 {r.scheduled_date||'—'} · 🕒 {r.scheduled_time||'—'}
            </div>
        </div>

        <div className="qreq-block">
            <strong>Customer's problem</strong>

            <RequestTranslation request={r} flow={flow}/>
        </div>

        {r.is_emergency&&
            <p className="qreq-emerg">
                {pricing?
                    'Emergency pricing: '+pricing.emergency+
                    '× base price · Earnings: '+
                    Math.round(pricing.emergencyShare*100)+
                    '% of adjusted price.':
                    'Emergency pricing applies.'}
            </p>}

        {quote&&
            <div className="worker-quotation-summary">
                <strong className="worker-quote-heading">
                    {quote.status==='agreed'?
                        'Original quotation':'Your quotation'}:
                    {' '+money(quote.amount)}
                </strong>

                {quote.status==='countered'&&
                    <div className="negotiation-counter-received">
                        <strong>
                            💬 Customer's counter offer:
                            {' '+money(quote.customer_offer)}
                        </strong>
                        <p>Round {Number(quote.round)} / 3</p>
                    </div>}

                {quote.status==='agreed'&&
                    <div className="negotiation-agreed">
                        <strong>✓ Agreed price: {money(quote.agreed_amount)}</strong>
                        <p>Awaiting customer checkout.</p>
                    </div>}

                <button disabled={flow.busy} onClick={()=>flow.open(quote.id)}
                    className="jbtn jbtn-accept negotiation-view-btn">
                    💬 View Negotiation
                </button>
            </div>}

        {canQuote?
            <div className="qreq-quote-form">
                <div className="qreq-price-field">
                    <label htmlFor={'quote-'+r.id}>
                        Base service price (₹)
                    </label>

                    <input
                        type="number"
                        min="1"
                        max="100000"
                        step="1"
                        id={'quote-'+r.id}
                        value={amount}
                        className="qreq-input"
                        placeholder="Enter amount"
                        onChange={e=>setDraft(e.currentTarget.value)}
                    />
                </div>

                <div className="qreq-earnings-field">
                    <span className="qreq-field-label">
                        Estimated earnings
                    </span>

                    <div className="qreq-earnings">
                        <strong aria-live="polite">
                            {earning===null?'—':money(earning)}
                        </strong>
                    </div>
                </div>

                <button disabled={flow.busy||!validQuote(amount,quote)} className="jbtn jbtn-accept" onClick={()=>void flow.submit(r.id,amount)}>
                    {quote?.status==='quoted'?
                        'Update Quotation':'Submit Quotation'}
                </button>
            </div>:
            <div className="qreq-earnings">
                <span>Estimated earnings</span>
                <strong>{earning===null?'—':money(earning)}</strong>
            </div>}
    </div>;

    return <div className="job-card qreq-card"
        data-request-id={r.id}>
        {multiple?
            <details className="qreq-collapse">
                <summary className="qreq-summary">
                    <span className="qreq-sum-main">{r.category}</span>

                    <span className="qreq-sum-meta">
                        <span>📍 {distance}</span>
                        <span>
                            📅 {r.scheduled_date||'—'} · 🕒 {r.scheduled_time||'—'}
                        </span>
                    </span>

                    <span className="qreq-sum-status">
                        {!quote?'Needs quote':
                        quote.status==='agreed'?'✓ Price agreed':
                        quote.status==='countered'?'💬 Counter offer':
                        'Quoted · '+money(quote.amount)}
                    </span>
                </summary>
                {content}
            </details>:content}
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
    if(!effective)return <Empty icon="moon"
        title="You are offline"
        description={emergency?
            'Enable emergency availability to receive emergency requests.':
            'Go online to receive quotation requests.'}/>;

    if(!requests.length)return <Empty icon="inbox"
        title="No incoming requests"
        description="Eligible customer requests will appear here."/>;

    return <>
        {requests.map(r=>
            <RequestCard key={r.id}
                r={r}
                quote={quotes.find(q=>q.request_id===r.id)}
                pricing={pricing}
                multiple={requests.length>1}
                flow={flow}
            />
        )}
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
        {[...groups.keys()].sort().map(key=>
            <div key={key}>
                <div className="tl-day-lbl">
                    📅 {key===today?'Today':
                        key===tomorrow.toISOString().split('T')[0]?
                            'Tomorrow':key}
                </div>

                {groups.get(key)?.map(b=>
                    <div className="tl-item" key={b.id}>
                        <div className="tl-dot"/>
                        <div>
                            <div className="tl-name">
                                {b.service_name||b.service||'Service'}
                            </div>
                            <div className="tl-meta">
                                {b.address||'No address'} ·
                                <span className="tl-status">
                                    {b.status}
                                </span>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        )}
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

                <span className="cal-month-lbl">{monthLabel}</span>

                <button aria-label="Next month"
                    className="cal-nav-btn"
                    onClick={()=>setMonth(new Date(y,m+1,1))}>
                    ›
                </button>
            </div>

            <div className="cal-weekdays">
                {['Su','Mo','Tu','We','Th','Fr','Sa'].map(day=>
                    <span key={day}>{day}</span>
                )}
            </div>

            <div className="cal-grid">
                {Array.from({length:offset},(_,i)=>
                    <div className="cal-cell cal-empty" key={'empty-'+i}/>
                )}

                {Array.from({length:count},(_,i)=>{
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
                            <span className="cal-daynum">{i+1}</span>
                            {total>0&&
                                <span className="cal-badge">{total}</span>}
                        </button>
                    </div>;
                })}
            </div>

            <div className="cal-list-title">
                Bookings for {selected}
            </div>

            <div className="cal-booking-list">
                {!selectedJobs.length?
                    <div className="cal-empty-list">
                        No bookings for this date.
                    </div>:
                    selectedJobs.map(b=>
                        <div key={b.id} className="cal-booking-item">
                            <div>🕒 {b.time||'—'}</div>
                            <div>🔧 {b.service_name||b.service||'Service'}</div>
                            {b.address&&<div>🏠 {b.address}</div>}
                            <div>📍 {b.status}</div>
                        </div>
                    )}
            </div>
        </div>
    </div>;
}
