
'use client';
import { qfSvgText } from "@/lib/original-svg-icons";


import {useEffect,useRef,useState} from 'react';
import {BreakdownFields,sumParts,type Parts} from './quote-breakdown';
import {getBrowserClient} from '../../lib/supabase';
import {CONSTANTS} from '../../lib/constants';
import {qfVideoProblem} from '../../lib/request-photos';

import {
    emergencyHours,money
} from './dashboard-logic';

import type {
    Booking,Tab,Pricing
} from './dashboard-logic';

import {
    validOTP,validRevision,canReportWorkload,
    canComplete,validGPS,activeGPSStatuses,imageError
} from './dashboard-action-logic';

type Worker={
    id:string;
    skill?:string;
    verification_status?:string;
    banned_until?:string|null;
    emergency_available?:boolean;
    emergency_online?:boolean;
    emergency_revoked?:boolean;
    is_available?:boolean;
};

type Source={
    worker:Worker;
    bookings:Booking[];
    available:Booking[];
    pricing:Pricing|null;
}|null;

type Kind=
    'accept'|'reject'|'cancel'|'arrival'|
    'completion'|'workload'|'withdraw';

type Dialog={
    kind:Kind;
    id:string;
};

function errorText(error:unknown){
    if(error instanceof Error)return error.message;

    if(typeof error==='object'&&error!==null&&
        'message' in error)
        return String(error.message);

    return 'Please try again.';
}

function eligible(w?:Worker){
    return Boolean(
        w&&w.verification_status==='approved'&&
        !(w.banned_until&&Date.parse(w.banned_until)>Date.now())
    );
}

function emergencyEligible(w?:Worker){
    return Boolean(
        eligible(w)&&w?.emergency_available===true&&
        w.emergency_revoked!==true&&
        CONSTANTS.isEmergencyServiceCategory(w.skill)
    );
}

function currentPosition(highAccuracy:boolean,timeout:number){
    return new Promise<GeolocationPosition>((resolve,reject)=>{
        if(!navigator.geolocation){
            reject(Error('Location tracking is unavailable.'));
            return;
        }

        navigator.geolocation.getCurrentPosition(resolve,reject,{
            enableHighAccuracy:highAccuracy,
            maximumAge:0,
            timeout
        });
    });
}

async function freshPosition(){
    try{
        return await currentPosition(true,7000);
    }catch(error){
        if(typeof error==='object'&&error!==null&&
            'code' in error&&error.code===1)
            throw error;

        return currentPosition(false,8000);
    }
}

function checkFix(pos:GeolocationPosition){
    return validGPS(
        pos.coords.latitude,
        pos.coords.longitude,
        pos.timestamp
    );
}

async function compressPhoto(file:File):Promise<File>{
    try{
        const url=URL.createObjectURL(file);

        try{
            const image=new Image();

            await new Promise<void>((resolve,reject)=>{
                image.onload=()=>resolve();
                image.onerror=()=>reject(Error('Image decoding failed'));
                image.src=url;
            });

            let width=image.width;
            let height=image.height;

            const scale=Math.min(
                1,1280/Math.max(width,height)
            );

            width=Math.max(1,Math.round(width*scale));
            height=Math.max(1,Math.round(height*scale));

            const canvas=document.createElement('canvas');

            canvas.width=width;
            canvas.height=height;

            const context=canvas.getContext('2d');

            if(!context)return file;

            context.drawImage(image,0,0,width,height);

            const blob=await new Promise<Blob|null>(resolve=>
                canvas.toBlob(resolve,'image/jpeg',0.75)
            );

            if(!blob||blob.size>=file.size)return file;

            return new File(
                [blob],
                file.name.replace(/\.\w+$/,'.jpg'),
                {type:'image/jpeg'}
            );

        }finally{
            URL.revokeObjectURL(url);
        }

    }catch{
        return file;
    }
}

export function useWorkerActions(
    source:Source,
    now:number,
    refresh:()=>Promise<void>,
    setTab:(tab:Tab)=>void
){
    const [dialog,setDialog]=useState<Dialog|null>(null);
    const [busy,setBusy]=useState(false);
    const [paused,setPaused]=useState(false);
    const [dismissed,setDismissed]=useState<string[]>([]);
    const [contacts,setContacts]=useState<Record<string,string>>({});
    const [toast,setToast]=useState('');
    const [error,setError]=useState('');

    const latest=useRef(source);
    latest.current=source;

    const locked=useRef(false);
    const pausedRef=useRef(false);
    const identity=source?.worker.id||'';

    const toastTimer=useRef<
        ReturnType<typeof setTimeout>|null
    >(null);

    const gpsWarningAt=useRef(0);

    const lastLocationPublish=useRef(0);
    const gpsGeneration=useRef(0);

    function notify(message:string){
        setToast(message);

        if(toastTimer.current!==null)
            clearTimeout(toastTimer.current);

        toastTimer.current=setTimeout(
            ()=>setToast(''),4000
        );
    }

    function warnGPS(message:string){
        if(Date.now()-gpsWarningAt.current<60000)return;
        gpsWarningAt.current=Date.now();
        notify(message);
    }

    useEffect(()=>{
        return ()=>{
            if(toastTimer.current!==null)
                clearTimeout(toastTimer.current);
        };
    },[]);

    async function verifiedClient(workerId:string){
        if(pausedRef.current||
            latest.current?.worker.id!==workerId)
            throw Error('Worker session changed.');

        const sb=getBrowserClient();

        const verified=await sb.auth.getUser();

        if(verified.error||
            verified.data.user?.id!==workerId||
            pausedRef.current||
            latest.current?.worker.id!==workerId){
            throw Error('Worker session changed.');
        }

        return sb;
    }

    async function prepareOnline(workerId:string){
        const pos=await freshPosition();

        if(!checkFix(pos))
            throw Error('Could not obtain a valid current location.');

        const sb=await verifiedClient(workerId);

        if(!checkFix(pos))
            throw Error('Location fix expired. Please retry.');

        const {error}=await sb.rpc(
            'update_worker_location',{
                p_lat:pos.coords.latitude,
                p_lng:pos.coords.longitude
            }
        ).abortSignal(AbortSignal.timeout(10000));

        if(error)throw error;

        lastLocationPublish.current=Date.now();
    }

    async function updateAvailability(
        emergency:boolean,
        online:boolean
    ){
        const w=latest.current?.worker;

        if(!w||!eligible(w))throw Error('Worker is not eligible.');

        if(emergency!==emergencyHours(new Date()))
            throw Error('This toggle is locked during the current shift.');

        if(emergency&&!emergencyEligible(w))
            throw Error('Emergency service eligibility is unavailable.');

        if(online)await prepareOnline(w.id);

        const sb=await verifiedClient(w.id);

        const {data,error}=await sb.rpc(
            'set_worker_availability',{
                p_emergency:emergency,
                p_online:online
            }
        );

        if(error)throw error;
        if(!data?.success)
            throw Error(data?.error||'Availability update failed.');
    }

    async function toggle(emergency:boolean,online:boolean){
        if(locked.current||pausedRef.current)return;

        locked.current=true;
        setBusy(true);

        try{
            await updateAvailability(emergency,online);

            notify(emergency?
                online?'Emergency availability ON':'Emergency availability OFF':
                online?'🟢 You are now Online':'⚪ You are now Offline');

            await refresh();

        }catch(error){
            notify('⚠️ '+errorText(error));

        }finally{
            locked.current=false;
            setBusy(false);
        }
    }

    const worker=source?.worker;

    const emergency=emergencyHours(
        new Date(now||Date.now())
    );

    const available=eligible(worker)&&
        (emergency?
            emergencyEligible(worker)&&worker?.emergency_online===true:
            worker?.is_available===true);

    const activeIds=(source?.bookings??[])
        .filter(b=>activeGPSStatuses.includes(b.status))
        .map(b=>String(b.id))
        .sort()
        .join('|');

    const tracking=Boolean(
        identity&&!paused&&eligible(worker)&&
        (available||activeIds)
    );

    useEffect(()=>{
        if(!tracking||!identity||!navigator.geolocation)return;

        let active=true;
        let inFlight=false;
        let denied=false;
        let lastPublish=0;
        let lastFix:GeolocationPosition|null=null;

        // Active bookings receive more frequent server updates.
        // Idle online workers retain the existing 15-second interval.
        const publishInterval=activeIds?5000:15000;

        let failures=0;
        let nextAttempt=0;

        const generation=++gpsGeneration.current;
        const controller=new AbortController();

        const validSession=()=>active&&
            !pausedRef.current&&
            generation===gpsGeneration.current&&
            latest.current?.worker.id===identity;

        function recordFix(pos:GeolocationPosition){
            if(!validSession()||!checkFix(pos))return false;

            if(lastFix&&pos.timestamp<lastFix.timestamp)return false;

            if(!lastFix||pos.timestamp>lastFix.timestamp){
                lastFix=pos;

                // Local navigation does not wait for Supabase.
                window.dispatchEvent(new CustomEvent('qf:worker-gps',{
                    detail:{
                        workerId:identity,
                        lat:pos.coords.latitude,
                        lng:pos.coords.longitude,
                        timestamp:pos.timestamp,
                        accuracy:pos.coords.accuracy
                    }
                }));
            }

            return true;
        }

        async function publish(pos:GeolocationPosition){
            if(!validSession()||inFlight||!checkFix(pos)||
                Date.now()<nextAttempt)return;

            if(lastPublish&&Date.now()-lastPublish<publishInterval)
                return;

            inFlight=true;

            try{
                const sb=await verifiedClient(identity);

                if(!validSession()||!checkFix(pos))return;

                const signal=AbortSignal.any([
                    controller.signal,
                    AbortSignal.timeout(10000)
                ]);

                if(Date.now()-lastLocationPublish.current>=15000){
                    const {error}=await sb.rpc(
                        'update_worker_location',{
                            p_lat:pos.coords.latitude,
                            p_lng:pos.coords.longitude
                        }
                    ).abortSignal(signal);

                    if(error)throw error;

                    if(!validSession())return;

                    lastLocationPublish.current=Date.now();
                }

                const currentIds=(latest.current?.bookings??[])
                    .filter(b=>activeGPSStatuses.includes(b.status))
                    .map(b=>b.id);

                if(currentIds.length&&
                    validSession()&&checkFix(pos)){
                    const {error}=await sb.from('bookings')
                        .update({
                            worker_live_lat:pos.coords.latitude,
                            worker_live_lng:pos.coords.longitude,
                            worker_last_seen:new Date(pos.timestamp).toISOString()
                        })
                        .in('id',currentIds)
                        .eq('worker_id',identity)
                        .in('status',activeGPSStatuses)
                        .abortSignal(AbortSignal.any([
                            controller.signal,
                            AbortSignal.timeout(10000)
                        ]));

                    if(error)throw error;
                }

                lastPublish=Date.now();

                failures=0;
                nextAttempt=0;

            }catch{
                if(validSession()){
                    failures++;
                    nextAttempt=Date.now()+
                        Math.min(30000,1000*Math.pow(2,failures));

                    warnGPS('⚠️ Location update failed. Retrying automatically.');
                }
            }finally{
                inFlight=false;
            }
        }

        const watch=navigator.geolocation.watchPosition(
            pos=>{
                if(!validSession()||!checkFix(pos))return;

                if(recordFix(pos))void publish(pos);
            },
            error=>{
                if(!validSession())return;

                if(error.code===1){
                    denied=true;
                    warnGPS('⚠️ Allow location access for live tracking.');
                }
            },
            {
                enableHighAccuracy:true,
                maximumAge:0,
                timeout:10000
            }
        );

        let requesting=false;

        async function heartbeat(){
            if(!validSession()||denied||inFlight||requesting||
                Date.now()<nextAttempt)return;

            if(lastPublish&&Date.now()-lastPublish<publishInterval)return;

            if(lastFix&&checkFix(lastFix)&&Date.now()-lastFix.timestamp<=3000){
                await publish(lastFix);
                return;
            }

            requesting=true;

            try{
                const pos=await freshPosition();

                if(recordFix(pos)){
                    await publish(pos);
                }
            }catch{
                if(validSession())
                    warnGPS('⚠️ Could not obtain a fresh GPS location.');
            }finally{
                requesting=false;
            }
        }

        const timer=setInterval(()=>void heartbeat(),2000);

        function recover(){
            if(!document.hidden){
                denied=false;
                void heartbeat();
            }
        }

        window.addEventListener('online',recover);
        window.addEventListener('focus',recover);
        document.addEventListener('visibilitychange',recover);

        void heartbeat();

        return ()=>{
            active=false;
            gpsGeneration.current++;
            controller.abort();

            navigator.geolocation.clearWatch(watch);

            clearInterval(timer);

            window.removeEventListener('online',recover);
            window.removeEventListener('focus',recover);
            document.removeEventListener('visibilitychange',recover);
        };
    },[tracking,identity,activeIds]);

    const contactKey=(source?.bookings??[])
        .filter(b=>b.status==='Accepted'&&b.user_id)
        .map(b=>String(b.user_id))
        .sort()
        .join('|');

    useEffect(()=>{
        let active=true;

        setContacts({});

        if(!identity||!contactKey||paused)return;

        const ids=[...new Set(contactKey.split('|'))];

        async function loadContacts(){
            try{
                const sb=await verifiedClient(identity);

                const {data,error}=await sb.rpc(
                    'get_worker_booking_customer_contacts',{
                        p_customer_ids:ids
                    }
                );

                if(error||!active)return;

                const result:Record<string,string>={};

                for(const row of (
                    (data??[]) as Array<{id:string;phone:string}>
                )){
                    const safe=String(row.phone||'')
                        .replace(/[\s()-]/g,'');

                    if(ids.includes(String(row.id))&&
                        /^\+?\d{7,15}$/.test(safe))
                        result[row.id]=safe;
                }

                setContacts(result);

            }catch{}
        }

        void loadContacts();

        return ()=>{active=false};
    },[identity,contactKey,paused]);

    function findBooking(kind:Kind,id:string){
        const current=latest.current;

        if(!current)return undefined;

        if(kind==='accept'||kind==='reject'){
            return current.available.find(b=>
                String(b.id)===id&&
                !dismissed.includes(id)
            );
        }

        return current.bookings.find(b=>String(b.id)===id);
    }

    function open(kind:Kind,b:Booking){
        if(locked.current||pausedRef.current)return;

        const id=String(b.id);
        const fresh=findBooking(kind,id);

        if(!fresh){
            notify('Booking is no longer available.');
            return;
        }

        if(kind==='workload'&&!canReportWorkload(fresh))return;
        if(kind==='completion'&&!canComplete(fresh))return;

        setError('');
        setDialog({kind,id});
    }

    function close(){
        if(!locked.current){
            setDialog(null);
            setError('');
        }
    }

    async function uploadPhoto(
        workerId:string,
        bookingId:string,
        kind:'arrival'|'completion',
        file:File
    ){
        const invalid=imageError(file);

        if(invalid)throw Error(invalid);

        const image=await compressPhoto(file);

        const ext=image.name.split('.').pop()?.toLowerCase();

        if(!ext||!['jpg','jpeg','png'].includes(ext))
            throw Error('Invalid compressed image extension.');

        if(!/^[A-Za-z0-9-]+$/.test(bookingId))
            throw Error('Invalid booking identifier.');

        const fileName=
            kind+'_'+bookingId+'_'+Date.now()+'.'+ext;

        const sb=await verifiedClient(workerId);

        const {error:uploadError}=await sb.storage
            .from('booking-photos')
            .upload(fileName,image);

        if(uploadError)throw uploadError;

        const verified=await verifiedClient(workerId);

        const {data}=verified.storage
            .from('booking-photos')
            .getPublicUrl(fileName);

        const field=kind==='arrival'?
            'arrival_photo_url':'completion_photo_url';

        const {error:updateError}=await verified.from('bookings')
            .update({[field]:data.publicUrl})
            .eq('id',bookingId)
            .eq('worker_id',workerId);

        if(updateError)throw updateError;
    }

    async function uploadVideo(
        workerId:string,
        bookingId:string,
        kind:'arrival'|'completion',
        file:File
    ){
        const invalid=await qfVideoProblem(file);

        if(invalid)throw Error(invalid);

        const ext=({
            'video/mp4':'mp4',
            'video/webm':'webm',
            'video/quicktime':'mov'
        } as Record<string,string>)[file.type];

        const sb=await verifiedClient(workerId);

        const {error}=await sb.storage
            .from('booking-videos')
            .upload(bookingId+'/'+kind+'.'+ext,file,{contentType:file.type});

        if(error)throw error;
    }

    async function execute(input:{
        video?:File|null;
        otp?:string;
        photo?:File|null;
        extra?:string;
        parts?:Parts;
        reason?:string;
    }={}){
        if(!dialog||locked.current||pausedRef.current)return;

        const w=latest.current?.worker;

        if(!w)return;

        const {kind,id}=dialog;
        const b=findBooking(kind,id);

        if(!b){
            setError('Booking is no longer available.');
            return;
        }

        if(kind==='accept'&&!eligible(w)){
            setError('Worker is not eligible to accept this booking.');
            return;
        }

        if(kind==='arrival'&&b.status!=='Accepted'){
            setError('Arrival verification is not available.');
            return;
        }

        if(kind==='completion'&&!canComplete(b)){
            setError('Complete or withdraw the pending revision first.');
            return;
        }

        if((kind==='arrival'||kind==='completion')&&
            !validOTP(input.otp||'')){
            setError('Enter the valid 6-digit OTP.');
            return;
        }

        if(input.photo){
            const invalid=imageError(input.photo);

            if(invalid){
                setError(invalid);
                return;
            }
        }

        if(kind==='workload'&&(
            !canReportWorkload(b)||
            !validRevision(input.extra,input.reason||'')
        )){
            setError('Enter a valid price and at least 10 characters of details.');
            return;
        }

        if(kind==='withdraw'&&(
            b.status!=='Arrived'||
            b.workload_revision?.state!=='pending'||
            !b.workload_revision.id
        )){
            setError('This revision cannot be withdrawn.');
            return;
        }

        if(kind==='cancel'&&(!['Accepted','Worker on Way','Arrived'].includes(b.status)||!!b.qf_paid_at)){
            setError('Booking cannot be cancelled.');
            return;
        }

        locked.current=true;
        setBusy(true);
        setError('');

        let committed=false;

        try{
            if(kind==='arrival'||kind==='completion')qfTick('wait');
            const sb=kind==='completion'?getBrowserClient():await verifiedClient(w.id);

            if(kind==='reject'){
                setDismissed(old=>[...new Set([...old,id])]);
                notify('Job hidden from your list.');
                setDialog(null);
                return;
            }

            if(kind==='workload'||kind==='withdraw'){
                let evidencePath:string|null=null;

                if(kind==='workload'&&input.photo){
                    const file=input.photo;
                    const invalid=imageError(file);
                    if(invalid)throw Error(invalid);

                    if(!['image/jpeg','image/png'].includes(file.type)||file.size>5242880)
                        throw Error('Select a JPG or PNG photo of maximum 5 MB.');

                    const ext=file.type==='image/png'?'png':'jpg';
                    evidencePath=w.id+'/'+id+'/'+crypto.randomUUID()+'.'+ext;

                    const uploaded=await sb.storage
                        .from('qf-price-evidence')
                        .upload(evidencePath,file,{
                            contentType:file.type,
                            upsert:false
                        });

                    if(uploaded.error)throw uploaded.error;
                }

                const args=kind==='workload'?
                    {
                        p_booking_id:id,
                        p_breakdown:input.parts,
                        p_reason:String(input.reason||'').trim(),
                        p_evidence_path:evidencePath
                    }:{
                        p_booking_id:id,
                        p_action:'withdraw',
                        p_revision_id:b.workload_revision?.id
                    };

                const {data:revision,error}=await sb.rpc(
                    kind==='workload'?'qf_propose_price_adjustment':'qf_workload_revision',args
                );

                if(error)throw error;

                committed=true;

                notify(kind==='workload'?
                    (revision?.state==='approved'
                        ?'Price updated successfully. No customer approval required.'
                        :'Price increase sent for customer approval.'):
                    'Price adjustment withdrawn.');

            }else{
                const rpc={
                    accept:'accept_booking',
                    cancel:'cancel_accepted_booking',
                    arrival:'verify_arrival_otp',
                    completion:'verify_completion_otp'
                }[kind];

                const args=kind==='arrival'||kind==='completion'?
                    {
                        p_booking_id:id,
                        p_entered_otp:String(input.otp||'').trim()
                    }:{
                        p_booking_id:id
                    };

                const {data,error}=await sb.rpc(rpc,args);

                if(error)throw error;
                if(!data?.success)
                    throw Error(data?.error||'Booking update failed.');

                committed=true;

                if(kind==='completion'){setDialog(null);qfTick();}
                if(kind==='arrival'){setDialog(null);qfTick('','Arrival confirmed');}

                if(kind==='accept'){
                    let availabilityWarning='';

                    if(!emergencyHours(new Date())){
                        try{
                            await updateAvailability(false,false);
                        }catch{
                            availabilityWarning=' Check availability status.';
                        }
                    }

                    setTab('accepted');
                    notify('✅ Job accepted successfully!'+availabilityWarning);

                }else if(kind==='cancel'){
                    notify('Booking cancelled.');

                }else if(kind==='arrival'||kind==='completion'){
                    let warning='';

                    if(input.photo){
                        try{
                            await uploadPhoto(
                                w.id,id,kind,input.photo
                            );
                        }catch{
                            warning=' Photo upload failed.';
                        }
                    }

                    if(input.video){
                        try{
                            notify('Uploading video, please wait...');
                            await uploadVideo(
                                w.id,id,kind,input.video
                            );
                        }catch{
                            warning+=' Video upload failed.';
                        }
                    }

                    if(kind==='completion'){
                        if(!emergencyHours(new Date())){
                            try{
                                await updateAvailability(false,true);
                            }catch{
                                warning+=' Could not restore Online status.';
                            }
                        }

                        setTab('completed');
                        notify('🏁 Job completed successfully!'+warning);

                    }else{
                        setTab('arrived');
                        notify('✅ Arrival confirmed!'+warning);
                    }
                }
            }

            setDialog(null);
            await refresh();

        }catch(err){
            if((kind==='arrival'||kind==='completion')&&!committed)qfTick('fail');
            const message=errorText(err);

            if(committed){
                setDialog(null);

                notify('Update completed. Refresh the dashboard.');

                await refresh();
            }else{
                setError(message);
                notify('⚠️ '+message);
            }
        }finally{
            locked.current=false;
            setBusy(false);
        }
    }

    function pause(){
        pausedRef.current=true;
        gpsGeneration.current++;
        setPaused(true);
    }

    function resume(){
        pausedRef.current=false;
        setPaused(false);
    }

    return {
        dialog,busy,contacts,dismissed,toast,error,notify,
        toggle,open,close,execute,pause,resume,
        accountEligible:eligible(worker),
        emergencyEligible:emergencyEligible(worker),
        booking:dialog?findBooking(dialog.kind,dialog.id):undefined,
        pricing:source?.pricing??null
    };
}

export type WorkerActions=ReturnType<typeof useWorkerActions>;

function ActionForm({actions}:{actions:WorkerActions}){
    const [parts,setParts]=useState<Parts>({});
    const [otp,setOTP]=useState('');
    const [photo,setPhoto]=useState<File|null>(null);
    const [preview,setPreview]=useState('');
    const [extra,setExtra]=useState('');
    const [reason,setReason]=useState('');
    const [photoError,setPhotoError]=useState('');
    const [video,setVideo]=useState<File|null>(null);
    const [videoNote,setVideoNote]=useState('');

    const dialog=actions.dialog;
    const booking=actions.booking;

    useEffect(()=>{
        if(!photo){
            setPreview('');
            return;
        }

        const url=URL.createObjectURL(photo);
        setPreview(url);

        return ()=>URL.revokeObjectURL(url);
    },[photo]);

    if(!dialog||!booking)return null;

    const kind=dialog.kind;

    const titles:Record<Kind,string>={
        accept:'Accept this job?',
        reject:'Reject this job?',
        cancel:'Cancel this booking?',
        arrival:'Verify Arrival OTP',
        completion:'Verify Completion OTP',
        workload:'Adjust Price',
        withdraw:'Withdraw Price Adjustment'
    };

    const messages:Record<Kind,string>={
        accept:(booking.service||'Service')+
            (booking.address?' | '+booking.address:''),

        reject:'This job will be hidden from your list.',
        cancel:'Frequent cancellations reduce your reliability score.',

        arrival:'Ask the customer for the 6-digit Arrival OTP and enter it below.',
        completion:'Ask the customer for the 6-digit Completion OTP and enter it below.',

        workload:'Enter the new total service price. Reductions apply automatically. Increases require customer approval.',
        withdraw:'Withdraw this final price? You can post a new one.'
    };

    const buttons:Record<Kind,string>={
        accept:'Accept Job',
        reject:'Reject Job',
        cancel:'Cancel Booking',
        arrival:'Verify',
        completion:'Verify',
        workload:'Submit Adjustment',
        withdraw:'Withdraw'
    };

    const isOtp=kind==='arrival'||kind==='completion';

    const photoId=kind+'PhotoInput';

    return <div className="modal-bg on"
        id={kind+'Modal'}
        onClick={e=>{
            if(e.target===e.currentTarget)actions.close()
        }}>
        <form noValidate className="modal" role="dialog"
            aria-modal="true"
            aria-labelledby="qfWorkerActionTitle"
            onSubmit={e=>{
                e.preventDefault();

                void actions.execute({
                    otp,photo,video,extra,reason,parts
                });
            }}>

            <h3 id="qfWorkerActionTitle">{qfSvgText((titles[kind]))}</h3>
            <p>{qfSvgText((messages[kind]))}</p>

            {qfSvgText((isOtp&&<>
                <input
                    id={kind+'OtpInput'}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={otp}
                    required
                    disabled={actions.busy}
                    placeholder="······"
                    aria-label={kind+' OTP'}
                    className="modal-otp-input"
                    onChange={e=>setOTP(
                        e.currentTarget.value.replace(/\D/g,'').slice(0,6)
                    )}
                />

                <div className="photo-card">
                    <div className="photo-card-hdr">
                        <span className="photo-card-title">
                            <svg className="ic" aria-hidden="true"><use href="#i-camera"/></svg>
                            {kind==='arrival'?'Before video':'After video'}
                        </span>
                        <span className="photo-card-tag">Optional</span>
                    </div>
                    <p className="photo-card-sub">
                        MP4, MOV or WebM. Max 1 minute, 50 MB.
                    </p>
                    <input
                        type="file"
                        id={kind+'VideoInput'}
                        className="photo-input"
                        accept="video/mp4,video/webm,video/quicktime"
                        capture="environment"
                        aria-label={kind==='arrival'?'Before video':'After video'}
                        disabled={actions.busy}
                        onChange={async e=>{
                            const input=e.currentTarget;
                            const file=input.files?.[0]||null;
                            setVideo(null);
                            setVideoNote(file?'Checking video...':'');
                            if(!file)return;
                            const problem=await qfVideoProblem(file);
                            if(input.files?.[0]!==file)return;
                            if(problem)input.value='';
                            else setVideo(file);
                            setVideoNote(problem||'Video selected');
                        }}
                    />
                    <label className="photo-drop" htmlFor={kind+'VideoInput'}>
                        <span className="photo-drop-ico" aria-hidden="true"><svg className="ic" aria-hidden="true"><use href="#i-camera"/></svg></span>
                        <span className="photo-drop-text">
                            <span className="photo-drop-main">{kind==='arrival'?'Tap to add a before video':'Tap to add an after video'}</span>
                            <span className="photo-drop-sub" role="status">{videoNote}</span>
                        </span>
                    </label>
                </div>

                <div className="photo-card" id={kind+'PhotoCard'}>
                    <div className="photo-card-hdr">
                        <span className="photo-card-title">
                            <svg className="ic" aria-hidden="true">
                                <use href="#i-camera"/>
                            </svg>
                            {qfSvgText((kind==='arrival'?
                                'Before photo · site condition on arrival':
                                'After photo · completed work'))}
                        </span>

                        <span className="photo-card-tag">Recommended</span>
                    </div>

                    <p className="photo-card-sub">
                        Optional, but customers see this photo on their booking.
                        JPG, JPEG or PNG · Max 5MB.
                    </p>

                    <input
                        type="file"
                        id={photoId}
                        className="photo-input"
                        accept="image/jpeg,image/png"
                        capture="environment"
                        disabled={actions.busy}
                        onChange={e=>{
                            const file=e.currentTarget.files?.[0]||null;

                            const invalid=file?imageError(file):null;

                            if(invalid){
                                e.currentTarget.value='';
                                setPhoto(null);
                                setPhotoError(invalid);
                            }else{
                                setPhoto(file);
                                setPhotoError('');
                            }
                        }}
                    />

                    <label htmlFor={photoId}
                        className={'photo-drop'+(photo?' has-file':'')}>

                        <span className="photo-drop-ico" aria-hidden="true">
                            <svg className="ic"><use href="#i-camera"/></svg>
                        </span>

                        <span className="photo-drop-text">
                            <span className="photo-drop-main">
                                {qfSvgText((photo?'✓ Photo added':
                                    kind==='arrival'?
                                    'Tap to add a before photo':
                                    'Tap to add an after photo'))}
                            </span>

                            <span className="photo-drop-sub">
                                {qfSvgText((photo?'Tap to change':
                                    'Opens your camera · JPG or PNG'))}
                            </span>
                        </span>

                        {qfSvgText((preview&&
                            <img className="photo-drop-thumb"
                                src={preview}
                                alt="Selected photo preview"/>))}
                    </label>

                    {qfSvgText((photoError&&<p role="alert">{qfSvgText((photoError))}</p>))}
                </div>
            </>))}

            {qfSvgText((kind==='workload'&&<>
                <BreakdownFields id="fp" parts={parts} disabled={actions.busy}
                    onChange={p=>{setParts(p);setExtra(String(sumParts(p)||''));}}/>

                <label htmlFor="qfWorkloadExtra">
                    Final service price (Rs.), without visiting fee
                </label>

                <input id="qfWorkloadExtra"
                    type="number"
                    min="1"
                    max="100000"
                    step="1"
                    required
                    className="negotiation-input"
                    readOnly
                    disabled={actions.busy}
                    value={extra}
                />

                <label htmlFor="qfWorkloadReason">
                    What did you find?
                </label>

                <textarea id="qfWorkloadReason"
                    className="negotiation-input"
                    rows={3}
                    minLength={10}
                    maxLength={500}
                    required
                    disabled={actions.busy}
                    value={reason}
                    onChange={e=>setReason(e.currentTarget.value)}
                />

                <div className="photo-card qf-evidence"><div className="photo-card-hdr"><span className="photo-card-title"><svg className="ic" aria-hidden="true"><use href="#i-camera"/></svg> Supporting photo</span>
                    </div>
                    <p className="photo-card-sub">
                        Required for unusual price increases. JPG or PNG, maximum 5 MB.
                    </p>
                    {['qfPriceEvidence','qfPriceCamera'].map(id=><input key={id} type="file" id={id}
                        className="photo-input" accept="image/jpeg,image/png" capture={id==='qfPriceCamera'?'environment':undefined}
                        disabled={actions.busy} onChange={e=>{
                            const file=e.currentTarget.files?.[0];if(!file)return;
                            const invalid=imageError(file);
                            setPhotoError(invalid||'');setPhoto(invalid?null:file);
                            e.currentTarget.value='';
                        }}/>)}
                    <div className="qf-evidence-actions">
                        <button type="button" disabled={actions.busy} onClick={()=>document.getElementById('qfPriceEvidence')?.click()}>Choose photo</button>
                        <button type="button" disabled={actions.busy} onClick={()=>document.getElementById('qfPriceCamera')?.click()}>Take photo</button>
                        {photo&&<button type="button" disabled={actions.busy} onClick={()=>{setPhoto(null);setPhotoError('');}}>Remove</button>}
                    </div>
                    {preview&&<img className="qf-evidence-preview" src={preview} alt="Supporting photo preview"/>}
                    <p className="qf-evidence-status" role="status">{photo?.name||'No photo selected'}</p>
                    {photoError&&<p role="alert">{photoError}</p>}
                </div>
            </>))}

            {qfSvgText((actions.error&&
                <p role="alert">{qfSvgText((actions.error))}</p>))}

            <div className="modal-acts">
                <button type="button"
                    className="mbtn-secondary"
                    disabled={actions.busy}
                    onClick={actions.close}>
                    {qfSvgText((kind==='cancel'?'Keep Booking':'Cancel'))}
                </button>

                <button type="submit"
                    disabled={actions.busy}
                    className={
                        'mbtn-primary'+
                        (kind==='cancel'||kind==='reject'?' mbtn-danger':'')
                    }>
                    {qfSvgText((actions.busy?'Please wait…':buttons[kind]))}
                </button>
            </div>
        </form>
    </div>;
}

export function WorkerActionDialogs({
    actions
}:{actions:WorkerActions}){
    useEffect(()=>{
        function escape(event:KeyboardEvent){
            if(event.key==='Escape')actions.close();
        }

        window.addEventListener('keydown',escape);

        return ()=>window.removeEventListener('keydown',escape);
    },[actions]);

    return <>
        {qfSvgText((actions.dialog&&
            <ActionForm
                key={actions.dialog.kind+'-'+actions.dialog.id}
                actions={actions}
            />))}

        <div className={'toast'+(actions.toast?' on':'')}
            id="toast" aria-hidden="true">
            {qfSvgText((actions.toast))}
        </div>

        <div className="qf-sr-only"
            role="status"
            aria-atomic="true">
            {actions.toast}
        </div>
    </>;
}

function qfTick(state?:string,note?:string){
    document.querySelector('.qf-tick-bg')?.remove();
    if(state==='off')return;
    const wait=state==='wait',fail=state==='fail';
    const d=document.createElement('div');
    d.className='qf-tick-bg'+(wait?' wait':fail?' fail':'');
    d.setAttribute('role','status');
    d.innerHTML='<div class="qf-tick-card"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" transform="rotate(-90 50 50)"/><path d="'+(fail?'M36 36L64 64M64 36L36 64':'M30 50L44 64L72 36')+'" pathLength="1"/></svg><strong>'+(wait?'Verifying OTP':fail?'Not verified':'OTP verified')+'</strong><span>'+(wait?'Please wait':fail?'Check the OTP and try again':note||'Job completed')+'</span></div>';
    document.body.appendChild(d);
    if(!wait)setTimeout(()=>d.remove(),2000);
}