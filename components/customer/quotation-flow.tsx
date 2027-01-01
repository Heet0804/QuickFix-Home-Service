
'use client';
import { qfSvgText } from "@/lib/original-svg-icons";


import {
    useEffect,
    useRef,
    useState,
    type ReactNode
} from 'react';

import {getBrowserClient} from '../../lib/supabase';
import {CONSTANTS} from '../../lib/constants';

import {
    availableBenefits,
    calculateQuote,
    quotationItemRows,
    signedMoney,
    finalAmount,
    money,
    offerBounds,
    validOffer,
    type Benefit
} from './quotation-logic';

export type QuoteAction =
    'accept' |
    'decline' |
    'negotiate' |
    'checkout';

export type ActionQuote = {
    breakdown?:Record<string,unknown>|null;
    id:string;
    request_id:string;
    worker_id:string;
    amount:number;
    agreed_amount:number|null;
    customer_offer?:number|null;
    status:string;
    round:number;
};

type RequestData = {
    id:string;
    user_id:string;
    status:string;
    expires_at:string;
    category:string;
    description_original:string;
    scheduled_date:string;
    scheduled_time:string;
    address:string;
    is_emergency:boolean;
    preferred_worker_id:string|null;
    preference_fee:number|null;
};

type HistoryEvent = {
    id:number;
    sender_role:string;
    action:string;
    amount:number|null;
    round:number;
    created_at:string;
};

type PassData = {
    id:number;
    campaign_id:number;
    emergency_included:boolean;
    visits_remaining:number;
    priority_booking:boolean;
};

type QfLoyaltyPreview={
    key:string;
    loyalty_balance:number;
    loyalty_discount:number;
    remaining_balance:number;
    expected_total_before_loyalty:number;
    final_price:number;
};

type Checkout = {
    platformFee:number;
    convenienceFee:number;
    quote:ActionQuote;
    request:RequestData;
    base:number;
    visitFee:number;
    preference:number;
    subtotal:number;
    passId:number|null;
    balance:number;
    tiers:Benefit[];
};

type PaymentMethod =
    'cash' |
    'gpay' |
    'Service Pass' |
    'QuickCoins';

type Outcome = {
    kind:'success'|'failure'|'uncertain';
    bookingId?:string;
    alreadyBooked?:boolean;
    method:PaymentMethod;
    amount:number;
    details:Record<string,unknown>;
};

type Props = {
    userId:string;
    initialQuote:ActionQuote;
    initialAction:QuoteAction;
    onClose:()=>void;
    onRefresh:()=>void;
    notify:(message:string)=>void;
    onBookings:()=>void;
};

const statuses:Record<string,string> = {
    quoted:'Awaiting your response',
    countered:'Awaiting professional response',
    agreed:'Price agreed',
    accepted:'Booking confirmed',
    declined:'Quotation declined',
    withdrawn:'Quotation withdrawn'
};

const labels:Record<string,string> = {
    initial_quote:'Initial quotation',
    updated_quote:'Updated quotation',
    counter_offer:'Counteroffer',
    revised_quote:'Revised quotation',
    offer_accepted:'Offer accepted',
    offer_declined:'Offer declined',
    quote_withdrawn:'Quotation withdrawn',
    request_cancelled:'Request cancelled',
    booking_confirmed:'Booking confirmed'
};

const dateFormatter = new Intl.DateTimeFormat('en-IN',{
    day:'numeric',
    month:'short',
    hour:'2-digit',
    minute:'2-digit',
    hour12:true,
    timeZone:'Asia/Kolkata'
});

function eventDate(value:string){
    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? 'Invalid Date'
        : dateFormatter.format(date);
}

function errorText(error:unknown){
    if (error instanceof Error) return error.message;

    if (error && typeof error === 'object' && 'message' in error) {
        return String(error.message);
    }

    return 'Please try again.';
}

async function verifyUser(userId:string){
    const result = await getBrowserClient().auth.getUser();

    if (
        result.error ||
        result.data.user?.id !== userId
    ) throw new Error('Your session has changed. Please log in again.');
}

async function ownedQuote(userId:string,quoteId:string){
    await verifyUser(userId);

    const sb = getBrowserClient();

    const [quoteResponse,requestResponse] = await Promise.all([
        sb.from('quotes').select('*').eq('id',quoteId).single(),
        sb.rpc('get_customer_requests')
    ]);

    if (quoteResponse.error) throw quoteResponse.error;
    if (requestResponse.error) throw requestResponse.error;

    const quote = quoteResponse.data as ActionQuote;

    const request = (
        (requestResponse.data || []) as RequestData[]
    ).find(row =>
        row.id === quote.request_id &&
        row.user_id === userId &&
        row.status === 'open' &&
        new Date(row.expires_at).getTime() > Date.now()
    );

    if (!request) {
        throw new Error('This request is no longer open.');
    }

    await verifyUser(userId);

    return {quote,request};
}

async function historyFor(quoteId:string){
    const response = await getBrowserClient()
        .from('quote_negotiation_history')
        .select('id,sender_role,action,amount,round,created_at')
        .eq('quote_id',quoteId)
        .order('id',{ascending:true});

    if (response.error) throw response.error;

    return (response.data || []) as HistoryEvent[];
}

function fixedQuoteCost(q:ActionQuote){
    return quotationItemRows(q,Number(q.amount))
        .filter(([label])=>label==='Labour'||label==='Other')
        .reduce((sum,[,value])=>sum+value,0);
}

function previousOffer(events:HistoryEvent[]){
    const previous = [...events].reverse().find(
        event =>
            event.sender_role === 'customer' &&
            event.action === 'counter_offer' &&
            event.amount !== null
    );

    return Number(previous?.amount ?? 1);
}

async function eligiblePass(
    userId:string,
    request:RequestData
):Promise<number|null>{
    if (Number(request.preference_fee || 0) > 0) return null;

    const sb = getBrowserClient();

    const response = await sb.from('user_passes')
        .select('*')
        .eq('user_id',userId)
        .eq('status','active')
        .gt('visits_remaining',0)
        .gt('expiry_date',new Date().toISOString())
        .order('expiry_date',{ascending:true});

    if (response.error) throw response.error;

    const passes = (response.data || []) as PassData[];

    if (!passes.length) return null;

    const campaignResponse = await sb.from('campaigns')
        .select('id,service')
        .in('id',[...new Set(passes.map(pass => pass.campaign_id))]);

    if (campaignResponse.error) throw campaignResponse.error;

    const campaigns = new Map<number,string>(
        ((campaignResponse.data || []) as {
            id:number;
            service:string;
        }[]).map(campaign => [
            campaign.id,
            campaign.service
        ])
    );

    for (const pass of passes) {
        if (
            String(campaigns.get(pass.campaign_id) || '').toLowerCase() !==
            request.category.toLowerCase()
        ) continue;

        if (request.is_emergency && !pass.emergency_included) {
            continue;
        }

        const reservations = await sb.from('bookings')
            .select('id',{count:'exact',head:true})
            .eq('user_id',userId)
            .eq('pass_id',pass.id)
            .not('status','in','("Cancelled","Rejected")')
            .eq('pass_consumed',false)
            .eq('pass_visit_consumed',false);

        if (reservations.error) throw reservations.error;

        if (
            Number(reservations.count || 0) <
            Number(pass.visits_remaining)
        ) return pass.id;
    }

    return null;
}

async function prepareCheckout(
    userId:string,
    quoteId:string
):Promise<Checkout>{
    const {quote,request} = await ownedQuote(userId,quoteId);

    if (
        quote.status !== 'agreed' ||
        !Number.isSafeInteger(Number(quote.agreed_amount)) ||
        Number(quote.agreed_amount) <= 0
    ) throw new Error('This quotation is unavailable for checkout.');

    const sb = getBrowserClient();

    const multiplier=1;

    const pricing = calculateQuote(
        Number(quote.agreed_amount),
        request.is_emergency,
        multiplier,
        Number(request.preference_fee || 0),
        0
    );

    const passId = await eligiblePass(userId,request);

    let balance = 0;

    if (passId === null) {
        const wallet = await sb.from('users')
            .select('quickcoins_balance')
            .eq('id',userId)
            .single();

        if (wallet.error) throw wallet.error;

        balance = Number(wallet.data?.quickcoins_balance || 0);
    }

    await verifyUser(userId);

    return {
        quote,
        request,
        ...pricing,
        passId,
        balance,
        tiers:passId === null
            ? availableBenefits(balance,pricing.base)
            : []
    };
}

function Popup({
    title,
    message,
    acceptText,
    cancelText = 'Cancel',
    onAccept,
    onCancel,
    busy = false,
    checkout = false
}:{
    title:string;
    message:string;
    acceptText:string;
    cancelText?:string;
    onAccept:()=>void;
    onCancel:()=>void;
    busy?:boolean;
    checkout?:boolean;
}){
    const ref = useRef<HTMLDivElement>(null);

    useEffect(()=>{
        const previous = document.activeElement;

        ref.current?.querySelector<HTMLButtonElement>(
            '.qfd-ok'
        )?.focus();

        return ()=>{
            if (
                previous instanceof HTMLElement &&
                previous.isConnected
            ) previous.focus();
        };
    },[]);

    return <div
        ref={ref}
        className={'qfd-bg'+(
            checkout?' qfd-checkout-payment':''
        )}
        style={{display:'flex'}}
        onClick={event=>{
            if (
                event.target === event.currentTarget &&
                !busy
            ) onCancel();
        }}
        onKeyDown={event=>{
            if (event.key === 'Escape' && !busy) {
                event.preventDefault();
                onCancel();
            }

            if (event.key === 'Tab') {
                const buttons = Array.from(
                    event.currentTarget.querySelectorAll<HTMLButtonElement>(
                        'button:not(:disabled)'
                    )
                );

                const index = buttons.findIndex(
                    button => button === document.activeElement
                );

                if (buttons.length) {
                    event.preventDefault();

                    buttons[
                        (index + (event.shiftKey?-1:1) +
                            buttons.length) % buttons.length
                    ]?.focus();
                }
            }
        }}
    >
        <div
            className="qfd"
            role="dialog"
            aria-modal="true"
            aria-labelledby="qfdTitle"
            aria-describedby="qfdMsg"
        >
            <div className="qfd-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="8.5"/>
                    <path d="M9.7 9.5a2.4 2.4 0 1 1 3.4 2.2c-.7.4-1.1.9-1.1 1.6M12 16.5v.01"/>
                </svg>
            </div>

            <h3 id="qfdTitle">{qfSvgText((title))}</h3>
            <p id="qfdMsg" className={title==='Checkout Summary'?'qf-checkout-lines':undefined}>
                {title==='Checkout Summary'?message.split('\n').map((line,i)=>{
                    const at=line.indexOf(':');
                    const label=at<0?line:line.slice(0,at),value=at<0?'':line.slice(at+1).trim();
                    const cls=/^(Quotation|(?:Net|Total) payable)$/.test(label)?'qf-quote-heading':/^(Labour|Parts & material|Other|Negotiation discount)$/.test(label)?'qf-checkout-item':/^(Platform fee|Convenience fee)$/.test(label)?'qf-quote-fee':'';
                    return <span key={i} className={cls}><span>{label}</span><span>{value}</span></span>;
                }):qfSvgText(message)}
            </p>

            <div className="qfd-acts">
                <button
                    type="button"
                    className="qfd-btn qfd-cancel"
                    disabled={busy}
                    onClick={onCancel}
                >{qfSvgText((cancelText))}</button>

                <button
                    type="button"
                    className="qfd-btn qfd-ok"
                    disabled={busy}
                    onClick={onAccept}
                >{qfSvgText((busy?'Please wait…':acceptText))}</button>
            </div>
        </div>
    </div>;
}

function Overlay({
    id,
    children,
    close,
    busy,
    label
}:{
    id:string;
    children:ReactNode;
    close:()=>void;
    busy:boolean;
    label:string;
}){
    const ref = useRef<HTMLDivElement>(null);

    useEffect(()=>{
        const previous = document.activeElement;

        ref.current?.querySelector<HTMLElement>(
            'button:not(:disabled),input:not(:disabled)'
        )?.focus();

        return ()=>{
            if (
                previous instanceof HTMLElement &&
                previous.isConnected
            ) previous.focus();
        };
    },[]);

    return <div
        ref={ref}
        id={id}
        className="overlay on"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onKeyDown={event=>{
            if (event.key === 'Escape' && !busy) {
                event.preventDefault();
                close();
            }

            if (event.key === 'Tab') {
                const items = Array.from(
                    event.currentTarget.querySelectorAll<HTMLElement>(
                        'button:not(:disabled),input:not(:disabled)'
                    )
                ).filter(item=>item.getClientRects().length>0);

                if (!items.length) return;

                const index = items.findIndex(
                    item=>item===document.activeElement
                );

                if (
                    index<0 ||
                    (!event.shiftKey && index===items.length-1) ||
                    (event.shiftKey && index===0)
                ){
                    event.preventDefault();

                    items[event.shiftKey?items.length-1:0]?.focus();
                }
            }
        }}
    >
        {qfSvgText((children))}
    </div>;
}

type QrConstructor = {
    new (
        element:HTMLElement,
        options:{
            text:string;
            width:number;
            height:number;
            colorDark:string;
            colorLight:string;
            correctLevel:number;
        }
    ):unknown;
    CorrectLevel:{M:number};
};

let qrLoading:Promise<void>|null = null;

function qrLibrary(){
    const provider = window as Window & {
        QRCode?:QrConstructor;
    };

    if (provider.QRCode) return Promise.resolve();

    if (!qrLoading) {
        qrLoading = new Promise<void>((resolve,reject)=>{
            const script = document.createElement('script');

            script.src =
                'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';

            script.crossOrigin = 'anonymous';

            script.onload = ()=>resolve();

            script.onerror = ()=>{
                script.remove();
                qrLoading = null;
                reject(new Error('QR unavailable'));
            };

            document.head.appendChild(script);
        });
    }

    return qrLoading;
}

export function DemoQR({amount,pass=false}:{amount:number;pass?:boolean}){
    const ref = useRef<HTMLDivElement>(null);

    useEffect(()=>{
        let alive = true;

        async function render(){
            try {
                await qrLibrary();

                const provider = window as Window & {
                    QRCode?:QrConstructor;
                };

                if (
                    !alive ||
                    !ref.current ||
                    !provider.QRCode
                ) return;

                ref.current.replaceChildren();

                new provider.QRCode(ref.current,{
                    text:'QuickFix simulated payment. '+(pass?'Service Pass':'Service Booking')+'. No money is payable.',
                    width:pass?190:150,
                    height:pass?190:150,
                    colorDark:'#1a1a1a',
                    colorLight:'#fff',
                    correctLevel:provider.QRCode.CorrectLevel.M
                });
            }catch {
                // Existing text-only fallback.
            }
        }

        void render();

        return ()=>{alive=false;};
    },[]);

    return <div
        id={pass?"payQrCont":"qrCont"}
        style={{
            display:'flex',
            flexDirection:'column',
            alignItems:'center',
            minHeight:pass?210:200,
            justifyContent:'center'
        }}
    >
        <div ref={ref}>SIMULATED PAYMENT</div>
        <div className="qramt">{qfSvgText((pass?"₹":""))}{qfSvgText((amount))}{pass?'':'rs'}</div>
        <div className="qrnote">
            Simulation only - do not scan or send money.
        </div>
    </div>;
}

export default function QuotationFlow({
    userId,
    initialQuote,
    initialAction,
    onClose,
    onRefresh,
    notify,
    onBookings
}:Props){
    const [phase,setPhase] = useState<
        'negotiation'|'accept'|'decline'|
        'preparing'|'benefits'|'summary'|'payment'|'result'
    >(
        initialAction==='checkout'?'preparing':
            initialAction==='negotiate'?'negotiation':
            initialAction
    );

    const [quote,setQuote] = useState(initialQuote);
    const [events,setEvents] = useState<HistoryEvent[]>([]);
    const [offer,setOffer] = useState('');
    const [loaded,setLoaded] = useState(false);
    const [error,setError] = useState('');
    const [busy,setBusy] = useState(false);

    const [checkout,setCheckout] = useState<Checkout|null>(null);
    const [tierIndex,setTierIndex] = useState(0);
    const [benefit,setBenefit] = useState<Benefit|null>(null);

    const [loyaltyPreview,setLoyaltyPreview]=useState<QfLoyaltyPreview|null>(null);
    const [loyaltyError,setLoyaltyError]=useState('');
    const [loyaltyRetry,setLoyaltyRetry]=useState(0);

    const loyaltyKey=checkout
        ?`${checkout.quote.id}:${checkout.passId??'none'}:${benefit?.coins??0}`
        :'';

    const currentLoyalty=loyaltyPreview?.key===loyaltyKey
        ?loyaltyPreview:null;

    useEffect(()=>{
        if(phase!=='summary'||!checkout)return;

        let active=true;

        const selectedCheckout=checkout;
        const selectedBenefit=benefit;

        setLoyaltyPreview(null);
        setLoyaltyError('');

        async function preview(){
            try{
                await verifyUser(userId);

                const {data,error}=await getBrowserClient()
                    .rpc('qf_loyalty_preview_v2',{
                        p_quote_id:selectedCheckout.quote.id,
                        p_pass_id:selectedCheckout.passId,
                        p_coins_redeemed:selectedBenefit?.coins??0
                    });

                if(error)throw error;

                if(data?.success!==true||
                    Number(data.pricing_version)!==2||
                    Number(data.platform_fee)!==selectedCheckout.platformFee||
                    Number(data.convenience_fee)!==selectedCheckout.convenienceFee
                ){
                    throw new Error('Unable to verify checkout pricing.');
                }

                const expected=Number(data.expected_total_before_loyalty);
                const discount=Number(data.loyalty_discount);
                const finalPrice=Number(data.final_price);

                const localTotal=finalAmount(
                    selectedCheckout.base,
                    selectedCheckout.preference,
                    selectedBenefit,
                    selectedCheckout.passId
                );

                if(
                    !Number.isSafeInteger(expected)||
                    !Number.isSafeInteger(discount)||
                    !Number.isSafeInteger(finalPrice)||
                    discount<0||
                    finalPrice<0||
                    expected!==localTotal||
                    finalPrice!==expected-discount
                ){
                    throw new Error('Checkout pricing changed. Please reopen checkout.');
                }

                await verifyUser(userId);

                if(active)setLoyaltyPreview({
                    key:loyaltyKey,
                    loyalty_balance:Number(data.loyalty_balance||0),
                    loyalty_discount:discount,
                    remaining_balance:Number(data.remaining_balance||0),
                    expected_total_before_loyalty:expected,
                    final_price:finalPrice
                });

            }catch(e){
                if(active)setLoyaltyError(errorText(e));
            }
        }

        void preview();

        return()=>{active=false;};

    },[phase,checkout,benefit,loyaltyKey,loyaltyRetry,userId]);

    const [method,setMethod] = useState<'cash'|'gpay'>('cash');
    const [seconds,setSeconds] = useState(
        CONSTANTS.QR_PAYMENT_EXPIRY_SECONDS
    );
    const [paid,setPaid] = useState(false);

    const [outcome,setOutcome] = useState<Outcome|null>(null);
    const [showBookingConfirmation,setShowBookingConfirmation]=useState(false);

    useEffect(()=>{
        if(!showBookingConfirmation)return;

        if(outcome?.kind==='success'&&outcome.bookingId){
            window.dispatchEvent(new CustomEvent('qf:booking-confirmed',{
                detail:{bookingId:outcome.bookingId,userId}
            }));
        }

        const delay=matchMedia('(prefers-reduced-motion: reduce)').matches?350:2350;

        const timer=window.setTimeout(
            ()=>setShowBookingConfirmation(false),delay
        );

        return ()=>window.clearTimeout(timer);
    },[showBookingConfirmation,outcome,userId]);

    const inFlight = useRef(false);
    const alive = useRef(false);
    const quoteRef = useRef(initialQuote);
    const historyRef = useRef<HTMLDivElement>(null);

    useEffect(()=>{
        alive.current=true;

        return ()=>{alive.current=false;};
    },[]);

    function close(){
        if (!inFlight.current) onClose();
    }

    function beginCheckout(){
        setLoyaltyPreview(null);
        setLoyaltyError('');
        setError('');
        setCheckout(null);
        setBenefit(null);
        setTierIndex(0);
        setPhase('preparing');
    }

    useEffect(()=>{
        if (phase!=='negotiation') return;

        let active = true;
        let loading = false;

        async function refresh(){
            if (loading || !active) return;

            loading=true;

            try {
                const current = await ownedQuote(
                    userId,initialQuote.id
                );

                const history = await historyFor(initialQuote.id);

                await verifyUser(userId);

                if (!active) return;

                quoteRef.current=current.quote;
                setQuote(current.quote);
                setEvents(history);
                setLoaded(true);
                setError('');
            }catch (exception) {
                if (active) {
                    setError(errorText(exception));
                    setLoaded(false);
                }
            }finally {
                loading=false;
            }
        }

        void refresh();

        const sb = getBrowserClient();

        const channel = sb.channel(
            'customer-negotiation-ui-'+initialQuote.id+'-'+Date.now()
        ).on('postgres_changes',{
            event:'*',
            schema:'public',
            table:'quotes',
            filter:'id=eq.'+initialQuote.id
        },()=>void refresh()).on('postgres_changes',{
            event:'INSERT',
            schema:'public',
            table:'quote_negotiation_history',
            filter:'quote_id=eq.'+initialQuote.id
        },()=>void refresh()).subscribe();

        const timer = setInterval(()=>void refresh(),5000);

        return ()=>{
            active=false;
            clearInterval(timer);
            void sb.removeChannel(channel);
        };
    },[phase,userId,initialQuote.id]);

    useEffect(()=>{
        const element=historyRef.current;

        if (element) element.scrollTop=element.scrollHeight;
    },[events]);

    useEffect(()=>{
        if (phase!=='preparing') return;

        let active=true;

        void prepareCheckout(userId,initialQuote.id)
            .then(result=>{
                if (!active) return;

                setCheckout(result);
                setBenefit(null);

                setPhase(
                    result.tiers.length>0
                        ? 'benefits'
                        : 'summary'
                );
            })
            .catch(exception=>{
                if (active) setError(errorText(exception));
            });

        return ()=>{active=false;};
    },[phase,userId,initialQuote.id]);

    async function mutate(
        action:'accept'|'decline'|'counter'
    ){
        if (inFlight.current) return;

        if (
            action!=='decline' &&
            quoteRef.current.status!=='quoted'
        ){
            notify('This quotation is no longer available.');
            return;
        }

        inFlight.current=true;
        setBusy(true);
        setError('');

        try {
            const current=await ownedQuote(
                userId,initialQuote.id
            );

            const expected=Number(quoteRef.current.amount);

            if (action!=='decline' && (
                current.quote.status!=='quoted' ||
                Number(current.quote.amount)!==expected
            )){
                throw new Error('The quotation changed. Review the latest price.');
            }

            if (action==='decline' && ![
                'quoted','countered','agreed'
            ].includes(current.quote.status)){
                throw new Error('Quotation no longer available.');
            }

            const sb=getBrowserClient();

            let response;

            if (action==='accept') {
                response=await sb.rpc('accept_quote',{
                    p_quote_id:initialQuote.id,
                    p_expected_amount:expected
                });
            }else if (action==='decline') {
                response=await sb.rpc('customer_decline_quote',{
                    p_quote_id:initialQuote.id
                });
            }else{
                const latestHistory=await historyFor(initialQuote.id);

                const value=Number(offer);

                if (!validOffer(
                    value,
                    expected,
                    Number(current.quote.round),
                    Math.max(previousOffer(latestHistory),fixedQuoteCost(current.quote))
                )) throw new Error('Enter an offer within the permitted range.');

                await verifyUser(userId);

                response=await sb.rpc('counter_quote',{
                    p_quote_id:initialQuote.id,
                    p_offer:value,
                    p_expected_amount:expected
                });
            }

            if (response.error) throw response.error;

            if (response.data?.success!==true) {
                throw new Error(
                    response.data?.error || 'Quotation action failed.'
                );
            }

            await verifyUser(userId);

            if (!alive.current) return;

            notify(
                action==='accept'
                    ? '✅ Price agreed! Complete checkout to confirm your booking.'
                    : action==='decline'
                        ? '✅ Quotation declined.'
                        : '✅ Counter offer sent successfully!'
            );

            setOffer('');
            onRefresh();

            if (action==='decline') onClose();
            else setPhase('negotiation');
        }catch(exception){
            if (alive.current) {
                setError(errorText(exception));
                notify('⚠️ '+errorText(exception));
                onRefresh();
            }
        }finally{
            inFlight.current=false;

            if (alive.current) setBusy(false);
        }
    }

    async function confirmBooking(payment:PaymentMethod){
        if (!checkout || !currentLoyalty || inFlight.current) return;

        inFlight.current=true;
        setBusy(true);

        const payable=currentLoyalty?.final_price??finalAmount(
            checkout.base,
            checkout.preference,
            benefit,
            checkout.passId
        );

        let outcomeData:Outcome;

        try {
            await verifyUser(userId);

            if (!alive.current) return;

            const response=await getBrowserClient()
                .rpc('qf_confirm_quote_booking_loyalty_v2',{
                    p_quote_id:checkout.quote.id,
                    p_expected_amount:Number(
                        checkout.quote.agreed_amount
                    ),
                    p_payment_method:payment==='QuickCoins'&&payable===0?'cash':payment,
                    p_expected_total:currentLoyalty.expected_total_before_loyalty,
                    p_pass_id:checkout.passId,
                    p_coins_redeemed:benefit?.coins ?? 0,
                    p_expected_loyalty:currentLoyalty.loyalty_discount
                });

            if (response.error) throw response.error;

            const result=response.data;

            if (result?.success===true) {
                const candidate=result.booking;

                const booking=(
                    candidate &&
                    candidate.user_id===userId &&
                    String(candidate.id)===String(result.booking_id)
                ) ? candidate : {};

                outcomeData={
                    kind:'success',
                    bookingId:String(result.booking_id||''),
                    alreadyBooked:result.already_booked===true,
                    method:payment,
                    amount:payable,
                    details:{
                        ...booking,
                        final_price:
                            result.final_price ?? booking.price,
                        agreed_amount:result.agreed_amount,
                        base_price:result.base_price,
                        pass_used:result.pass_used ?? booking.pass_used,
                        discount_amount:
                            result.discount_amount ??
                            booking.discount_amount
                    }
                };
            }else{
                outcomeData={
                    kind:result?.success===false
                        ? 'failure'
                        : 'uncertain',
                    amount:payable,
                    method:payment,
                    details:{}
                };
            }

            await verifyUser(userId);

            if (!alive.current) return;

            setShowBookingConfirmation(
                outcomeData.kind==='success'&&
                Boolean(outcomeData.bookingId)&&
                !outcomeData.alreadyBooked&&
                ['cash','gpay'].includes(String(outcomeData.method).toLowerCase())
            );

            setOutcome(outcomeData);
            setPhase('result');
            onRefresh();
        }catch(exception){
            if (!alive.current) return;

            if(errorText(exception).includes('Loyalty discount has changed')){
                setPaid(false);
                setLoyaltyPreview(null);
                setLoyaltyError('');
                setLoyaltyRetry(v=>v+1);
                setPhase('summary');
                notify('Loyalty balance changed. Review your updated checkout total.');
                return;
            }

            setError(errorText(exception));

            setOutcome({
                kind:'uncertain',
                amount:payable,
                method:payment,
                details:{}
            });

            setPhase('result');
            onRefresh();
        }finally{
            inFlight.current=false;

            if (alive.current) setBusy(false);
        }
    }

    const confirmRef=useRef(confirmBooking);
    confirmRef.current=confirmBooking;

    useEffect(()=>{
        if (phase!=='payment' || method!=='gpay' || !paid) return;

        const start=Date.now();

        const tick=setInterval(()=>{
            const elapsed=Math.floor((Date.now()-start)/1000);

            setSeconds(Math.max(
                0,
                CONSTANTS.QR_PAYMENT_EXPIRY_SECONDS-elapsed
            ));
        },1000);

        let secondTimer:ReturnType<typeof setTimeout>|null=null;

        const firstTimer=setTimeout(()=>{
            setPaid(true);

            secondTimer=setTimeout(
                ()=>void confirmRef.current('gpay'),
                CONSTANTS.GPAY_CONFIRM_REDIRECT_DELAY_MS
            );
        },CONSTANTS.DEMO_BOOKING_PAYMENT_DELAY_MS);

        return ()=>{
            clearInterval(tick);
            clearTimeout(firstTimer);

            if (secondTimer) clearTimeout(secondTimer);
        };
    },[phase,method]);

    function choosePayment(next:'cash'|'gpay'){
        if (inFlight.current || paid) return;

        setSeconds(CONSTANTS.QR_PAYMENT_EXPIRY_SECONDS);
        setMethod(next);
        setPaid(false);
    }

    if (phase==='accept' || phase==='decline') {
        return <Popup
            title={
                phase==='accept'
                    ? 'Accept Quotation'
                    : 'Decline Quotation'
            }
            message={
                (phase==='accept'
                    ? 'Accept '+money(Number(quote.amount))+
                        ' as the base service price? Your booking will only be confirmed after checkout.'
                    : 'Decline this professional’s quotation? Other quotations for this request will remain unaffected.'
                )+(error?'\n'+error:'')
            }
            acceptText={phase==='accept'?'Accept Quote':'Decline'}
            onAccept={()=>void mutate(phase)}
            onCancel={close}
            busy={busy}
        />;
    }

    if (phase==='negotiation') {
        const bounds=offerBounds(
            Number(quote.amount),
            Number(quote.round),
            Math.max(previousOffer(events),fixedQuoteCost(quote))
        );

        return <Overlay
            id="customerNegotiationModal"
            close={close}
            busy={busy}
            label="Price negotiation"
        >
            <div className="modal qf-static-width-max-width negotiation-chat">
                <div className="qf-static-display-align-items-4">
                    <div className="qf-static-width-height-3">
                        <svg className="qf-svg-icon" viewBox="0 0 24 24"
                            width="1em" height="1em" fill="none"
                            stroke="currentColor" strokeWidth="1.8"
                            strokeLinecap="round" strokeLinejoin="round"
                            aria-hidden="true">
                            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
                        </svg>
                    </div>

                    <div className="qf-static-flex-min-width">
                        <h2 id="negotiationWorkerName"
                            className="qf-static-margin-font-size">
                            Professional
                        </h2>

                        <div id="negotiationWorkerSkill"
                            className="qf-static-font-size-color-17">
                            Price negotiation
                        </div>
                    </div>

                    <button type="button"
                        className="qf-static-background-border"
                        aria-label="Close negotiation"
                        disabled={busy}
                        onClick={close}>✕</button>
                </div>

                <div className="qf-static-display-justify-content-2">
                    <div>
                        <div className="qf-static-font-size-color-18">
                            Current base price
                        </div>

                        <strong id="negotiationCurrentAmount"
                            className="qf-static-font-size-color-19">
                            {qfSvgText((money(Number(
                                quote.agreed_amount ?? quote.amount
                            ))))}
                        </strong>
                    </div>

                    <div className="qf-static-text-align">
                        <div id="negotiationRound"
                            className="qf-static-font-size-font-weight-7">
                            Round {qfSvgText((quote.round))} / 3
                        </div>

                        <div id="negotiationStatus"
                            className="qf-static-font-size-color-18">
                            {qfSvgText((statuses[quote.status] ?? quote.status))}
                        </div>
                    </div>
                </div>

                <div id="customerNegotiationHistory"
                    className="qf-static-display-flex-direction-2"
                    role="log" aria-live="polite" ref={historyRef}>

                    {qfSvgText((error?<p role="alert">{qfSvgText((error))}</p>:
                        !loaded?<div className="negotiation-loading">{qfSvgText("⏳ Loading negotiation history...")}</div>:!events.length?
                        <div className="negotiation-empty">
                            No negotiation history yet.
                        </div>:<>
                            <div className="negotiation-start">
                                Negotiation started
                            </div>

                            {qfSvgText((events.map((event,index)=>{
                                const isCustomer=
                                    event.sender_role==='customer';

                                const isSystem=
                                    event.sender_role==='system';

                                const accepted=[
                                    'offer_accepted','booking_confirmed'
                                ].includes(event.action);

                                const role=isSystem
                                    ?'system':isCustomer?'own':'other';

                                return <div key={event.id}
                                    className={
                                        'negotiation-message negotiation-message-'+role
                                    }>
                                    <div className={
                                        'negotiation-bubble'+
                                        (index===events.length-1
                                            ?' negotiation-latest':'')+
                                        (accepted
                                            ?' negotiation-success':'')
                                    }>
                                        <div className="negotiation-message-heading">
                                            <strong className="negotiation-sender">
                                                {qfSvgText((isCustomer?'You':
                                                    isSystem?'QuickFix':'Professional'))}
                                            </strong>

                                            <span className="negotiation-message-action">
                                                {qfSvgText((' · '+(accepted?'✓ ':'')+
                                                    (labels[event.action]??event.action)))}
                                            </span>
                                        </div>

                                        <div className="negotiation-message-detail">
                                            {qfSvgText((event.amount!==null&&
                                                <strong className="negotiation-message-amount">
                                                    {qfSvgText((money(Number(event.amount))))}
                                                </strong>))}

                                            <span className="negotiation-message-time">
                                                {qfSvgText((eventDate(event.created_at)))}
                                            </span>
                                        </div>
                                    </div>
                                </div>;
                            })))}
                        </>))}
                </div>

                <div id="customerNegotiationActions"
                    className="qf-static-border-top-padding-top">

                    {qfSvgText((loaded&&quote.status==='quoted'&&
                        <div className="customer-negotiation-response">
                            {qfSvgText((bounds.allowed?
                                <form
                                    className="negotiation-counter-form"
                                    onSubmit={event=>{
                                        event.preventDefault();
                                        void mutate('counter');
                                    }}>
                                    <div className="fg">
                                        <label className="flabel"
                                            htmlFor="customerCounterAmount">
                                            Your counteroffer (₹)
                                        </label>

                                        <input
                                            type="number"
                                            id="customerCounterAmount"
                                            className="finput negotiation-counter-input"
                                            min={bounds.min}
                                            max={bounds.max}
                                            step={1}
                                            required
                                            disabled={busy}
                                            placeholder="Enter your offer"
                                            value={offer}
                                            onChange={event=>
                                                setOffer(event.currentTarget.value)}
                                            aria-describedby="customerCounterRange"
                                        />

                                        <p id="customerCounterRange"
                                            className="negotiation-limit">
                                            Allowed offer: {qfSvgText((money(bounds.min)))}
                                            {qfSvgText((' – '+money(bounds.max)))}
                                        </p>
                                    </div>

                                    <button type="submit"
                                        className="btn bp negotiation-send-btn"
                                        disabled={busy}>
                                        Send offer ➜
                                    </button>
                                </form>:
                                <p className="negotiation-limit">
                                    {qfSvgText((quote.round>=3
                                        ?'Negotiation limit reached.'
                                        :'No lower counter offer is available.'))}
                                </p>))}

                            <div className="negotiation-decision-row">
                                <button type="button"
                                    className="btn bp negotiation-accept-btn"
                                    disabled={busy}
                                    onClick={()=>setPhase('accept')}>
                                    ✓ Accept {qfSvgText((money(Number(quote.amount))))}
                                </button>

                                <button type="button"
                                    className="btn negotiation-decline-btn"
                                    disabled={busy}
                                    onClick={()=>setPhase('decline')}>
                                    ✕ Decline Quotation
                                </button>
                            </div>
                        </div>))}

                    {qfSvgText((loaded&&quote.status==='countered'&&<>
                        <div className="negotiation-waiting">
                            <strong>{qfSvgText("⏳ Waiting for professional's response")}</strong>

                            <p>Your counter offer: {qfSvgText((money(
                                Number(quote.customer_offer)
                            )))}</p>

                            <p>{qfSvgText((quote.round>=3
                                ?'Final round — The professional must accept or decline your offer.'
                                :'The professional can accept, decline or revise the offer.'))}</p>
                        </div>

                        <button type="button"
                            className="btn negotiation-decline-btn"
                            disabled={busy}
                            onClick={()=>setPhase('decline')}>
                            ✕ Decline Quotation
                        </button>
                    </>))}

                    {qfSvgText((loaded&&quote.status==='agreed'&&<>
                        <div className="negotiation-agreed">
                            <strong>✓ Price agreed</strong>
                            <p>Agreed quotation: {qfSvgText((money(
                                Number(quote.agreed_amount)
                            )))}</p>

                            <p>Complete checkout to confirm your booking.</p>

                            <button type="button"
                                className="btn bp quotation-checkout-btn"
                                onClick={beginCheckout}>
                                Proceed to Checkout
                            </button>
                        </div>

                        <button type="button"
                            className="btn negotiation-decline-btn"
                            onClick={()=>setPhase('decline')}>
                            ✕ Decline Quotation
                        </button>
                    </>))}

                    {qfSvgText((loaded&&!['quoted','countered','agreed']
                        .includes(quote.status)&&
                        <p className="negotiation-closed">
                            This negotiation is no longer active.
                        </p>))}
                </div>

                <div className="qf-static-font-size-color-20">{qfSvgText("🔒 Private negotiation between you and this professional. All offers represent the professional quotation before separately displayed fees and benefits.")}</div>
            </div>
        </Overlay>;
    }

    if (phase==='preparing') {
        return <Popup
            title="Preparing Checkout"
            message={error||'Checking quotation and eligible benefits…'}
            acceptText="Close"
            cancelText="Cancel"
            onAccept={close}
            onCancel={close}
        />;
    }

    if (!checkout) return null;

    const payable=currentLoyalty?.final_price??finalAmount(
        checkout.base,
        checkout.preference,
        benefit,
        checkout.passId
    );

    if (phase==='benefits') {
        const tier=checkout.tiers[tierIndex];

        if (!tier) return null;

        return <Popup
            title="Redeem QuickCoins"
            message={
                'Available QuickCoins: '+checkout.balance+
                '\nRedeem '+tier.coins+' coins for '+
                money(tier.discount)+' off?'+
                '\nAmount after redemption: '+
                money(checkout.subtotal-tier.discount)
            }
            acceptText={'Redeem '+tier.coins+' Coins'}
            onAccept={()=>{
                setBenefit(tier);
                setPhase('summary');
            }}
            onCancel={()=>{
                if (tierIndex+1<checkout.tiers.length) {
                    setTierIndex(value=>value+1);
                }else setPhase('summary');
            }}
        />;
    }

    if (phase==='summary') {
        if(!currentLoyalty){
            return <Popup
                title="Checkout Summary"
                message={loyaltyError||'Checking eligible loyalty discount...'}
                acceptText={loyaltyError?'Retry':'Close'}
                onAccept={()=>{
                    if(loyaltyError)setLoyaltyRetry(v=>v+1);
                    else close();
                }}
                onCancel={close}
            />;
        }
        const lines=[
            'Professional: '+(
                checkout.request.preferred_worker_id
                    ?'Preferred Professional':'Selected Professional'
            ),
            'Quotation: '+money(Number(
                checkout.quote.agreed_amount
            ))
        ];

        for(const [label,value] of quotationItemRows(
            checkout.quote,
            Number(checkout.quote.agreed_amount)
        )){
            lines.push(label+': '+signedMoney(value));
        }

        lines.push(
            'Platform fee: '+money(checkout.platformFee),
            'Convenience fee: '+money(checkout.convenienceFee)
        );

        if (checkout.preference>0) {
            lines.push(
                'Preferred professional fee: '+money(checkout.preference)
            );
        }

        if (checkout.passId!==null) {
            lines.push('QuickPass: Full booking coverage');
        }else if (benefit) {
            lines.push(
                'QuickCoins redeemed: '+benefit.coins,
                'QuickCoins discount: −'+money(benefit.discount)
            );
        }

        if(currentLoyalty.loyalty_discount>0){
            lines.push(
                'Loyalty Discount: -'+money(currentLoyalty.loyalty_discount),
                'Remaining loyalty balance: '+money(currentLoyalty.remaining_balance)
            );
        }

        lines.push('Net payable: '+money(payable));

        return <Popup
            title="Checkout Summary"
            message={lines.join('\n')}
            checkout={payable>0}
            acceptText={
                payable===0?'Confirm Booking':'Continue to Payment'
            }
            onAccept={()=>{
                if (payable===0) {
                    void confirmBooking(
                        checkout.passId!==null
                            ?'Service Pass':'QuickCoins'
                    );
                }else{
                    setMethod('cash');
                    setPaid(false);
                    setPhase('payment');
                }
            }}
            onCancel={close}
            busy={busy}
        />;
    }

    if (phase==='payment') {
        return <Overlay
            id="payModal"
            close={close}
            busy={busy||paid}
            label="Choose Payment"
        >
            <div className="modal" style={{maxWidth:460}}>
                <div className="mico" style={{background:'#e8f4ef'}}>
                    <svg className="ic" aria-hidden="true">
                        <use href="#i-coin"/>
                    </svg>
                </div>

                <h2>Choose Payment</h2>
                <p>How would you like to pay for this service?</p>

                <div className="demo-note">
                    <span className="dn-ico" aria-hidden="true">{qfSvgText("🧪")}</span>
                    <span>
                        <strong>Simulated payment — no money charged.</strong>
                        {qfSvgText((' Nothing is charged. Payment is simulated and confirms automatically.'))}
                    </span>
                </div>

                <div className="payopts">
                    <button type="button" id="pGpay"
                        className={'payopt'+(method==='gpay'?' sel':'')}
                        aria-pressed={method==='gpay'}
                        disabled={busy||paid}
                        onClick={()=>choosePayment('gpay')}>
                        <span className="poi" aria-hidden="true"><svg className="qf-svg-icon" data-qf-icon="phonepay" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M8 2H2v6M16 2h6v6M2 16v6h6M22 16v6h-6"/><rect x="5.5" y="5.5" width="5" height="5" rx="0.5"/><rect x="13.5" y="5.5" width="5" height="5" rx="0.5"/><rect x="5.5" y="13.5" width="5" height="5" rx="0.5"/><path d="M13.5 13.5H16v2.5h2.5v2.5h-5M18.5 13.5v.5"/></svg><span data-qf-raw-icon="" hidden aria-hidden="true">&#128241;</span></span>
                        <span className="pol">Google Pay</span>
                        <span className="pos">Simulate payment</span>
                    </button>

                    <button type="button" id="pCash"
                        className={'payopt'+(method==='cash'?' sel':'')}
                        aria-pressed={method==='cash'}
                        disabled={busy||paid}
                        onClick={()=>choosePayment('cash')}>
                        <span className="poi" aria-hidden="true">{qfSvgText("💵")}</span>
                        <span className="pol">Cash</span>
                        <span className="pos">Simulate cash on arrival</span>
                    </button>
                </div>

                {qfSvgText((method==='gpay'&&paid?<div id="gpaySection">
                    <div className="qrwrap">
                        <DemoQR amount={payable}/>

                        <div className="qrexpiry" id="qrExpiry">
                            Payment session expires in{qfSvgText((' '))}
                            <span id="qrCountdown">
                                {qfSvgText((Math.floor(seconds/60)))}:
                                {qfSvgText((String(seconds%60).padStart(2,'0')))}
                            </span>
                        </div>
                    </div>

                    <div id="gpayOk"
                        className={'gpayok'+(paid?' on':'')}>
                        <div className="goi">✓</div>
                        <h3>Payment Confirmed!</h3>
                        <p>Finding your nearest professional now…</p>
                    </div>
                </div>:<div id="cashSection">
                    <div style={{
                        background:'var(--surface2)',
                        borderRadius:'var(--radius-sm)',
                        padding:'1rem',
                        marginBottom:'1rem',
                        textAlign:'left',
                        border:'1px solid var(--border)'
                    }}>
                        <div style={{
                            fontSize:'.82rem',
                            color:'var(--text2)',
                            lineHeight:1.6
                        }}>
                            {method==='gpay'?'GPay amount (pay after work):':'Simulated cash amount:'}{qfSvgText((' '))}
                            <strong id="cashAmt">{qfSvgText((money(payable)))}</strong>.
                            No money is collected.<br/>
                            Professional only starts after you confirm arrival with OTP.
                        </div>
                    </div>

                    <button type="button"
                        className="btn bt bfull blg"
                        disabled={busy}
                        onClick={()=>void confirmBooking(method)}>
                        ✔ Confirm &amp; Find Professional
                    </button>
                </div>))}

                <div style={{marginTop:'.75rem'}}>
                    <button type="button"
                        className="btn bo bfull"
                        disabled={busy||paid}
                        onClick={close}>
                        Cancel
                    </button>
                </div>
            </div>
        </Overlay>;
    }

    if (phase==='result' && outcome) {
        const success=outcome.kind==='success';

        const detail=outcome.details;

        const rows:Array<[string,unknown]>=success?[
            ['Booking ID',outcome.bookingId],
            ['Status',detail.status],
            ['Service',detail.service??checkout.request.category],
            ['Job description',detail.notes??
                checkout.request.description_original],
            ['Date and time',
                String(detail.date??checkout.request.scheduled_date)+
                ' | '+String(detail.time??checkout.request.scheduled_time)],
            ['Address',detail.address??checkout.request.address],
            ['Professional',detail.is_advance===false&&
                ['Accepted','Confirmed','Worker on Way','Arrived','Scheduled','Completed'].includes(String(detail.status))&&
                typeof detail.worker_name==='string'&&detail.worker_name
                    ?detail.worker_name:'See My Bookings'],
            ['Payment method',
                outcome.alreadyBooked?'See My Bookings':outcome.method==='cash'?'Cash - Yet to be paid':outcome.method==='gpay'?'GPay - Yet to be paid':outcome.method==='Service Pass'?'QuickPass':'QuickCoins'],
            ['Quotation',
                detail.agreed_amount!=null
                    ?money(Number(detail.agreed_amount)):null],
            ...quotationItemRows(
                checkout.quote,
                Number(checkout.quote.agreed_amount)
            ).map(([label,value]):[string,unknown]=>[
                label,
                detail.agreed_amount!=null?signedMoney(value):null
            ]),

            ['Platform fee',
                detail.agreed_amount!=null?money(checkout.platformFee):null],

            ['Convenience fee',
                detail.agreed_amount!=null?money(checkout.convenienceFee):null],

            ['Preferred professional fee',
                Number(detail.preference_fee)>0
                    ?money(Number(detail.preference_fee)):null],
            ['QuickPass',detail.pass_used===true?'Booking covered':null],
            ['QuickCoins redeemed',
                Number(detail.coins_redeemed)>0?detail.coins_redeemed:null],
            ['QuickCoins discount',
                Number(detail.discount_amount)>0
                    ?money(Number(detail.discount_amount)):null],
            ['Loyalty discount',
                Number(detail.milestone_discount)>0
                    ?money(Number(detail.milestone_discount)):null],
            ['Net payable',
                detail.final_price!=null
                    ?money(Number(detail.final_price)):'See My Bookings']
        ]:[];

        return <Overlay
            id="quoteResultOverlay"
            close={()=>{}}
            busy={true}
            label="Booking Summary"
        >
            <div id="quoteResultModal" data-qf-react-open="true"
                className={'modal quote-result-modal'+(showBookingConfirmation&&success?' qf-confirming':'')}
                data-outcome={outcome.kind}>

                <div className="qf-booking-confirm-stage" role="status" aria-live="polite">
                    <svg viewBox="0 0 120 120" aria-hidden="true">
                        <circle className="qf-confirm-ring" cx="60" cy="60" r="48"
                            pathLength="100" fill="none"/>
                        <path className="qf-confirm-check" d="M35 60 L52 77 L85 43"
                            pathLength="100" fill="none"/>
                    </svg>
                    <h2>Booking Confirmed</h2>
                </div>

                <div className="action-success-wrap" aria-hidden="true">
                    <svg className="action-success-svg" viewBox="0 0 52 52">
                        <circle className="action-success-circle"
                            cx="26" cy="26" r="24" fill="none"/>
                        <path className="action-success-check quote-result-check"
                            fill="none" d="M14 27l7 7 16-16"/>
                        <path className="quote-result-cross quote-result-cross-one"
                            fill="none" d="M17 17L35 35"/>
                        <path className="quote-result-cross quote-result-cross-two"
                            fill="none" d="M35 17L17 35"/>
                        <path className="quote-result-warning"
                            fill="none" d="M26 16V29 M26 35V36"/>
                    </svg>
                </div>

                <h2 id="quoteResultTitle"><span className="qf-summary-static-tick" aria-hidden="true">&#10003;</span>
                    {qfSvgText((success
                        ?outcome.alreadyBooked?'Existing Booking':'Booking Summary'
                        :outcome.kind==='failure'
                            ?'Booking Not Confirmed'
                            :'Confirmation Not Verified'))}
                </h2>

                <p id="quoteResultMessage">
                    {qfSvgText((success
                        ?'Your booking details are below. Press Continue to open My Bookings.'
                        :'Check My Bookings before trying again to avoid duplicate bookings.'))}
                </p>

                <div id="quoteResultDetails" className="mdet" hidden={!success}>
                    {qfSvgText((rows.filter(([,value])=>
                        value!==null&&value!==undefined&&value!==''
                    ).map(([label,value])=>
                        <div className="mrow" key={label} data-summary-field={label}>
                            <span className="ml">{qfSvgText((label))}</span>
                            <span className="mv" title={String(value)}>
                                {qfSvgText((String(value)))}
                            </span>
                        </div>
                    )))}
                </div>

                <div className="quote-result-actions">
                    <button type="button"
                        id="quoteResultContinue"
                        className="btn bp bfull"
                        onClick={()=>{
                            onClose();
                            onBookings();
                        }}>
                        Continue
                    </button>
                </div>
            </div>
        </Overlay>;
    }

    return null;
}
