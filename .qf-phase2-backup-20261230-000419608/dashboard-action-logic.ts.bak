
import type {Booking} from './dashboard-logic';

export function validOTP(value:string){
    return /^\d{6}$/.test(value.trim());
}

export function validRevision(amount:unknown,reason:string){
    const n=Number(amount);

    return Number.isSafeInteger(n)&&
        n>=1&&n<=100000&&
        reason.trim().length>=10&&
        reason.trim().length<=500;
}

export function canReportWorkload(b:Booking){
    return b.status==='Arrived'&&

        !b.pass_used&&
        b.pass_id==null&&
        ['cash','gpay'].includes(b.payment_method||'')&&
        b.worker_share_snapshot!=null&&
        b.workload_multiplier_snapshot!=null&&
        !['pending','approved'].includes(b.workload_revision?.state||'');
}

export function canComplete(b:Booking){
    const exempt=!!b.pass_used||b.pass_id!=null||
        !['cash','gpay'].includes(b.payment_method||'')||
        b.worker_share_snapshot==null||
        b.workload_multiplier_snapshot==null;
    return b.status==='Arrived'&&
        b.workload_revision?.state!=='pending'&&
        (exempt||(b.workload_revision?.state==='approved'&&(b.payment_method!=='gpay'||!!b.qf_paid_at)));
}

export function validGPS(
    latitude:number,
    longitude:number,
    timestamp:number,
    now=Date.now()
){
    const age=now-timestamp;

    return Number.isFinite(latitude)&&
        Number.isFinite(longitude)&&
        Number.isFinite(timestamp)&&
        latitude>=-90&&latitude<=90&&
        longitude>=-180&&longitude<=180&&
        age>=-5000&&age<=30000;
}

export const activeGPSStatuses=[
    'Accepted',
    'Worker on Way',
    'Arrived'
];

export function imageError(file:File){
    const ext=file.name.split('.').pop()?.toLowerCase()||'';

    if(!['image/jpeg','image/png'].includes(file.type)||
        !['jpg','jpeg','png'].includes(ext))
        return 'Invalid file format. Only JPG, JPEG and PNG images are allowed.';

    if(!file.size)return 'The selected image is empty.';

    if(file.size>5242880)
        return 'Image too large. Maximum allowed size is 5MB.';

    return null;
}
