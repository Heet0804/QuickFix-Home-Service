
export type Campaign={
    id:number;
    title:string;
    description:string|null;
    service:string;
    price:number;
    coin_price:number;
    purchase_method:string;
    number_of_visits:number;
    emergency_included:boolean;
    priority_booking:boolean;
    offer_end_date:string;
    status:string;
};

export type PassRow={
    id:number;
    campaign_id:number;
    status:string;
    purchase_date:string;
    expiry_date:string;
    visits_remaining:number;
    total_visits:number;
    emergency_included:boolean;
    priority_booking:boolean;
};

export type GeoPoint={lat:number;lng:number};

export function campaignPrice(c:Campaign){
    if(c.purchase_method==='coins')return c.coin_price+' 🪙';

    const n=Number(c.price);

    return Number.isFinite(n)
        ?'₹'+(Number.isInteger(n)?n:n.toFixed(2))
        :'—';
}

export function perks(c:Campaign){
    const visits=c.number_of_visits??1;

    const result=[
        visits+' Visit'+(visits===1?'':'s')+
        (c.emergency_included?' (Includes Emergency Bookings)':'')
    ];

    if(c.priority_booking)result.push('Priority Booking');

    return result;
}

export function isLive(c:Campaign,now:number){
    return c.status==='active'&&
        Number.isFinite(Date.parse(c.offer_end_date))&&
        Date.parse(c.offer_end_date)>now;
}

export function countdown(end:string,now:number){
    const raw=Date.parse(end)-now;
    const diff=Number.isFinite(raw)?Math.max(0,raw):0;
    const pad=(n:number)=>String(Math.floor(n)).padStart(2,'0');

    return [
        pad(diff/86400000),
        pad(diff%86400000/3600000),
        pad(diff%3600000/60000),
        pad(diff%60000/1000)
    ];
}

export function activeOffers(
    campaigns:Campaign[],
    passes:PassRow[],
    now:number
){
    const owned=new Set(passes
        .filter(p=>p.status==='active'&&
            Date.parse(p.expiry_date)>now)
        .map(p=>String(p.campaign_id)));

    return campaigns.filter(c=>
        isLive(c,now)&&!owned.has(String(c.id)));
}

export function clock(seconds:number){
    const n=Math.max(0,Math.floor(seconds));
    return String(Math.floor(n/60)).padStart(2,'0')+
        ':'+String(n%60).padStart(2,'0');
}

export function validReward(value:unknown){
    return typeof value==='number'&&
        Number.isInteger(value)&&value>=5&&value<=200;
}

export function meters(a:GeoPoint,b:GeoPoint){
    const r=Math.PI/180;
    const h=Math.sin((b.lat-a.lat)*r/2)**2+
        Math.cos(a.lat*r)*Math.cos(b.lat*r)*
        Math.sin((b.lng-a.lng)*r/2)**2;

    return 12742000*Math.asin(Math.min(1,Math.sqrt(h)));
}

export type SpeedTracker={
    last:GeoPoint|null;
    timestamp:number;
    speed:number|null;
    samples:number;
};

export function newSpeed():SpeedTracker{
    return {last:null,timestamp:0,speed:null,samples:0};
}

export function feedSpeed(
    tracker:SpeedTracker,
    point:GeoPoint,
    timestamp:number
):SpeedTracker{
    if(!Number.isFinite(timestamp))return tracker;

    if(!tracker.last)return {
        ...tracker,last:point,timestamp
    };

    if(timestamp<=tracker.timestamp)return tracker;

    const dt=(timestamp-tracker.timestamp)/1000;

    if(dt>120)return {
        last:point,timestamp,speed:null,samples:0
    };

    if(dt<2)return tracker;

    const d=meters(tracker.last,point);

    if(d/dt>45)return tracker;

    const velocity=d<5?0:d/dt;

    return {
        last:point,
        timestamp,
        speed:tracker.speed===null
            ?velocity
            :.4*velocity+.6*tracker.speed,
        samples:tracker.samples+1
    };
}

export function remainingDistance(
    distance:number|null,
    origin:GeoPoint,
    worker:GeoPoint
){
    return distance===null?null:
        Math.max(0,distance-meters(origin,worker));
}

export function estimateEta(
    distance:number|null,
    tracker:SpeedTracker,
    duration:number|null
){
    if(distance===null||!Number.isFinite(distance)||
        tracker.samples<2||tracker.speed===null||
        tracker.speed<1.5){
        return {seconds:duration,live:false,speed:null};
    }

    return {
        seconds:distance/Math.min(tracker.speed,28),
        live:true,
        speed:tracker.speed
    };
}

export function formatDistance(m:number|null){
    if(m===null||!Number.isFinite(m))return '--';
    return m<1000?Math.round(m)+' m':
        (m/1000).toFixed(1)+' km';
}

export function formatDuration(s:number|null){
    if(s===null||!Number.isFinite(s))return '--';

    const n=Math.round(s/60);

    return n<1?'<1 min':n+' min'+(n===1?'':'s');
}

export function easeMarker(progress:number){
    const t=Math.min(1,Math.max(0,progress));
    return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
}
