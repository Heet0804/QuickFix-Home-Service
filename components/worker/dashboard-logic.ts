
export type Tab=
    'requests'|'pending'|'accepted'|'arrived'|'completed'|'cancelled';

export type Booking={
    id:string;
    status:string;
    w_status?:string;
    user_id?:string;
    customer_lat?:number|null;
    customer_lng?:number|null;
    worker_live_lat?:number|null;
    worker_live_lng?:number|null;
    area_id?:string|number|null;
    areaId?:string|number|null;
    worker_role?:string;
    pass_used?:boolean;
    pass_id?:string|number|null;
    payment_method?:string;
    workload_multiplier_snapshot?:number|null;
    service?:string;
    service_name?:string;
    quantity?:number;
    job_size?:string;
    is_emergency?:boolean;
    address?:string;
    notes?:string;
    price?:number;
    base_price?:number;
    worker_share_snapshot?:number|null;
    worker_earning?:number|null;
    created_at?:string;
    completed_at?:string;
    date?:string;
    time?:string;
    review_rating?:number;
    qf_paid_at?:string|null;
    workload_revision?:{
        id?:string;
        state:string;
        reason?:string;
        old_price?:number;
        new_price?:number;
        visit_charge?:number;
        visit_paid_at?:string|null;
        compensation_status?:string;
        evidence_path?:string|null;
        resolved_at?:string;
    }|null;
};

export type Pricing={
    normalShare:number;
    emergencyShare:number;
    legacyShare:number;
    emergency:number;
    visitFee:number;
};

export function getPricing(
    rows:Array<{key:string;value:unknown}>
):Pricing|null{
    const settings=Object.fromEntries(
        rows.map(row=>[row.key,Number(row.value)])
    );

    const p={
        normalShare:settings.worker_share_normal??0.85,
        emergencyShare:settings.worker_share_emergency??0.80,
        visitFee:100,
        legacyShare:settings.worker_share??0.80,
        emergency:settings.emergency_multiplier
    };

    if(![p.normalShare,p.emergencyShare,p.legacyShare].every(
        n=>Number.isFinite(n)&&n>=0&&n<=1
    ))return null;

    if(!Number.isFinite(p.emergency)||p.emergency<=0)
        return null;

    return p;
}

export function quotationEarning(
    amount:unknown,
    emergency:boolean,
    preferenceFee:unknown,
    p:Pricing|null
):number|null{
    const value=Number(amount);

    if(!p||!Number.isInteger(value)||value<1||value>100000)
        return null;

    const rate=emergency?p.emergency:1;
    const round=(n:number)=>Math.round(Math.round(n*1e6)/1e6);
    const service=round(value*rate);
    const first=Math.min(service,200);
    const second=Math.min(Math.max(service-200,0),300);
    const remaining=Math.max(service-500,0);
    const share=emergency?p.emergencyShare:p.normalShare;

    return round(
        first*(emergency?0.85:0.90)+
        second*(emergency?0.85:0.87)+
        remaining*(emergency?0.80:0.85)+
        p.visitFee*share
    )+round(Number(preferenceFee||0)*0.30);
}

export function jobsByTab(
    tab:Tab,
    bookings:Booking[],
    available:Booking[]
):Booking[]{
    if(tab==='requests')return [];
    if(tab==='pending')return available;

    if(tab==='cancelled'){
        return bookings.filter(
            b=>b.status==='Rejected'||b.status==='Cancelled'
        );
    }

    const status={
        accepted:'Accepted',
        arrived:'Arrived',
        completed:'Completed'
    }[tab];

    return bookings.filter(b=>b.status===status);
}

export function emergencyHours(date:Date):boolean{
    const parts=new Intl.DateTimeFormat('en-GB',{
        timeZone:'Asia/Kolkata',
        hour:'2-digit',
        minute:'2-digit',
        hourCycle:'h23'
    }).formatToParts(date);

    const hour=Number(parts.find(p=>p.type==='hour')?.value);
    const minute=Number(parts.find(p=>p.type==='minute')?.value);
    const minutes=hour*60+minute;

    return minutes>=1230||minutes<510;
}

export function money(n:unknown){
    return '₹'+Number(n??0).toLocaleString('en-IN');
}

export function grade(n:number|null){
    return n==null?'':n>=75?' good':n>=50?' warn':' bad';
}

export function dateKey(d:Date){
    return String(d.getFullYear())+'-'+
        String(d.getMonth()+1).padStart(2,'0')+'-'+
        String(d.getDate()).padStart(2,'0');
}

export function earningsSummary(
    bookings:Booking[],
    ist:Date
){
    const todayKey=ist.toISOString().split('T')[0];
    const weekStart=new Date(ist);

    const dow=ist.getDay()===0?6:ist.getDay()-1;

    weekStart.setDate(ist.getDate()-dow);
    weekStart.setHours(0,0,0,0);

    const monthStart=new Date(
        ist.getFullYear(),ist.getMonth(),1
    );

    const result={today:0,week:0,month:0};

    for(const b of bookings){
        const visit=Number(b.workload_revision?.visit_charge)||0;
        if(b.status!=='Completed'&&!visit)continue;

        const ts=(visit&&b.workload_revision?.resolved_at)||b.completed_at||b.created_at;
        if(!ts)continue;

        const d=new Date(ts);
        if(!Number.isFinite(d.getTime()))continue;

        const amount=visit||Number(b.worker_earning)||0;

        if(d>=monthStart)result.month+=amount;
        if(d>=weekStart)result.week+=amount;
        if(d.toISOString().split('T')[0]===todayKey)
            result.today+=amount;
    }

    return result;
}

export function earningLabel(b:Booking,p:Pricing|null){
    if(b.status==='Cancelled'||b.status==='Rejected'){
        if(b.workload_revision?.compensation_status==='pending_review')
            return 'Under review';
        return money(Number(b.workload_revision?.visit_charge||0));
    }

    if(b.status==='Pending'&&b.worker_share_snapshot==null){
        if(!p||b.base_price==null)return 'Not available';
        return '₹'+Math.round(Number(b.base_price)*p.legacyShare);
    }

    return b.worker_earning==null?
        'Not available':money(b.worker_earning);
}

export function shortTime(t:unknown):string{
    return String(t||'').replace(/^(\d{1,2}:\d{2}):\d{2}$/,'$1');
}

export function quotationEarningNote(
    amount:unknown,
    emergency:boolean,
    preferenceFee:unknown,
    p:Pricing|null
):string{
    if(!p||quotationEarning(amount,emergency,preferenceFee,p)===null)return '';

    const rate=emergency?p.emergency:1;
    const fee=p.visitFee;
    const total=Math.round(Number(amount)*rate)+fee;
    const earning=quotationEarning(amount,emergency,0,p);
    const bonus=Math.round(Number(preferenceFee||0)*0.30);

    return 'You get \u20B9'+earning+' from \u20B9'+total+' (progressive commission + \u20B9'+fee+' visiting fee'+
        (rate!==1?', emergency rate applied to service':'')+')'+
        (bonus?' + \u20B9'+bonus+' returning customer bonus':'')+'.';
}
