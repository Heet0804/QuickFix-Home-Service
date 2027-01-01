
'use client';
import {FinalRows} from '../worker/quote-breakdown';
import {quotePricingV2,signedMoney,quotationItemRows} from './quotation-logic';
import JobWatchFollowup from '../job-watch-followup';
import { qfSvgText } from "@/lib/original-svg-icons";


import {
    useEffect,
    useRef,
    useState,
    type ReactNode
} from 'react';
import {createPortal} from 'react-dom';

import {getBrowserClient} from '../../lib/supabase';
import QfWarrantyPanel from '../qf-warranty';
import config from '../../lib/supabase-public.json';

import {formatTime,type Preference} from './booking-logic';
import {money} from './quotation-logic';

import BookingTracking from './booking-tracking';
import {DemoQR} from './quotation-flow';

import {
    canCancel,
    revealBooking,
    showProfessional,
    matchesTab,
    otpFor,
    photoPath,
    reviewTags,
    type Booking,
    type BookingTab,
    type WorkerProfile,
    type BookingOtp
} from './booking-lifecycle-logic';

type Props={
    favouritesOnly?:boolean;
    userId:string;
    notify:(message:string)=>void;
    onHome:()=>void;
    onRebook:(category:string,preference?:Preference|null)=>void;
};

type Snapshot={
    rows:Booking[];
    profiles:Record<string,WorkerProfile>;
    otps:Record<string,BookingOtp>;
};

type Action=
    'cancel'|'clear'|'approve'|'decline'|
    'review'|'dispute'|'rebook-fallback';

type Pending={
    action:Action;
    booking?:Booking;
    category?:string;
};

const arrivalSeen=new Map<string,string>();

function qfOtpTick(){
  if(document.hidden){document.addEventListener('visibilitychange',qfOtpTick,{once:true});return;}
  document.querySelector('.qf-tick-bg')?.remove();
  const d=document.createElement('div');
  d.className='qf-tick-bg';
  d.setAttribute('role','status');
  d.innerHTML='<div class="qf-tick-card"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" transform="rotate(-90 50 50)"/><path d="M30 50L44 64L72 36" pathLength="1"/></svg><strong>OTP verified</strong></div>';
  document.body.appendChild(d);
  setTimeout(()=>d.remove(),2000);
}

const bookingColumns=[
    'id','user_id','worker_id','worker_role','worker_emoji',
    'service','date','time','address','notes','price',
    'payment_method','coins_redeemed','milestone_discount','status','w_status','is_emergency',
    'is_advance','rated','created_at','accepted_at',
    'on_way_at','arrived_at','started_at','completed_at',
    'reviewed_at','worker_live_lat','worker_live_lng',
    'worker_last_seen','customer_lat','customer_lng',
    'area_id','arrival_photo_url','completion_photo_url',
    'preference_fee','pass_used','pass_id','workload_revision','qf_paid_at'
,
    'qf_pricing_version','worker_earning','base_price','discount_amount'
].join(',');

function PriceEvidence({path}:{path:string}){
    const [url,setUrl]=useState('');
    const [error,setError]=useState('');
    const [busy,setBusy]=useState(false);

    async function load(){
        setBusy(true);
        setError('');
        try{
            const result=await getBrowserClient().storage
                .from('qf-price-evidence')
                .createSignedUrl(path,300);
            if(result.error||!result.data?.signedUrl)
                throw Error(result.error?.message||'Photo unavailable.');
            setUrl(result.data.signedUrl);
        }catch(e){
            setError(e instanceof Error?e.message:'Unable to open photo.');
        }finally{setBusy(false);}
    }

    return <div className="bkacts">
        <button type="button" className="btn bo" disabled={busy}
            onClick={()=>void load()}>
            {busy?'Loading...':'View supporting photo'}
        </button>
        {url&&<a className="btn bo" href={url} target="_blank" rel="noopener noreferrer">Open photo</a>}
        {error&&<p role="alert">{error}</p>}
    </div>;
}

function PayNow({booking,visit=false}:{booking:Booking;visit?:boolean}){
    const [left,setLeft]=useState(0);
    const [busy,setBusy]=useState(false);
    const [paid,setPaid]=useState(false);
    const [error,setError]=useState('');
    const amount=visit?50:Number(booking.price);

    useEffect(()=>{
        if(!left)return;
        const timer=setTimeout(()=>{
            if(left===1)void pay();
            setLeft(left-1);
        },1000);
        return ()=>clearTimeout(timer);
    },[left]);

    async function pay(){
        setBusy(true);
        setError('');
        try{
            const result=await getBrowserClient().rpc(
                visit?'qf_confirm_visit_charge':'qf_pay_booking',
                {p_booking_id:booking.id}
            );
            if(result.error)throw result.error;
            setPaid(true);
        }catch(e){
            setError(e instanceof Error?e.message:'Payment could not be confirmed.');
        }finally{setBusy(false);}
    }

    return <div className="cbox">
        {visit?'Visit compensation due.':'Work done? Pay to see your completion OTP.'}
        <div className="bkacts">
            <button type="button" className="btn bp"
                disabled={busy||paid||left>0}
                onClick={()=>{setError('');setLeft(10);}}>
                {paid?'Simulated payment confirmed':busy?'Confirming...':'Pay '+money(amount)}
            </button>
        </div>
        {error&&<p>{error}</p>}
        {left>0&&createPortal(<div className="overlay on">
            <div className="modal qffp-body" style={{maxWidth:420}}>
                <h2>Simulated Google Pay</h2>
                <div className="qrwrap qf-pay-qr"><DemoQR amount={amount}/></div>
                <p className="qffp-note">Confirming payment in {left}s. No real money is transferred.</p>
                <button type="button" className="btn bo" onClick={()=>setLeft(0)}>Cancel payment</button>
            </div>
        </div>,document.body)}
    </div>;
}
async function verifyUser(userId:string){
    const response=await getBrowserClient().auth.getUser();

    if(response.error||response.data.user?.id!==userId){
        throw new Error('Please sign in again.');
    }
}

function message(error:unknown){
    return error instanceof Error
        ?error.message
        :error&&typeof error==='object'&&'message'in error
            ?String(error.message)
            :'Please try again.';
}

function formatDate(date:string){
    const value=new Date(date);

    return Number.isNaN(value.getTime())
        ?'—'
        :value.toLocaleDateString('en-IN',{
            day:'2-digit',month:'short',year:'numeric',
            timeZone:'UTC'
        });
}

function safePhoto(value:string|null|undefined){
    if(!value)return '';

    try{
        const url=new URL(value);

        return url.origin===new URL(config.url).origin&&
            url.pathname.startsWith('/storage/v1/object/public/worker-photos/')
            ?url.href:'';
    }catch{
        return '';
    }
}

function safePhone(value:string|null|undefined){
    const cleaned=String(value||'').replace(/[\s()-]/g,'');

    return /^\+?[0-9]{7,15}$/.test(cleaned)?cleaned:'';
}

function Timeline({booking}:{booking:Booking}){
    const indexes:Record<string,number>={
        Pending:0,Scheduled:1,Confirmed:1,
        Accepted:2,'Worker on Way':3,
        Arrived:4,Completed:6
    };

    const cancelled=booking.status==='Cancelled';

    const index=booking.rated?7:
        indexes[cancelled?booking.w_status||'Pending':booking.status]??0;

    const steps:Array<[string,string,string|null]>=[
        ['🟢','Booking Created',booking.created_at],
        ['👷','Professional Assigned',booking.created_at],
        ['👍','Professional Accepted',booking.accepted_at],
        ['🚗','Professional On The Way',booking.on_way_at],
        ['📍','Professional Arrived',booking.arrived_at],
        ['🛠','Service Started',booking.started_at],
        ['✅','Service Completed',booking.completed_at],
        ['⭐','Review Submitted',booking.reviewed_at??booking.completed_at]
    ];

    const time=(value:string|null)=>{
        if(!value)return '';

        return new Date(value).toLocaleTimeString('en-IN',{
            hour:'numeric',minute:'2-digit',hour12:true,
            timeZone:'Asia/Kolkata'
        });
    };

    return <div className="tl-body">
        {qfSvgText((steps.map(([icon,label,timestamp],i)=>{
            if(cancelled&&i>index)return null;

            const stopped=cancelled&&i===index;
            const done=!cancelled&&i<index;
            const active=!cancelled&&i===index;

            return <div className="tl-step" key={label}>
                <div className={'tl-dot'+(
                    stopped?' cancelled':done?' done':active?' active':''
                )}>
                    {qfSvgText(((stopped||done||active)&&
                        <span className="tl-ico">
                            {qfSvgText((stopped?'❌':done?'✓':icon))}
                        </span>))
                    }
                </div>

                <div className="tl-right">
                    <div className={'tl-label'+(
                        stopped?' cancelled':!done&&!active?' pending':''
                    )}>
                        {qfSvgText((stopped?'Cancelled':label))}
                    </div>

                    <div className="tl-ts">
                        {qfSvgText((time(timestamp)||'—'))}
                    </div>
                </div>
            </div>;
        })))}
    </div>;
}

function Modal({
    id,children,busy,close
}:{
    id:string;
    children:ReactNode;
    busy:boolean;
    close:()=>void;
}){
    const ref=useRef<HTMLDivElement>(null);

    useEffect(()=>{
        const before=document.activeElement;

        ref.current?.querySelector<HTMLElement>(
            'button:not(:disabled),input,select,textarea'
        )?.focus();

        return ()=>{
            if(before instanceof HTMLElement&&before.isConnected){
                before.focus();
            }
        };
    },[]);

    return <div
        id={id}
        ref={ref}
        className="overlay on"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bookingActionTitle"
        onKeyDown={event=>{
            if(event.key==='Escape'&&!busy){
                event.preventDefault();
                close();
            }

            if(event.key==='Tab'){
                const controls=Array.from(
                    event.currentTarget.querySelectorAll<HTMLElement>(
                        'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)'
                    )
                ).filter(item=>item.getClientRects().length>0);

                if(!controls.length)return;

                const i=controls.findIndex(
                    item=>item===document.activeElement
                );

                if(
                    i===-1||
                    (!event.shiftKey&&i===controls.length-1)||
                    (event.shiftKey&&i===0)
                ){
                    event.preventDefault();
                    controls[event.shiftKey?controls.length-1:0]?.focus();
                }
            }
        }}
    >
        <div className="modal">{qfSvgText((children))}</div>
    </div>;
}

function BookingPhotos({
    booking,userId
}:{
    booking:Booking;
    userId:string;
}){
    const [photos,setPhotos]=useState<{
        arrival:string;
        completion:string;
    }>({arrival:'',completion:''});

    const [mediaOpen,setMediaOpen]=useState(false);
    const [videos,setVideos]=useState<Record<string,string>>({});

    useEffect(()=>{
        let active=true;

        const sb=getBrowserClient();

        async function sign(
            raw:string|null,
            kind:'arrival'|'completion'
        ){
            const objectPath=photoPath(
                raw,booking.id,kind,config.url
            );

            if(!objectPath)return '';

            const result=await sb.storage
                .from('booking-photos')
                .createSignedUrl(objectPath,300);

            return result.error?'':result.data?.signedUrl||'';
        }

        async function load(){
            try{
                await verifyUser(userId);

                async function loadVideos(){
                    try{
                        const bucket=sb.storage.from('booking-videos');
                        const {data,error}=await bucket.list(String(booking.id));
                        if(error||!data)return {};
                        const result:Record<string,string>={};
                        await Promise.all(['arrival','completion'].map(async kind=>{
                            const item=data.find(f=>new RegExp('^'+kind+'[.](mp4|webm|mov)$').test(f.name));
                            if(!item)return;
                            const signed=await bucket.createSignedUrl(String(booking.id)+'/'+item.name,300);
                            if(!signed.error&&signed.data?.signedUrl)result[kind]=signed.data.signedUrl;
                        }));
                        return result;
                    }catch{return {};}
                }

                const [arrival,completion,bookingVideos]=await Promise.all([
                    sign(booking.arrival_photo_url,'arrival'),
                    sign(booking.completion_photo_url,'completion'),
                    loadVideos()
                ]);

                await verifyUser(userId);

                if(active){setPhotos({arrival,completion});setVideos(bookingVideos);}
            }catch{
                if(active){setPhotos({arrival:'',completion:''});setVideos({});}
            }
        }

        void load();

        const timer=setInterval(()=>void load(),240000);

        return ()=>{
            active=false;
            clearInterval(timer);
        };
    },[
        userId,booking.id,
        booking.arrival_photo_url,
        booking.completion_photo_url
    ]);

    const media=[
        {label:'Before',photo:photos.arrival,video:videos.arrival},
        {label:'After',photo:photos.completion,video:videos.completion}
    ].filter(item=>item.photo||item.video);

    const photoCount=media.filter(item=>item.photo).length;
    const videoCount=media.filter(item=>item.video).length;

    return <>
        {!!media.length&&
            <button type="button" className="btn bo"
                style={{width:'100%',margin:'.6rem 0',display:'flex',alignItems:'center',justifyContent:'space-between'}}
                onClick={()=>setMediaOpen(true)}>
                <span style={{textAlign:'left'}}>
                    View Service Media
                    <small style={{display:'block',fontWeight:400,opacity:.75}}>
                        {photoCount} {photoCount===1?'photo':'photos'} &middot; {videoCount} {videoCount===1?'video':'videos'}
                    </small>
                </span>
                <span aria-hidden="true">&#8250;</span>
            </button>
        }

        {mediaOpen&&
    <Modal id="photoLightbox" busy={false}
        close={()=>setMediaOpen(false)}>

        <div style={{paddingBottom:12,marginBottom:16,borderBottom:'1px solid var(--border)'}}>
            <h2 id="bookingActionTitle" style={{margin:'0 0 5px',fontSize:'1.15rem'}}>
                Service Media
            </h2>
            <div style={{fontSize:'.8rem',color:'var(--text2)'}}>
                Photos and videos of your service
            </div>
        </div>

        <div style={{
            display:'grid',
            gridTemplateColumns:'repeat(2,minmax(0,1fr))',
            gap:12,
            alignItems:'start'
        }}>
            {[
                {label:'Before',photo:photos.arrival,video:videos.arrival},
                {label:'After',photo:photos.completion,video:videos.completion}
            ].map(item=>
                <section key={item.label} style={{
                    minWidth:0,
                    display:'flex',
                    flexDirection:'column',
                    gap:8
                }}>
                    <strong style={{
                        display:'block',
                        textAlign:'center',
                        background:'var(--surface2)',
                        color:'var(--brand)',
                        padding:'10px 4px',
                        borderRadius:9,
                        fontSize:'.85rem'
                    }}>
                        {item.label} Service
                    </strong>

                    {item.photo?
                        <img
                            src={item.photo}
                            alt={item.label+' service photo'}
                            style={{
                                display:'block',
                                width:'100%',
                                aspectRatio:'4/3',
                                objectFit:'contain',
                                background:'var(--surface2)',
                                borderRadius:10
                            }}
                        />:
                        <div style={{
                            aspectRatio:'4/3',
                            background:'var(--surface2)',
                            borderRadius:10,
                            display:'grid',
                            placeItems:'center',
                            color:'var(--text2)',
                            fontSize:'.75rem'
                        }}>No photo</div>
                    }

                    <div style={{
                        textAlign:'center',
                        fontSize:'.75rem',
                        color:'var(--text2)'
                    }}>Photo</div>

                    {item.video?
                        <video
                            src={item.video}
                            controls
                            playsInline
                            preload="metadata"
                            style={{
                                display:'block',
                                width:'100%',
                                aspectRatio:'4/3',
                                objectFit:'contain',
                                borderRadius:10,
                                background:'#111'
                            }}
                        />:
                        <div style={{
                            aspectRatio:'4/3',
                            background:'var(--surface2)',
                            borderRadius:10,
                            display:'grid',
                            placeItems:'center',
                            color:'var(--text2)',
                            fontSize:'.75rem'
                        }}>No video</div>
                    }

                    <div style={{
                        textAlign:'center',
                        fontSize:'.75rem',
                        color:'var(--text2)'
                    }}>Video</div>
                </section>
            )}
        </div>

        <button type="button" className="btn bo bfull"
            style={{
                width:'100%',
                minHeight:42,
                marginTop:16,
                display:'flex',
                alignItems:'center',
                justifyContent:'center'
            }}
            onClick={()=>setMediaOpen(false)}>
            Close
        </button>
    </Modal>
        }
    </>;
}

function BookingDetail({
    booking,profile,otp,userId,onAction,onHome,favourite,saving,onFavourite,pulse
}:{
    booking:Booking;
    profile:WorkerProfile|undefined;
    otp:BookingOtp|undefined;
    userId:string;
    onAction:(action:Action,booking:Booking)=>void;
    onHome:()=>void;
    favourite:boolean|null; saving:boolean; onFavourite:()=>void; pulse:boolean;
}){
    const [timeline,setTimeline]=useState(false);
    const [tracking,setTracking]=useState(false);
    const [viewPhoto,setViewPhoto]=useState(false);

    const show=showProfessional(booking);
    const reveal=revealBooking(booking);

    const code=otpFor(booking,otp);
    const revision=booking.workload_revision;
    const finalOnly=revision?.state==='approved'&&booking.status!=='Cancelled';
    const [displayQuote,setDisplayQuote]=useState<{id:string;amount:unknown;breakdown?:Record<string,unknown>|null}|null>(null);
    useEffect(()=>{
        let active=true;
        if(booking.qf_pricing_version===2&&!finalOnly){
            const sb=getBrowserClient();
            void (async()=>{
                try{
                    const {data:request,error}=await sb.from('service_requests')
                        .select('accepted_quote_id').eq('user_id',userId).eq('booking_id',String(booking.id)).maybeSingle();
                    if(error||!request?.accepted_quote_id)return;
                    const {data:quote,error:quoteError}=await sb.from('quotes')
                        .select('amount,breakdown').eq('id',request.accepted_quote_id).maybeSingle();
                    if(active&&!quoteError&&quote)setDisplayQuote({id:String(booking.id),amount:quote.amount,breakdown:quote.breakdown});
                }catch(e){console.warn('Quotation details unavailable',e);}
            })();
        }
        return ()=>{active=false};
    },[booking.id,booking.qf_pricing_version,userId,finalOnly]);

    const phone=show?safePhone(profile?.phone):'';
    const photo=show?safePhoto(profile?.profile_photo_url):'';

    const canCall=phone&&
        !['Arrived','Completed'].includes(booking.status);

    const canTrack=['Accepted','Worker on Way']
        .includes(booking.status);

    const states:Record<string,string>={
        Scheduled:'bgb',Confirmed:'bgbr',
        'Worker on Way':'bga',Arrived:'bgt',
        Completed:'bgn',Cancelled:'bgr',Pending:'bgg'
    };

    return <div className="bklist">
        <div className={'bkitem'+(
            booking.status==='Completed'?' bkitem-completed':''
        )}>
            <div className="bkico">{qfSvgText((booking.worker_emoji||'🔧'))}</div>

            <div className="bkdet">
                <div className="bktit">
                    {qfSvgText((booking.service||booking.worker_role||'Service'))}

                    {qfSvgText((booking.is_emergency&&
                        <span className="bdg bge">{qfSvgText("🚨 Emergency")}</span>))}

                    {qfSvgText((booking.is_advance&&booking.status==='Scheduled'&&
                        <span className="bdg bgb">{qfSvgText("📅 Advance")}</span>))}
                </div>

                <div className="bkmeta">
                    <span>{qfSvgText((formatDate(booking.date)))} · {qfSvgText((formatTime(booking.time)))}</span>
                    <span className="bk-price">{qfSvgText((money(Number(booking.status==='Cancelled'?(booking.workload_revision?.visit_charge||0):booking.price))))}</span>
                </div>

                {qfSvgText((booking.status==='Scheduled'&&!reveal&&
                    <div className="qf-static-font-size-color-33">{qfSvgText("📅 Scheduled for ")}{qfSvgText((formatTime(booking.time)))} · Professional assigned
                    </div>))}

                {viewPhoto&&photo&&createPortal(
                    <div id="proPhotoModal" className="overlay on" role="dialog" aria-modal="true" aria-label="Professional profile photo"
                        onClick={event=>{if(event.target===event.currentTarget)setViewPhoto(false);}}
                        onKeyDown={event=>{if(event.key==='Escape')setViewPhoto(false);}}>
                        <div className="modal">
                            <img src={photo} alt="Professional profile photo"/>
                            <button type="button" className="btn bo bfull" autoFocus onClick={()=>setViewPhoto(false)}>Close</button>
                        </div>
                    </div>,document.body)}

                <div className="bk-info-grid">
                    {qfSvgText((show?
                        <div className="cbox qf-static-display-align-items-7">
                            {qfSvgText((photo&&
                                <img src={photo}
                                    alt="Professional profile photo"
                                    role="button" tabIndex={0}
                                    onClick={()=>setViewPhoto(true)}
                                    onKeyDown={event=>{if(event.key==='Enter')setViewPhoto(true);}}
                                    className="qf-static-width-height-5"/>))}

                            <span className="qf-static-flex">
                                <strong>{qfSvgText("👤 ")}{qfSvgText((profile?.name||'Professional'))}</strong>
                            </span>

                            {qfSvgText((canCall&&
                                <a href={'tel:'+phone}
                                    className="btn bt qf-static-font-size-padding-3">{qfSvgText("📞 Call Professional")}</a>))}
                        </div>:
                        booking.is_advance&&
                        <div className="qf-static-background-border-4">{qfSvgText("🔒 Professional details revealed 10 minutes before your booking.")}</div>))}

                    {qfSvgText((code&&
                        <div className="otppair qf-static-grid-template-columns">
                            <div className={'otpbox'+(
                                code.kind==='completion'?' c2':''
                            )}>
                                <div className="otplbl">
                                    {qfSvgText((code.kind==='completion'
                                        ?'Completion OTP':'🚗 Arrival OTP'))}
                                </div>

                                <div className={'otpcode'+(
                                    code.kind==='completion'?' c2':''
                                )}>
                                    {qfSvgText((code.code))}
                                </div>

                                <div className="otp-note">
                                    {qfSvgText((code.kind==='completion'
                                        ?'Share this OTP only after the service is completed. Complete through QuickFix to receive 7-day rework protection for eligible service issues.'
                                        :'Share with professional on arrival'))}
                                </div>
                            </div>
                        </div>))}
                </div>

                {qfSvgText((Number(booking.preference_fee)>0&&
                    <div className="qf-static-font-size-color-32">
                        Preferred professional fee: {qfSvgText((money(Number(booking.preference_fee))))}
                    </div>))}

                <div className={booking.status==='Completed'?'qf-completed-payment-card':undefined}
                    style={booking.status==='Completed'?{
                        background:'var(--surface2)',
                        border:'1px solid var(--border)',
                        borderRadius:14,
                        padding:'.75rem .95rem',
                        margin:'.15rem 0',
                        display:'flex',
                        flexDirection:'column',
                        gap:0
                    }:{display:'contents'}}>
                    {booking.status==='Completed'&&
                        <style>{`
                            .qf-completed-payment-card>.qf-final-quote{
                                margin:0!important;
                                padding:0!important;
                                background:transparent!important;
                                border:0!important;
                                box-shadow:none!important
                            }
                            .qf-completed-payment-card>.qf-final-quote>summary{
                                padding:.2rem 0!important;
                                margin:0!important;
                                min-height:28px;
                                font-size:.88rem
                            }
                            .qf-completed-payment-card>.qf-final-quote>summary>strong{
                                font-size:1.12rem;
                                color:var(--brand)
                            }
                        `}</style>}

                {booking.qf_pricing_version===2&&Number(booking.worker_earning)>0&&!finalOnly&&!['Cancelled','Rejected'].includes(booking.status)&&
                    <details className="quotation-cost-breakdown qf-quote-price-card qf-quote-v2-flat qf-final-quote">
                        <summary className="quotation-breakdown-toggle">{booking.status==='Completed'?'Final quote':'Price details'}<strong>{money(Number(booking.price))}</strong></summary>

                        <div className="quotation-cost-content">

                            <div className="qf-quote-heading">
                                <strong>Quotation</strong>
                                <strong>{money(Number(booking.worker_earning))}</strong>
                            </div>
                            {displayQuote?.id===String(booking.id)&&
                                <div className="qf-quote-v2-items">
                                    {quotationItemRows(displayQuote,Number(booking.worker_earning)).map(([label,value])=>
                                        <div className="quotation-cost-row" key={label}><span>{label}</span><strong>{signedMoney(value)}</strong></div>)}
                                </div>}

                            <div className="quotation-cost-row qf-quote-fee">
                                <span>Platform fee</span>
                                <strong>{money(quotePricingV2(Number(booking.worker_earning),booking.is_emergency).platformFee)}</strong>
                            </div>

                            <div className="quotation-cost-row qf-quote-fee">
                                <span>Convenience fee</span>
                                <strong>{money(quotePricingV2(Number(booking.worker_earning),booking.is_emergency).convenienceFee)}</strong>
                            </div>

                            {Number(booking.preference_fee)>0&&
                                <div className="quotation-cost-row qf-quote-fee">
                                    <span>Preferred professional fee</span>
                                    <strong>{money(Number(booking.preference_fee))}</strong>
                                </div>
                            }

                            {Number(booking.discount_amount)>0&&
                                <div className="quotation-cost-row">
                                    <span>QuickCoins discount</span>
                                    <strong>{signedMoney(-Number(booking.discount_amount))}</strong>
                                </div>
                            }

                            {Number(booking.milestone_discount)>0&&
                                <div className="quotation-cost-row">
                                    <span>Loyalty discount</span>
                                    <strong>{signedMoney(-Number(booking.milestone_discount))}</strong>
                                </div>
                            }

                            {booking.pass_used&&
                                <div className="quotation-cost-row">QuickPass: Booking covered</div>
                            }

                            <div className="quotation-cost-row quotation-cost-total">
                                <strong>Net payable</strong>
                                <strong>{money(Number(booking.price))}</strong>
                            </div>

                        </div>
                    </details>}
                {booking.status==='Arrived'&&booking.payment_method==='gpay'&&!booking.pass_used&&booking.pass_id==null&&revision?.state!=='pending'&&Number(booking.price)>0&&!booking.qf_paid_at&&
                    <PayNow booking={booking}/>}

                {booking.status==='Arrived'&&!code&&!revision&&booking.payment_method!=='gpay'&&
                    <div className="cbox">Completion OTP will appear when the booking is ready for completion.</div>}

                {revision&&(booking.status!=='Completed'||finalOnly)&&
                    <details className={'qf-price'+(finalOnly?' qf-final-quote':'')} key={revision.id}>
                        <summary>
                            <span>{finalOnly?'Final quote':'Price adjustment'}
                                {!finalOnly&&revision.state!=='pending'&&
                                    <span className="qf-price-state">{revision.state==='approved'&&Number(revision.new_price)<Number(revision.old_price)?'Price reduced':revision.state}</span>}
                            </span>
                            <strong>{money(Number(booking.status==='Cancelled'?(revision.visit_charge||0):(revision.new_price||0)))}</strong>
                        </summary>
                        <div className="qf-price-body">
                            <p>{qfSvgText((revision.reason||''))}</p>
                            {revision.evidence_path&&<PriceEvidence path={revision.evidence_path}/>}
                            <FinalRows r={revision} cls="qf-price-row" finalOnly={finalOnly} emergency={booking.is_emergency}/>
                            {!finalOnly&&<div className="qf-price-row">
                                <span>Earlier estimate</span>
                                <span>{money(Number(revision.old_price))}</span>
                            </div>}
                            <div className="qf-price-row total">
                                <span>Net payable</span>
                                <span>{money(Number(revision.new_price))}</span>
                            </div>
                            {revision.compensation_status==='pending_review'&&
                                <div className="cbox">Cancellation under admin review. No payment required right now.</div>}
                            {['fraud','not_applicable'].includes(revision.compensation_status||'')&&
                                <div className="cbox">Cancellation charge: Rs 0</div>}
                            {Number(revision.visit_charge)===50&&
                                <div className="qf-price-row total">
                                    <span>{revision.visit_paid_at?'Visit charge acknowledged':'Visit charge due'}</span>
                                    <span>{money(50)}</span>
                                </div>}
                            {booking.status==='Cancelled'&&booking.payment_method==='gpay'&&revision.compensation_status==='eligible'&&!revision.visit_paid_at&&
                                <PayNow booking={booking} visit/>}
                            {booking.status==='Cancelled'&&booking.payment_method==='cash'&&revision.compensation_status==='eligible'&&!revision.visit_paid_at&&
                                <p>Please pay the Rs 50 visit charge to the professional.</p>}
                            {booking.status==='Cancelled'&&revision.compensation_status&&
                                <JobWatchFollowup bookingId={booking.id} role="customer"/>}

                            {revision.state==='pending'&&booking.status==='Arrived'&&
                                <div className="bkacts">
                                    <button type="button" className="btn bp"
                                        onClick={()=>onAction('approve',booking)}>
                                        Review &amp; approve
                                    </button>
                                    <button type="button" className="btn bd"
                                        onClick={()=>onAction('decline',booking)}>
                                        Decline
                                    </button>
                                </div>}
                        </div>
                    </details>}


                    {booking.status==='Completed'?
                        <div style={{
                            display:'flex',
                            alignItems:'center',
                            justifyContent:'space-between',
                            gap:'.6rem',
                            borderTop:'1px solid var(--border)',
                            paddingTop:'.65rem',
                            marginTop:'.55rem',
                            fontSize:'.8rem'
                        }}>
                            <span style={{color:'var(--text2)'}}>Payment method</span>
                            <strong style={{color:'var(--text)',fontWeight:600,textAlign:'right'}}>
                                {qfSvgText((booking.pass_used?'QuickPass':
                            booking.payment_method==='gpay'?(booking.status==='Completed'||booking.qf_paid_at?'GPay (Paid)':'GPay (Yet to be paid)'):
                            (booking.payment_method==='QuickCoins'||
                                (booking.price===0&&Number(booking.coins_redeemed)>0))?'QuickCoins':
                            (booking.status==='Completed'?'Cash (Paid)':'Cash (Yet to be paid)')))}
                            </strong>
                        </div>:
                        <>
                {qfSvgText(((show||booking.status==='Scheduled')&&
                    <div style={{
                        fontSize:'.72rem',
                        color:'var(--text2)',
                        marginTop:'.3rem'
                    }}>
                        {qfSvgText((booking.pass_used?'QuickPass':
                            booking.payment_method==='gpay'?(booking.status==='Completed'||booking.qf_paid_at?'GPay (Paid)':'GPay (Yet to be paid)'):
                            (booking.payment_method==='QuickCoins'||
                                (booking.price===0&&Number(booking.coins_redeemed)>0))?'QuickCoins':
                            (booking.status==='Completed'?'Cash (Paid)':'Cash (Yet to be paid)')))}
                    </div>))}
                        </>
                    }
                </div>

                {Number(booking.milestone_discount||0)>0&&
                    !['Cancelled','Rejected'].includes(booking.status)&&
                    <div className="qf-static-font-size-color-32">
                        Loyalty Discount: -{money(Number(booking.milestone_discount))}
                    </div>}

                {revision?.state==='approved'&&
                    Number(revision.loyalty_credit_released||0)>0&&
                    !['Cancelled','Rejected'].includes(booking.status)&&
                    <div className="qf-static-font-size-color-32">
                        Loyalty credit returned: {money(Number(revision.loyalty_credit_released))}
                    </div>}

                <BookingPhotos booking={booking} userId={userId}/>

                <div className="bk-action-row">
                    <div className="bkacts">
                        {qfSvgText((canCancel(booking)?
                            <div>
                                <button type="button"
                                    className="btn bd qf-static-font-size-padding-4"
                                    onClick={()=>onAction('cancel',booking)}>{qfSvgText("❌ Cancel")}</button>

                                <div className="qf-static-font-size-color-34">
                                    Free cancellation before Arrival OTP
                                </div>
                            </div>:
                            ['Confirmed','Scheduled'].includes(booking.status)&&reveal&&
                            <div className="qf-static-font-size-color-35">{qfSvgText("🔒 Cancellation locked — professional is on the way")}</div>))
                        }

                        {qfSvgText((booking.status==='Cancelled'&&
                            <button type="button"
                                className="btn bp qf-static-font-size-padding-4"
                                onClick={onHome}>{qfSvgText("🔄 Book Again")}</button>))}

                        {qfSvgText((booking.status==='Completed'&&!booking.rated&&
                            <button type="button"
                                className="btn qf-rate-action qf-static-font-size-padding-5"
                                onClick={()=>onAction('review',booking)}>{qfSvgText("⭐ Rate")}</button>))}

                        {qfSvgText((booking.status==='Completed'&&
                            <button type="button"
                                className="btn bo qf-static-font-size-padding-4"
                                onClick={()=>onAction('dispute',booking)}>{qfSvgText("⚠️ Report Issue")}</button>))}
                    </div>

                    <button type="button"
                        className={'tl-toggle'+(timeline?' open':'')}
                        aria-expanded={timeline}
                        onClick={()=>setTimeline(value=>!value)}>
                        {qfSvgText((timeline?'Hide Timeline':'View Timeline'))}
                        <span className="tl-arr">{qfSvgText((timeline?'▲':'▼'))}</span>
                    </button>

                    {qfSvgText((canTrack&&
                        <button type="button"
                            className={'trk-toggle'+(tracking?' open':'')}
                            aria-expanded={tracking}
                            onClick={()=>setTracking(value=>!value)}>{qfSvgText("📍 Track Professional")}<span className="trk-arr">{qfSvgText((tracking?'▲':'▼'))}</span>
                        </button>))}
                </div>

                <div className={'tl-wrap'+(timeline?' open':'')}>
                    <Timeline booking={booking}/>
                </div>

                {booking.status==='Completed'&&
                    <QfWarrantyPanel key={'warranty-'+userId+'-'+booking.id}
                        role="customer" userId={userId} bookingId={booking.id}/>}


                {qfSvgText((canTrack&&
                    <div className={'trk-wrap'+(tracking?' open':'')}>
                        {qfSvgText((tracking&&
                            <div className="trk-body">
                                <BookingTracking
                                    booking={booking}
                                    userId={userId}
                                />
                            </div>))}
                    </div>))}
            </div>

            <div className={'bkst'+(booking.status==='Completed'&&booking.worker_id?' qf-favourite-top':'')}>
                <span className={'bdg '+(states[booking.status]||'bgg')}>
                    {qfSvgText((booking.status))}
                </span>
                {booking.status==='Completed'&&booking.worker_id&&
                    <FavouriteHeart saved={favourite===true} disabled={saving||favourite===null} onClick={onFavourite} pulse={pulse}/>}
            </div>
        </div>
    </div>;
}

type Favourite={worker_id:string;booking_id:string;worker_name:string;category:string|null;rating:number|null;jobs_completed:number|null};
function FavouriteHeart({saved,disabled,onClick,pulse=false}:{saved:boolean;disabled:boolean;onClick:()=>void;pulse?:boolean}){
    const label=saved?'Remove from favourites':'Add to favourites';
    return <button type="button" className={'qf-favourite-heart'+(pulse&&saved&&!disabled?' qf-heart-pop':'')} aria-label={label} title={label}
      aria-pressed={saved} aria-disabled={disabled} onClick={event=>{event.stopPropagation();if(!disabled)onClick();}}><svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg></button>;
}
type FavouritePulse={bookingId:string;workerId:string;until:number;running:boolean};

function nextFavouritePulse(
    pulse:FavouritePulse,
    detail:string|null,
    confirmed:boolean,
    ready:boolean,
    now:number
):FavouritePulse|null{
    if(detail!==pulse.bookingId||now>=pulse.until)return null;

    if(pulse.running)return confirmed&&ready?pulse:null;

    return confirmed&&ready
        ?{...pulse,running:true,until:now+650}
        :pulse;
}

export default function BookingsPage({
    userId,notify,onHome,onRebook,favouritesOnly=false
}:Props){
    const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
    const [error,setError]=useState('');
    const [tab,setTab]=useState<BookingTab>('all');

    const bookingTabsRef=useRef<HTMLDivElement>(null);

    useEffect(()=>{
        const bar=bookingTabsRef.current;
        if(!bar)return;

        function updateIndicator(){
            if(!bar)return;

            const active=bar.querySelector<HTMLElement>('.tab.on');
            if(!active||!bar.clientWidth)return;

            bar.style.setProperty(
                '--qf-booking-indicator-x',
                active.offsetLeft+'px'
            );

            bar.style.setProperty(
                '--qf-booking-indicator-width',
                active.offsetWidth+'px'
            );
        }

        const observer=new MutationObserver(updateIndicator);

        observer.observe(bar,{
            subtree:true,
            attributes:true,
            attributeFilter:['class']
        });

        const resize=typeof ResizeObserver==='function'
            ?new ResizeObserver(updateIndicator):null;

        resize?.observe(bar);
        bar.querySelectorAll('.tab').forEach(tab=>resize?.observe(tab));

        window.addEventListener('resize',updateIndicator);
        updateIndicator();

        return ()=>{
            observer.disconnect();
            resize?.disconnect();
            window.removeEventListener('resize',updateIndicator);
        };
    },[favouritesOnly]);

    const [detail,setDetail]=useState<string|null>(null);
    const [retry,setRetry]=useState(0);
    const [pending,setPending]=useState<Pending|null>(null);

    const [rating,setRating]=useState(0);
    const [tags,setTags]=useState<string[]>([]);
    const [comment,setComment]=useState('');
    const [reason,setReason]=useState('poor_quality');
    const [description,setDescription]=useState('');
    const [qr,setQr]=useState<{amount:number;left:number}|null>(null);

    useEffect(()=>{
        if(!qr)return;
        const timer=setTimeout(()=>{
            if(qr.left>1){
                setQr({...qr,left:qr.left-1});
            }else{
                setQr(null);
                void submit();
            }
        },1000);
        return ()=>clearTimeout(timer);
    },[qr]);
    const [busy,setBusy]=useState(false);

    const [thanks,setThanks]=useState<'good'|'bad'|'dispute'|null>(null);

    const mounted=useRef(false);
    const actionLock=useRef(false);
    const scrollPosition=useRef(0);
    const selectedButton=useRef<string|null>(null);
    const [favourites,setFavourites]=useState<Favourite[]|null>(null);
    const [favError,setFavError]=useState(false);
    const [favSaving,setFavSaving]=useState(false);
    const [favRetry,setFavRetry]=useState(0);
    const favRun=useRef(0);
    const favLock=useRef(false);
    const [favPulse,setFavPulse]=useState<FavouritePulse|null>(null);

    useEffect(()=>{
        if(!favPulse)return;

        const now=Date.now();

        const confirmed=favourites?.some(
            row=>row.worker_id===favPulse.workerId
        )===true;

        const next=nextFavouritePulse(
            favPulse,
            detail,
            confirmed,
            !favSaving&&!favError,
            now
        );

        if(next!==favPulse){
            setFavPulse(old=>old===favPulse?next:old);
            return;
        }

        const timer=setTimeout(
            ()=>setFavPulse(old=>old===favPulse?null:old),
            Math.max(0,favPulse.until-now)
        );

        return ()=>clearTimeout(timer);

    },[favPulse,detail,favourites,favSaving,favError]);

    useEffect(()=>{
        let active=true, loading=false;
        async function load(){
            if(!active||favLock.current||loading)return;
            loading=true;
            const run=++favRun.current;
            try{
                await verifyUser(userId);
                const result=await getBrowserClient().rpc('qf_list_favourites');
                if(result.error)throw result.error;
                await verifyUser(userId);
                if(active&&run===favRun.current){
                    setFavourites((result.data||[]) as Favourite[]);setFavError(false);
                }
            }catch{
                if(active&&run===favRun.current){setFavourites(null);setFavError(true);}
            }finally{loading=false;}
        }
        void load();
        const timer=setInterval(()=>{if(!document.hidden)void load();},5000);
        window.addEventListener('focus',load);
        return ()=>{active=false;++favRun.current;clearInterval(timer);window.removeEventListener('focus',load);};
    },[userId,favRetry]);

    async function saveFavourite(bookingId:string,saved:boolean){
        if(favLock.current)return;
        favLock.current=true;++favRun.current;setFavSaving(true);
        try{
            await verifyUser(userId);
            const result=await getBrowserClient().rpc('qf_set_favourite',{p_booking_id:bookingId,p_saved:saved});
            if(result.error)throw result.error;
            await verifyUser(userId);
            if(mounted.current){
                setFavourites(null);

                const workerId=snapshot?.rows.find(
                    row=>row.id===bookingId
                )?.worker_id;

                setFavPulse(
                    saved&&!favouritesOnly&&detail===bookingId&&workerId
                    ?{
                        bookingId,
                        workerId,
                        until:Date.now()+5000,
                        running:false
                    }
                    :null
                );

                notify(saved?'Added to favourites.':'Removed from favourites.');
            }
        }catch{
            if(mounted.current)notify('Unable to update favourites. Please try again.');
        }finally{
            favLock.current=false;
            if(mounted.current){setFavSaving(false);setFavRetry(v=>v+1);}
        }
    }

    useEffect(()=>{
        mounted.current=true;

        return ()=>{mounted.current=false;};
    },[]);

    useEffect(()=>{
        if(favouritesOnly)return;
        const sb=getBrowserClient();

        let active=true;
        let loading=false;

        async function load(){
            if(!active||loading||!navigator.onLine)return;

            loading=true;

            try{
                await verifyUser(userId);

                const response=await sb.from('bookings')
                    .select(bookingColumns)
                    .eq('user_id',userId)
                    .eq('hidden_by_user',false)
                    .order('created_at',{ascending:false});

                if(response.error)throw response.error;

                const rows=(
                    (response.data||[]) as unknown as Booking[]
                ).filter(row=>row.user_id===userId);

                const workerIds=[...new Set(
                    rows.filter(row=>
                        !!row.worker_id&&showProfessional(row)
                    ).map(row=>row.worker_id as string)
                )];

                let profiles:Record<string,WorkerProfile>={};

                if(workerIds.length){
                    const result=await sb.rpc(
                        'get_customer_worker_profiles',{
                            p_worker_ids:workerIds,
                            p_available_only:false
                        }
                    );

                    if(!result.error){
                        profiles=Object.fromEntries(
                            ((result.data||[]) as WorkerProfile[])
                                .map(row=>[row.id,row])
                        );
                    }
                }

                const otpResponse=await sb.rpc('get_my_booking_otps');

                const ownerRows=new Map(
                    rows.map(row=>[String(row.id),row])
                );

                const otps:Record<string,BookingOtp>={};

                if(!otpResponse.error){
                    for(const row of (
                        (otpResponse.data||[]) as BookingOtp[]
                    )){
                        const booking=ownerRows.get(
                            String(row.booking_id)
                        );

                        if(booking&&otpFor(booking,row)){
                            otps[String(row.booking_id)]=row;
                        }
                    }
                }

                await verifyUser(userId);

                if(active){
                    for(const row of rows){
                        const key=String(row.id);
                        const prev=arrivalSeen.get(key);
                        if(prev&&prev!==row.status&&row.status==='Arrived')qfOtpTick();
                        arrivalSeen.set(key,String(row.status));
                    }
                    setSnapshot({rows,profiles,otps});
                    setError('');
                }
            }catch(exception){
                if(active){
                    setSnapshot(null);
                    setError(message(exception));
                }
            }finally{
                loading=false;
            }
        }

        void load();

        const channel=sb.channel(
            'customer-bookings-ui-'+userId+'-'+Date.now()
        ).on('postgres_changes',{
            event:'*',
            schema:'public',
            table:'bookings',
            filter:'user_id=eq.'+userId
        },()=>void load()).subscribe();

        const timer=setInterval(()=>{
            if(!document.hidden)void load();
        },2000);

        window.addEventListener('focus',load);
        window.addEventListener('online',load);

        return ()=>{
            active=false;
            clearInterval(timer);
            window.removeEventListener('focus',load);
            window.removeEventListener('online',load);
            void sb.removeChannel(channel);
        };
    },[userId,retry,favouritesOnly]);

    useEffect(()=>{
        if(favouritesOnly)return;
        function handleBack(){
            const value=history.state?.qfBookingDetail;

            setDetail(typeof value==='string'?value:null);

            if(!value){
                requestAnimationFrame(()=>{
                    window.scrollTo({top:scrollPosition.current});

                    if(selectedButton.current){
                        Array.from(
                            document.querySelectorAll<HTMLElement>(
                                '[data-qf-booking-id]'
                            )
                        ).find(item=>
                            item.dataset.qfBookingId===selectedButton.current
                        )?.focus({preventScroll:true});
                    }
                });
            }
        }

        window.addEventListener('popstate',handleBack);

        return ()=>window.removeEventListener(
            'popstate',handleBack
        );
    },[favouritesOnly]);

    function refresh(){
        setRetry(value=>value+1);
    }

    function openDetail(id:string){
        scrollPosition.current=window.scrollY;
        selectedButton.current=id;

        history.pushState({
            ...history.state,
            qfBookingDetail:id
        },'');

        setDetail(id);

        window.scrollTo({top:0,behavior:'auto'});
    }

    function back(){
        if(history.state?.qfBookingDetail===detail){
            history.back();
        }else{
            setDetail(null);
            window.scrollTo({top:scrollPosition.current});
        }
    }

    function openAction(action:Action,booking?:Booking){
        if(actionLock.current)return;

        setRating(0);
        setTags([]);
        setComment('');
        setReason('poor_quality');
        setDescription('');
        setPending({action,booking});
    }

    function close(){
        if(!actionLock.current){setQr(null);setPending(null);}
    }

    async function liveBooking(id:string){
        await verifyUser(userId);

        const response=await getBrowserClient()
            .from('bookings')
            .select(bookingColumns)
            .eq('id',id)
            .eq('user_id',userId)
            .single();

        if(response.error)throw response.error;

        return response.data as unknown as Booking;
    }

    async function preferred(booking:Pick<Booking,'id'>){
        if(actionLock.current)return;

        actionLock.current=true;

        try{
            await verifyUser(userId);

            const response=await getBrowserClient()
                .rpc('get_preferred_booking_offer',{
                    p_booking_id:booking.id
                });

            if(response.error)throw response.error;

            await verifyUser(userId);

            if(!mounted.current)return;

            const offer=response.data;

            if(offer?.success===true&&
                typeof offer.category==='string'&&
                Number.isSafeInteger(Number(offer.preference_fee))&&
                Number(offer.preference_fee)>0
            ){
                onRebook(offer.category,{
                    bookingId:booking.id,
                    userId,
                    worker_name:String(offer.worker_name||'Professional'),
                    preference_fee:Number(offer.preference_fee),
                    is_emergency:Boolean(offer.is_emergency)
                });
            }else if(typeof offer?.category==='string'){
                setPending({
                    action:'rebook-fallback',
                    category:offer.category
                });
            }else notify(offer?.error||'Booking unavailable.');
        }catch(exception){
            if(mounted.current)notify(message(exception));
        }finally{
            actionLock.current=false;
        }
    }

    async function submit(){
        if(!pending||actionLock.current)return;

        if(pending.action==='rebook-fallback'){
            if(pending.category)onRebook(pending.category,null);
            setPending(null);
            return;
        }

        actionLock.current=true;
        setBusy(true);

        try{
            await verifyUser(userId);

            const sb=getBrowserClient();
            const action=pending.action;

            if(action==='clear'){
                const result=await sb.from('bookings')
                    .update({hidden_by_user:true})
                    .eq('user_id',userId)
                    .eq('hidden_by_user',false)
                    .or('status.in.(Cancelled,Rejected),and(status.eq.Completed,rated.eq.true)')
                    .select('id');

                if(result.error)throw result.error;

                notify(result.data?.length
                    ?'Booking history cleared'
                    :'No eligible booking history to clear');

                setTab('all');
            }else{
                if(!pending.booking)throw new Error('Booking unavailable.');

                const booking=await liveBooking(pending.booking.id);

                if(action==='cancel'){
                    if(!canCancel(booking)){
                        throw new Error('Cancellation is no longer available.');
                    }

                    const result=await sb.rpc(
                        'cancel_booking_by_customer',{
                            p_booking_id:booking.id
                        }
                    );

                    if(result.error||result.data?.success!==true){
                        throw result.error||
                            new Error(result.data?.error||'Could not cancel booking.');
                    }

                    notify('🗑 Booking cancelled');
                }

                if(action==='approve'||action==='decline'){
                    const revision=booking.workload_revision;

                    if(
                        booking.status!=='Arrived'||
                        !revision||
                        revision.state!=='pending'||
                        revision.id!==pending.booking.workload_revision?.id
                    )throw new Error('Final price is no longer pending.');

                    if(
                        Number(revision.old_price)!==
                        Number(pending.booking.workload_revision?.old_price)||
                        Number(revision.new_price)!==
                        Number(pending.booking.workload_revision?.new_price)
                    )throw new Error('The final price changed. Review it again.');

                    const result=await sb.rpc(
                        'qf_workload_revision',{
                            p_booking_id:booking.id,
                            p_action:action,
                            p_revision_id:revision.id,
                            p_reason:action==='decline'?description.trim():null
                        }
                    );

                    if(result.error)throw result.error;

                    notify(action==='approve'
                        ?'Price increase approved.'
                        :result.data?.compensation_status==='pending_review'
                            ?'Booking cancelled. Case under admin review.'
                            :Number(result.data?.visit_charge)===50?'Booking cancelled. Rs 50 visit charge due.':'Booking cancelled. No visiting fee due.');
                }

                if(action==='review'){
                    if(
                        booking.status!=='Completed'||
                        booking.rated||
                        !Number.isInteger(rating)||
                        rating<1||rating>5||
                        comment.length>2000
                    )throw new Error('Select a valid rating for an unrated completed booking.');

                    const result=await sb.rpc('submit_booking_review',{
                        p_booking_id:booking.id,
                        p_rating:rating,
                        p_comment:comment.trim(),
                        p_tags:tags
                    });

                    if(result.error||result.data?.success!==true){
                        throw result.error||
                            new Error(result.data?.error||'Could not save review.');
                    }

                    setThanks(
                        rating<4||reviewTags.some(tag=>
                            tag.type==='negative'&&tags.includes(tag.id)
                        )?'bad':'good'
                    );
                }

                if(action==='dispute'){
                    if(booking.status!=='Completed'){
                        throw new Error('Report an issue for a completed booking.');
                    }

                    if(![
                        'poor_quality','incomplete','damage',
                        'overcharge','behavior','other'
                    ].includes(reason)){
                        throw new Error('Select a valid reason.');
                    }

                    const result=await sb.from('disputes').insert({
                        booking_id:booking.id,
                        user_id:userId,
                        worker_id:booking.worker_id,
                        reason,
                        description:description.trim()
                    });

                    if(result.error)throw result.error;

                    setThanks('dispute');
                }
            }

            if(mounted.current){
                setPending(null);
                refresh();
            }
        }catch(exception){
            if(mounted.current){
                notify('⚠️ '+message(exception));
                refresh();
            }
        }finally{
            actionLock.current=false;

            if(mounted.current)setBusy(false);
        }
    }

    const current=snapshot?.rows.find(
        row=>String(row.id)===detail
    );

    const rows=snapshot?.rows.filter(
        row=>matchesTab(row.status,tab)
    )||[];

    const needsComment=reviewTags.some(
        tag=>tags.includes(tag.id)&&tag.type!=='positive'
    );

    return <div id={favouritesOnly?"page-favourites":"page-bookings"}
        className="page on"
        data-qf-booking-detail={detail!==null?'':undefined}>

        {favouritesOnly?<div className="wrap">
          <div className="pghdr"><h2>My Favourites</h2><p>Book your favourite professionals again.</p></div>
          <div className="qf-favourites-list" aria-live="polite">
          {favError?<div className="empty"><p>Unable to load favourites.</p><button type="button" className="btn bo" onClick={()=>setFavRetry(v=>v+1)}>Retry</button></div>:
           favourites===null?<div role="status">Loading favourites...</div>:
           !favourites.length?<div className="empty"><h3>No favourites yet</h3><p>Tap the heart in a completed booking to save your professional.</p><button type="button" className="btn bp" onClick={onHome}>My Bookings</button></div>:
           favourites.map(row=><article key={row.worker_id} className="qf-favourite-card">
            <div><h3>{row.worker_name||'Professional'}</h3><p>{row.category||'Service'}{Number(row.rating)>0?' · Rating '+Number(row.rating).toFixed(1)+' / 5':''}{Number(row.jobs_completed)>0?' · '+String(row.jobs_completed)+' completed jobs':''}</p></div>
            <div className="qf-favourite-card-actions">
             <button type="button" className="btn bp" onClick={()=>void preferred({id:row.booking_id})}>Book Professional</button>
             <FavouriteHeart saved disabled={favSaving} onClick={()=>void saveFavourite(row.booking_id,false)}/>
            </div></article>)}
          </div>
        </div>:<div className="wrap">
            <div className="pghdr qf-static-display-align-items-2">
                <div>
                    <h2>My Bookings</h2>
                    <p>All bookings shown — including cancelled ones.</p>
                </div>

                <button type="button"
                    className="qf-clear-history-icon" aria-label="Clear booking history" title="Clear history"
                    onClick={()=>openAction('clear')}>
                    <svg className="qf-svg-icon" viewBox="0 0 24 24"
                        width="1em" height="1em"
                        fill="none" stroke="currentColor"
                        strokeWidth="1.8" strokeLinecap="round"
                        strokeLinejoin="round" aria-hidden="true">
                        <path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>
                    </svg>
                    
                </button>
            </div>

            <div className="bktabs" ref={bookingTabsRef}>
                {qfSvgText(((['all','upcoming','completed','cancelled'] as const)
                    .map(value=>
                        <button type="button" key={value}
                            className={'tab'+(value===tab?' on':'')}
                            onClick={()=>setTab(value)}>
                            {qfSvgText((value[0].toUpperCase()+value.slice(1)))}
                        </button>
                    )))}
            </div>

            <div id="qfBookingDetailHeader"
                className="qf-booking-detail-header"
                hidden={detail===null}>
                <button type="button" className="qf-booking-back"
                    onClick={back}>
                    ← Back to bookings
                </button>

                <h2>Booking Details</h2>
            </div>

            <div id="bkList">
                {qfSvgText((error?
                    <div className="empty">
                        <h3>Unable to load bookings</h3>
                        <p>{qfSvgText((error))}</p>
                        <button type="button" className="btn bo"
                            onClick={refresh}>Retry</button>
                    </div>:
                    !snapshot?
                        <div role="status">Loading bookings…</div>:
                    detail!==null?
                        current?<BookingDetail
                            key={current.id}
                            booking={current}
                            userId={userId}
                            profile={current.worker_id
                                ?snapshot.profiles[current.worker_id]
                                :undefined}
                            otp={snapshot.otps[current.id]}
                            onAction={openAction}
                            onHome={onHome}
                            favourite={favourites===null?null:favourites.some(f=>f.worker_id===current.worker_id)}
                            saving={favSaving||favError}
                            pulse={favPulse?.bookingId===current.id&&favPulse.running===true}
                            onFavourite={()=>void saveFavourite(current.id,!favourites?.some(f=>f.worker_id===current.worker_id))}
                        />:<div className="empty">
                            This booking is no longer available.
                        </div>:
                    !rows.length?
                        <div className="empty">
                            <div className="emptyico qf-service-icon">
                                <svg className="ic" aria-hidden="true">
                                    <use href="#i-cal"/>
                                </svg>
                            </div>

                            <h3>No bookings here</h3>
                            <p>Your bookings will appear here.</p>

                            {qfSvgText((tab==='all'&&
                                <button type="button"
                                    className="btn bp qf-static-margin-top-4"
                                    onClick={onHome}>
                                    Browse Services
                                </button>))}
                        </div>:
                        <div className="qf-booking-preview-list">
                            {qfSvgText((rows.map(booking=>{
                                const show=showProfessional(booking);

                                const profile=show&&booking.worker_id
                                    ?snapshot.profiles[booking.worker_id]
                                    :undefined;

                                const service=booking.service||
                                    booking.worker_role||'Service';

                                const photo=safePhoto(profile?.profile_photo_url);

                                const state=booking.status==='Completed'
                                    ?'done':
                                    ['Cancelled','Rejected'].includes(booking.status)
                                        ?'cancelled':
                                    ['Accepted','Confirmed','Worker on Way','Arrived']
                                        .includes(booking.status)?'active':'pending';

                                return <button type="button"
                                    key={booking.id}
                                    className="qf-booking-preview"
                                    data-qf-booking-id={booking.id}
                                    onClick={()=>openDetail(booking.id)}>

                                    <span className="qf-booking-preview-avatar"
                                        aria-hidden="true">
                                        {qfSvgText((photo?<img src={photo} alt="" loading="lazy"/>:
                                            booking.worker_emoji||'🔧'))}
                                    </span>

                                    <span className="qf-booking-preview-main">
                                        <span className="qf-booking-preview-name">
                                            {qfSvgText((show?profile?.name||'Professional':service))}
                                        </span>

                                        {qfSvgText((show&&
                                            <span className="qf-booking-preview-service">
                                                {qfSvgText((service))}
                                            </span>))}

                                        <span className="qf-booking-preview-date">
                                            {qfSvgText((formatDate(booking.date)))}
                                            {qfSvgText((' | '+formatTime(booking.time)))}
                                        </span>

                                        <span className="qf-booking-preview-status"
                                            data-state={state}>
                                            {qfSvgText((booking.status==='Arrived'&&booking.workload_revision?.state==='pending'
                                                ?'Approve price':booking.status))}
                                        </span>
                                    </span>

                                    <span className="qf-booking-preview-chevron"
                                        aria-hidden="true">›</span>
                                </button>;
                            })))}
                        </div>))}
            </div>
        </div>}

        {qfSvgText((pending&&
            <Modal
                id={pending.action==='review'?'reviewModal':
                    pending.action==='dispute'?'disputeModal':
                    pending.action==='clear'?'clrModal':
                    'bookingActionModal'}
                busy={busy}
                close={close}
            >
                {pending.action==='review'?<>
                    <div className="mico qf-static-background-2">{qfSvgText("⭐")}</div>
                    <h2 id="bookingActionTitle">Rate Your Experience</h2>
                    <p>Choose a star rating to submit your review. You can also rate later.</p>

                    <div className="starinput" role="group" aria-label="Star rating">
                        {qfSvgText(([1,2,3,4,5].map(value=>
                            <button type="button" key={value}
                                className={value<=rating?'lit':''}
                                aria-label={'Rate '+value+' stars'}
                                aria-pressed={rating===value}
                                disabled={busy}
                                onClick={()=>setRating(value)}>★</button>
                        )))}
                    </div>

                    <div className="revtags">
                        {qfSvgText((reviewTags.map(tag=>
                            <button type="button"
                                key={tag.id}
                                className={
                                    'revtag '+tag.type+
                                    (tags.includes(tag.id)?' sel':'')
                                }
                                aria-pressed={tags.includes(tag.id)}
                                disabled={busy}
                                onClick={()=>{
                                    const next=tags.includes(tag.id)
                                        ?tags.filter(value=>value!==tag.id)
                                        :[...tags,tag.id];

                                    setTags(next);

                                    if(!reviewTags.some(item=>
                                        item.type!=='positive'&&next.includes(item.id)
                                    ))setComment('');
                                }}>
                                {qfSvgText((tag.label))}
                            </button>
                        )))}
                    </div>

                    {qfSvgText((needsComment&&
                        <div className="fg" style={{marginBottom:'.95rem'}}>
                            <textarea
                                className="finput qf-static-resize"
                                aria-label="Optional review comment"
                                rows={3}
                                maxLength={2000}
                                placeholder="Tell us more…"
                                value={comment}
                                disabled={busy}
                                onChange={event=>setComment(event.currentTarget.value)}
                            />
                        </div>))}
                </>:pending.action==='dispute'?<>
                    <h2 id="bookingActionTitle">Report an Issue</h2>
                    <p>Tell us what went wrong with this booking. Our team will review and get back to you.</p>

                    <div className="fg">
                        <label htmlFor="disputeReason" className="flabel">Reason</label>

                        <select id="disputeReason"
                            className="fselect"
                            value={reason}
                            disabled={busy}
                            onChange={event=>setReason(event.currentTarget.value)}>
                            <option value="poor_quality">Poor quality of work</option>
                            <option value="incomplete">Job left incomplete</option>
                            <option value="damage">Property damage</option>
                            <option value="overcharge">Overcharged</option>
                            <option value="behavior">Professional behavior</option>
                            <option value="other">Other</option>
                        </select>
                    </div>

                    <div className="fg">
                        <label htmlFor="disputeDescription" className="flabel">Details</label>

                        <textarea id="disputeDescription"
                            className="finput qf-static-resize"
                            rows={4}
                            placeholder="Please describe what happened…"
                            value={description}
                            disabled={busy}
                            onChange={event=>setDescription(event.currentTarget.value)}/>
                    </div>
                </>:qr?<div className="qffp-body">
                    <h2 id="bookingActionTitle">Pay with Google Pay</h2>
                    <div className="qrwrap qf-pay-qr"><DemoQR amount={qr.amount}/></div>
                    <p className="qffp-note">Confirming payment in {qr.left}s</p>
                    <div className="qffp-acts">
                        <button type="button" className="btn bo" onClick={close}>Cancel payment</button>
                    </div>
                </div>:['approve','decline'].includes(pending.action)?<>
                    <div className="qffp-body">
                        <h2 id="bookingActionTitle">Price Adjustment</h2>
                        <p className="qffp-note">{pending.booking?.workload_revision?.reason}</p>
                        <FinalRows r={pending.booking?.workload_revision} cls="qffp-row" emergency={pending.booking?.is_emergency}/>
                        <div className="qffp-row">
                            <span>Earlier estimate</span>
                            <span>{money(Number(pending.booking?.workload_revision?.old_price))}</span>
                        </div>
                        <div className="qffp-row total">
                            <span>Net payable</span>
                            <span>{money(Number(pending.booking?.workload_revision?.new_price))}</span>
                        </div>
                        <div className="qffp-row">
                            <span>Payment</span>
                            <span>{pending.booking?.payment_method==='gpay'?'GPay (pay after work)':'Cash'}</span>
                        </div>
                        {pending.action==='approve'?<>
                            <div className="qffp-acts">
                                <button type="button" className="btn bo" disabled={busy} onClick={close}>Close</button>
                                <button type="button" className="btn bp" disabled={busy} onClick={()=>void submit()}>{busy?'Please wait\u2026':'Approve'}</button>
                            </div>
                            <button type="button" className="qffp-link" disabled={busy} onClick={()=>setPending({...pending,action:'decline'})}>Too expensive? Cancel service</button>
                        </>:<div className="qffp-cancel">
                            <p className="qffp-note">Declining the increased quotation cancels your booking. Suspicious cases may be reviewed by QuickFix.</p>
                            <label htmlFor="qffpReason">Why are you cancelling?</label>
                            <textarea id="qffpReason" autoFocus maxLength={500} disabled={busy} value={description}
                                placeholder="For example: the price is higher than I expected"
                                onChange={event=>setDescription(event.currentTarget.value)}/>
                            <div className="qffp-acts">
                                <button type="button" className="btn bo" disabled={busy} onClick={close}>Keep booking</button>
                                <button type="button" className="btn bd" disabled={busy||description.trim().length<5} onClick={()=>void submit()}>{busy?'Please wait\u2026':'Cancel service'}</button>
                            </div>
                        </div>}
                    </div></>:<>
                    <h2 id="bookingActionTitle">
                        {qfSvgText((pending.action==='clear'?'Clear Booking History?':
                            pending.action==='cancel'?'Cancel Booking?':
                            pending.action==='approve'?'Approve final price':
                            pending.action==='decline'?'Decline final price':
                            'Professional unavailable'))}
                    </h2>

                    {qfSvgText((pending.action==='clear'?
                        <p>Rated completed, cancelled and rejected bookings will be hidden
                            from your booking history. Active bookings and bookings awaiting
                            a rating will remain visible. No records will be deleted.</p>:
                        pending.action==='cancel'?
                            <p>Cancel this booking?</p>:
                        pending.action==='decline'?
                            <p>Declining the price increase cancels the booking.</p>:
                        pending.action==='rebook-fallback'?
                            <p>Your previous professional is currently unavailable.
                                Start a normal request instead?</p>:
                            <div className="cbox">
                                <p>Reason: {qfSvgText((pending.booking?.workload_revision?.reason))}</p>
                                <FinalRows r={pending.booking?.workload_revision} cls="qf-price-row" emergency={pending.booking?.is_emergency}/>
                                <p>Earlier estimate: {qfSvgText((money(Number(pending.booking?.workload_revision?.old_price))))}</p>
                                <p>Net payable: {qfSvgText((money(Number(pending.booking?.workload_revision?.new_price))))}</p>
                                <p>Payment: {qfSvgText((pending.booking?.payment_method==='gpay'
                                    ?'Simulated GPay (no real payment)':'Cash'))}</p>
                            </div>))}
                </>}

                <div className="qf-static-display-gap-4">
                    <button type="button"
                        className="btn bo"
                        disabled={busy}
                        onClick={close}>
                        {qfSvgText((pending.action==='review'?'Rate Later':'Cancel'))}
                    </button>

                    <button type="button"
                        className={'btn '+(
                            ['clear','cancel','decline','dispute']
                                .includes(pending.action)?'bd':'bp'
                        )}
                        disabled={busy||(pending.action==='review'&&rating===0)}
                        onClick={()=>void submit()}>
                        {qfSvgText((busy?'Please wait…':
                            pending.action==='review'?'Submit Rating':
                            pending.action==='dispute'?'Submit Report':
                            pending.action==='clear'?'Clear History':
                            pending.action==='cancel'?'Cancel Booking':
                            pending.action==='decline'?'Decline':
                            pending.action==='rebook-fallback'?'Normal request':
                            pending.booking?.payment_method==='gpay'
                                ?'Approve & simulate payment':'Approve (cash)'))}
                    </button>
                </div>
            </Modal>))}

        {qfSvgText((thanks&&
            <Modal
                id={thanks==='dispute'?'disputeSubmittedModal':
                    thanks==='good'?'reviewThanksGoodModal':
                    'reviewThanksBadModal'}
                busy={false}
                close={()=>setThanks(null)}>
                {thanks==='dispute'?
                    <div className="action-success-wrap" aria-hidden="true">
                        <svg className="action-success-svg" viewBox="0 0 52 52">
                            <circle className="action-success-circle" cx="26" cy="26" r="24" fill="none"/>
                            <path className="action-success-check" fill="none" d="M14 27l7 7 16-16"/>
                        </svg>
                    </div>:
                    <div className="review-face-wrap" aria-hidden="true">
                        <svg className={'review-face-svg '+(
                            thanks==='good'?'review-face-happy':'review-face-sad'
                        )} viewBox="0 0 52 52">
                            <circle className="review-face-circle" cx="26" cy="26" r="24" fill="none"/>
                            <circle className="review-face-eye" cx="18" cy="22" r="2.2"/>
                            <circle className="review-face-eye" cx="34" cy="22" r="2.2"/>
                            <path className="review-face-mouth" fill="none"
                                d={thanks==='good'?'M15 30q11 10 22 0':'M15 36q11 -10 22 0'}/>
                        </svg>
                    </div>}

                <h2 id="bookingActionTitle">
                    {qfSvgText((thanks==='dispute'?'Report Submitted':'Thank You!'))}
                </h2>

                <p>{qfSvgText((thanks==='dispute'
                    ?'Our team will review your report.'
                    :thanks==='good'
                        ?'Thanks for choosing QuickFix — we’re glad you had a great experience!'
                        :'Thank you for your feedback. We will work to improve your experience.'))}</p>

                <button type="button" className="btn bp"
                    onClick={()=>setThanks(null)}>
                    Continue
                </button>
            </Modal>))}
    </div>;
}
