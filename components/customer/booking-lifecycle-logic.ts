
export type BookingTab =
    'all'|'upcoming'|'completed'|'cancelled';

export type Revision={
    id:string;
    state:string;
    reason:string;
    old_price:number;
    new_price:number;
    loyalty_credit_released?:number;
    new_milestone_discount?:number;
    visit_charge?:number;
    visit_paid_at?:string|null;
    compensation_status?:string;
    evidence_path?:string|null;
};

export type Booking={
    id:string;
    user_id:string;
    worker_id:string|null;
    worker_role:string|null;
    worker_emoji:string|null;
    service:string|null;
    date:string;
    time:string;
    address:string|null;
    notes:string|null;
    price:number|null;
    milestone_discount?:number|null;
    payment_method:string|null;
    qf_paid_at?:string|null;
    coins_redeemed?:number;
    status:string;
    w_status:string|null;
    is_emergency:boolean;
    is_advance:boolean;
    rated:boolean;
    created_at:string|null;
    accepted_at:string|null;
    on_way_at:string|null;
    arrived_at:string|null;
    started_at:string|null;
    completed_at:string|null;
    reviewed_at:string|null;
    worker_live_lat:number|null;
    worker_live_lng:number|null;
    worker_last_seen:string|null;
    customer_lat:number|null;
    customer_lng:number|null;
    area_id:number|null;
    arrival_photo_url:string|null;
    completion_photo_url:string|null;
    preference_fee:number|null;
    pass_used:boolean;
    pass_id?:number|null;
    workload_revision:Revision|null;
    qf_pricing_version?:number;
    worker_earning?:number|null;
    base_price?:number|null;
    discount_amount?:number|null;
};

export type Point={lat:number;lng:number};

export type WorkerProfile={
    id:string;
    name:string|null;
    phone:string|null;
    profile_photo_url:string|null;
};

export type BookingOtp={
    booking_id:string;
    arrival_otp:string|null;
    completion_otp:string|null;
};

const upcoming=[
    'Scheduled','Confirmed','Accepted','Worker on Way','Arrived'
];

export function revealBooking(
    booking:Pick<Booking,'is_advance'|'date'|'time'>,
    now=Date.now()
){
    if(!booking.is_advance)return true;

    const time=String(booking.time||'').slice(0,5);

    if(
        !/^\d{4}-\d{2}-\d{2}$/.test(booking.date)||
        !/^\d{2}:\d{2}$/.test(time)
    )return false;

    const scheduled=Date.parse(
        booking.date+'T'+time+':00+05:30'
    );

    return Number.isFinite(scheduled)&&
        scheduled-now<=600000;
}

export function showProfessional(
    booking:Pick<Booking,'status'|'is_advance'|'date'|'time'>,
    now=Date.now()
){
    return booking.status==='Completed'||
        (
            upcoming.includes(booking.status)&&
            revealBooking(booking,now)
        );
}

export function canCancel(
    booking:Pick<Booking,'status'|'is_advance'|'date'|'time'>,
    now=Date.now()
){
    return ['Pending','Accepted','Confirmed','Scheduled','Worker on Way']
        .includes(booking.status);
}

export function matchesTab(status:string,tab:BookingTab){
    if(tab==='all')return true;
    if(tab==='upcoming')return upcoming.includes(status);
    if(tab==='completed')return status==='Completed';

    return status==='Cancelled';
}

export function eligibleHistory(status:string,rated:boolean){
    return ['Cancelled','Rejected'].includes(status)||
        (status==='Completed'&&rated);
}

export function point(lat:unknown,lng:unknown):Point|null{
    if(lat==null||lng==null||lat===''||lng==='')return null;

    const a=Number(lat),b=Number(lng);

    return Number.isFinite(a)&&Number.isFinite(b)&&
        Math.abs(a)<=90&&Math.abs(b)<=180
        ?{lat:a,lng:b}:null;
}

export function freshWorker(
    booking:Pick<Booking,
        'worker_live_lat'|'worker_live_lng'|'worker_last_seen'
    >,
    now=Date.now()
){
    const gps=point(
        booking.worker_live_lat,booking.worker_live_lng
    );

    const age=now-Date.parse(booking.worker_last_seen||'');

    return gps&&Number.isFinite(age)&&age>=-10000&&age<=120000
        ?gps:null;
}

export function otpFor(
    booking:Pick<Booking,
        'status'|'date'|'time'|'is_advance'|'workload_revision'
    >,
    data:BookingOtp|undefined,
    now=Date.now()
){
    if(!data||!showProfessional(booking,now))return null;

    if(
        booking.status==='Arrived'&&
        booking.workload_revision?.state!=='pending'&&
        /^\d{6}$/.test(data.completion_otp||'')
    )return {kind:'completion',code:data.completion_otp!};

    if(
        ['Accepted','Confirmed','Worker on Way'].includes(booking.status)&&
        /^\d{6}$/.test(data.arrival_otp||'')
    )return {kind:'arrival',code:data.arrival_otp!};

    return null;
}

export function photoPath(
    raw:string|null,
    bookingId:string,
    kind:'arrival'|'completion',
    projectUrl:string
){
    if(!raw)return null;

    try{
        let value=raw;

        if(/^https?:/i.test(value)){
            const url=new URL(value);

            const prefix='/storage/v1/object/public/booking-photos/';

            if(
                url.origin!==new URL(projectUrl).origin||
                !url.pathname.startsWith(prefix)
            )return null;

            value=decodeURIComponent(
                url.pathname.slice(prefix.length)
            );
        }

        const prefix=kind+'_'+bookingId+'_';

        return value.startsWith(prefix)&&
            /^\d+\.(?:jpe?g|png)$/i.test(value.slice(prefix.length))
            ?value:null;
    }catch{
        return null;
    }
}

export const reviewTags=[
    {id:'well_mannered',label:'😊 Well-mannered',type:'positive'},
    {id:'punctual',label:'⏰ Punctual',type:'positive'},
    {id:'professional',label:'💼 Professional',type:'positive'},
    {id:'well_spoken',label:'🗣️ Well-spoken',type:'positive'},
    {id:'skilled',label:'🛠️ Skilled work',type:'positive'},
    {id:'clean_work',label:'✨ Clean & tidy',type:'positive'},
    {id:'good_value',label:'💰 Good value',type:'positive'},
    {id:'friendly',label:'🤝 Friendly',type:'positive'},
    {id:'late',label:'⏱️ Late',type:'negative'},
    {id:'rude',label:'😠 Rude',type:'negative'},
    {id:'unprofessional',label:'🚫 Unprofessional',type:'negative'},
    {id:'poor_quality',label:'⚠️ Poor quality work',type:'negative'},
    {id:'overcharged',label:'💸 Overcharged',type:'negative'},
    {id:'untidy',label:'🧹 Left a mess',type:'negative'},
    {id:'other',label:'✏️ Other',type:'other'}
] as const;

export function distanceMeters(a:Point,b:Point){
    const dLat=(b.lat-a.lat)*Math.PI/180;
    const dLng=(b.lng-a.lng)*Math.PI/180;

    const value=Math.sin(dLat/2)**2+
        Math.cos(a.lat*Math.PI/180)*
        Math.cos(b.lat*Math.PI/180)*
        Math.sin(dLng/2)**2;

    return 2*6371000*Math.asin(
        Math.min(1,Math.sqrt(value))
    );
}
