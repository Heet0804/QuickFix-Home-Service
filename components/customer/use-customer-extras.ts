
'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import {getBrowserClient} from '../../lib/supabase';
import {CONSTANTS} from '../../lib/constants';
import {
    activeOffers,isLive,validReward,
    type Campaign,type PassRow
} from './customer-extra-logic';

export type Profile={
    name:string|null;
    email:string|null;
    phone:string|null;
    saved_address:string|null;
    quickcoins_balance:number;
    quickcoins_earned:number;
    quickcoins_redeemed:number;
    total_completed_bookings:number;
};

export type HistoryRow={
    id:string;
    service:string|null;
    worker_emoji:string|null;
    date:string;
    time:string;
    status:string;
};

export type Reward={
    id:string;
    coins:number;
    balance:number;
};

type PaymentPhase=
    'waiting'|'processing'|'success'|'error'|'expired';

export async function verifyOwner(userId:string){
    const sb=getBrowserClient();
    const verified=await sb.auth.getUser();

    if(verified.error||verified.data.user?.id!==userId)
        throw Error('Please sign in again.');

    return sb;
}

export function useCustomerExtras(
    userId:string,
    view:string,
    walletOpen:boolean,
    notify:(message:string)=>void
){
    const [profile,setProfile]=useState<Profile|null>(null);
    const [history,setHistory]=useState<HistoryRow[]>([]);
    const [campaigns,setCampaigns]=useState<Campaign[]>([]);
    const [passes,setPasses]=useState<PassRow[]>([]);
    const [titles,setTitles]=useState<Record<string,string>>({});
    const [loading,setLoading]=useState(true);
    const [error,setError]=useState('');
    const [now,setNow]=useState(Date.now);

    const [password,setPassword]=useState('');
    const [confirm,setConfirm]=useState('');
    const [passwordBusy,setPasswordBusy]=useState(false);
    const [passwordMessage,setPasswordMessage]=useState('');
    const [passwordOk,setPasswordOk]=useState(false);

    const [campaign,setCampaign]=useState<Campaign|null>(null);
    const [closing,setClosing]=useState(false);
    const [payment,setPayment]=useState<Campaign|null>(null);
    const [paymentPhase,setPaymentPhase]=
        useState<PaymentPhase>('waiting');
    const [paymentError,setPaymentError]=useState('');
    const [seconds,setSeconds]=
        useState(CONSTANTS.PASS_PAYMENT_COUNTDOWN_SECONDS);

    const [reward,setReward]=useState<Reward|null>(null);
    const [busy,setBusy]=useState(false);

    const alive=useRef(false);
    const version=useRef(0);
    const busyRef=useRef(false);
    const passwordRef=useRef(false);
    const paymentRef=useRef<Campaign|null>(null);
    const campaignShown=useRef(false);
    const closeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
    const successTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
    const notifyRef=useRef(notify);

    notifyRef.current=notify;

    useEffect(()=>{
        alive.current=true;

        return ()=>{
            alive.current=false;
            version.current++;
            paymentRef.current=null;

            if(closeTimer.current)clearTimeout(closeTimer.current);
            if(successTimer.current)clearTimeout(successTimer.current);
        };
    },[]);

    useEffect(()=>{
        const timer=setInterval(()=>setNow(Date.now()),1000);
        return ()=>clearInterval(timer);
    },[]);

    const load=useCallback(async()=>{
        const request=++version.current;
        const current=()=>alive.current&&version.current===request;

        try{
            const sb=await verifyOwner(userId);

            if(!current())return;

            const iso=new Date().toISOString();

            const [u,c,p]=await Promise.all([
                sb.from('users')
                    .select('name,email,phone,saved_address,quickcoins_balance,quickcoins_earned,quickcoins_redeemed,total_completed_bookings')
                    .eq('id',userId).single(),
                sb.from('campaigns').select('*')
                    .eq('status','active')
                    .lte('offer_start_date',iso)
                    .gt('offer_end_date',iso)
                    .order('priority',{ascending:true})
                    .order('offer_end_date',{ascending:true}),
                sb.from('user_passes').select('*')
                    .eq('user_id',userId)
                    .order('purchase_date',{ascending:false})
            ]);

            if(u.error)throw u.error;
            if(c.error)throw c.error;
            if(p.error)throw p.error;

            const passRows=(p.data||[]) as PassRow[];
            const ids=[...new Set(passRows.map(row=>row.campaign_id))];

            let nameMap:Record<string,string>={};

            if(ids.length){
                const names=await sb.from('campaigns')
                    .select('id,title').in('id',ids);

                if(!names.error){
                    nameMap=Object.fromEntries(
                        (names.data||[]).map(row=>[
                            String(row.id),String(row.title)
                        ])
                    );
                }
            }

            let historyRows:HistoryRow[]|undefined;

            if(view==='account'){
                const bookings=await sb.from('bookings')
                    .select('id,service,worker_emoji,date,time,status')
                    .eq('user_id',userId)
                    .eq('hidden_by_user',false)
                    .order('created_at',{ascending:false});

                if(bookings.error)throw bookings.error;

                historyRows=(bookings.data||[]) as HistoryRow[];
            }

            const session=await sb.auth.getSession();

            if(!current()||session.data.session?.user.id!==userId)return;

            const user=u.data;

            setProfile({
                ...user,
                quickcoins_balance:Number(user.quickcoins_balance??0),
                quickcoins_earned:Number(user.quickcoins_earned??0),
                quickcoins_redeemed:Number(user.quickcoins_redeemed??0),
                total_completed_bookings:Number(user.total_completed_bookings??0)
            } as Profile);

            setCampaigns((c.data||[]) as Campaign[]);
            setPasses(passRows);
            setTitles(nameMap);

            if(historyRows)setHistory(historyRows);

            setError('');
        }catch{
            if(current())setError('Could not load customer details. Please try again.');
        }finally{
            if(current())setLoading(false);
        }
    },[userId,view]);

    useEffect(()=>{
        void load();

        const timer=setInterval(()=>{
            if(!document.hidden)void load();
        },30000);

        const refresh=()=>{if(!document.hidden)void load();};

        document.addEventListener('visibilitychange',refresh);

        const sb=getBrowserClient();

        const channel=sb.channel('customer-benefits-'+userId+'-'+Date.now())
            .on('postgres_changes',{
                event:'*',schema:'public',table:'user_passes',
                filter:'user_id=eq.'+userId
            },refresh)
            .on('postgres_changes',{
                event:'UPDATE',schema:'public',table:'users',
                filter:'id=eq.'+userId
            },refresh)
            .subscribe();

        return ()=>{
            version.current++;
            clearInterval(timer);
            document.removeEventListener('visibilitychange',refresh);
            void sb.removeChannel(channel);
        };
    },[load,userId,walletOpen]);

    const offers=activeOffers(campaigns,passes,now);

    useEffect(()=>{
        if(loading||error||walletOpen||payment||reward||
            campaign||campaignShown.current)return;

        const first=activeOffers(campaigns,passes,Date.now())[0];

        if(!first)return;

        const key='qf_campaign_shown:'+userId;

        try{
            if(sessionStorage.getItem(key)){
                campaignShown.current=true;
                return;
            }
        }catch{}

        const timer=setTimeout(()=>{
            if(!alive.current||document.hidden||
                document.querySelector('.overlay.on,dialog[open]')||
                !isLive(first,Date.now()))return;

            campaignShown.current=true;

            try{sessionStorage.setItem(key,'1');}catch{}

            setClosing(false);
            setCampaign(first);
        },CONSTANTS.CAMPAIGN_POPUP_DELAY_MS);

        return ()=>clearTimeout(timer);
    },[loading,error,walletOpen,payment,reward,campaign,
        campaigns,passes,userId,Math.floor(now/2000)]);

    useEffect(()=>{
        if(walletOpen||campaign||payment||reward)return;

        let running=false;
        let active=true;

        async function check(){
            if(!active||running||document.hidden||!navigator.onLine||
                busyRef.current||
                document.querySelector('.overlay.on,dialog[open]'))return;

            running=true;

            try{
                const sb=getBrowserClient();

                const session=await sb.auth.getSession();

                if(session.data.session?.user.id!==userId)return;

                const result=await sb.from('bookings')
                    .select('id,quickcoins_reward_amount')
                    .eq('user_id',userId)
                    .eq('status','Completed')
                    .eq('quickcoins_awarded',true)
                    .is('quickcoins_notified_at',null)
                    .not('quickcoins_reward_amount','is',null)
                    .order('completed_at',{ascending:true})
                    .limit(1);

                if(result.error)throw result.error;

                const row=result.data?.[0];

                if(!row||!validReward(row.quickcoins_reward_amount))return;

                const balance=await sb.from('users')
                    .select('quickcoins_balance')
                    .eq('id',userId).single();

                if(balance.error)throw balance.error;

                const latest=await sb.auth.getSession();

                if(!active||!alive.current||document.hidden||
                    latest.data.session?.user.id!==userId||
                    document.querySelector('.overlay.on,dialog[open]'))return;

                setReward({
                    id:String(row.id),
                    coins:Number(row.quickcoins_reward_amount),
                    balance:Number(balance.data.quickcoins_balance??0)
                });
            }catch{
                // Retry on the next poll. Never mint rewards here.
            }finally{
                running=false;
            }
        }

        void check();

        const timer=setInterval(()=>void check(),5000);
        const visible=()=>void check();

        document.addEventListener('visibilitychange',visible);

        return ()=>{
            active=false;
            clearInterval(timer);
            document.removeEventListener('visibilitychange',visible);
        };
    },[userId,walletOpen,campaign,payment,reward]);

    async function changePassword(){
        if(passwordRef.current)return;

        setPasswordOk(false);
        setPasswordMessage('');

        if(password.length<CONSTANTS.MIN_PASSWORD_LENGTH){
            setPasswordMessage('Password must be at least 6 characters.');
            return;
        }

        if(password!==confirm){
            setPasswordMessage('Passwords do not match.');
            return;
        }

        passwordRef.current=true;
        setPasswordBusy(true);

        try{
            const sb=await verifyOwner(userId);

            if(!alive.current)return;

            const result=await sb.auth.updateUser({password});

            if(result.error)throw result.error;

            if(!alive.current)return;

            setPassword('');
            setConfirm('');
            setPasswordOk(true);
            setPasswordMessage('✅ Password updated successfully.');
        }catch(e){
            if(alive.current)
                setPasswordMessage(e instanceof Error
                    ?e.message:'Could not update password.');
        }finally{
            passwordRef.current=false;

            if(alive.current)setPasswordBusy(false);
        }
    }

    function closeCampaign(){
        if(closing)return;

        setClosing(true);

        closeTimer.current=setTimeout(()=>{
            if(alive.current){
                setCampaign(null);
                setClosing(false);
            }
        },CONSTANTS.CAMPAIGN_MODAL_CLOSE_ANIM_MS);
    }

    function begin(c:Campaign){
        if(busyRef.current||paymentRef.current||
            !activeOffers(campaigns,passes,Date.now())
                .some(item=>String(item.id)===String(c.id)))return;

        if(closeTimer.current)clearTimeout(closeTimer.current);

        setCampaign(null);
        setClosing(false);
        setPaymentError('');
        setPaymentPhase('waiting');
        setSeconds(CONSTANTS.PASS_PAYMENT_COUNTDOWN_SECONDS);

        paymentRef.current=c;
        setPayment(c);

        void load();
    }

    function closePayment(){
        if(busyRef.current)return;

        if(successTimer.current){
            clearTimeout(successTimer.current);
            successTimer.current=null;
        }

        paymentRef.current=null;
        setPayment(null);
        setPaymentError('');
    }

    async function activate(c:Campaign){
        if(busyRef.current||paymentRef.current?.id!==c.id||
            !alive.current||!isLive(c,Date.now()))return;

        if(c.purchase_method==='coins'&&
            (!profile||profile.quickcoins_balance<c.coin_price))return;

        busyRef.current=true;
        setBusy(true);
        setPaymentError('');
        setPaymentPhase('processing');

        try{
            const sb=await verifyOwner(userId);

            if(!alive.current||paymentRef.current?.id!==c.id)return;

            const result=await sb.rpc('activate_pass',{
                p_campaign_id:c.id
            });

            if(result.error||result.data?.success!==true)
                throw Error(result.data?.error||
                    result.error?.message||'Could not activate pass.');

            if(!alive.current)return;

            setPaymentPhase('success');

            notifyRef.current('🎉 Pass activated! Check My Passes.');

            void load();

            successTimer.current=setTimeout(()=>{
                if(alive.current){
                    paymentRef.current=null;
                    setPayment(null);
                }
            },CONSTANTS.PASS_PAYMENT_MODAL_CLOSE_DELAY_MS);
        }catch(e){
            if(!alive.current)return;

            const message=e instanceof Error
                ?e.message:'Could not activate pass.';

            setPaymentError(message);
            setPaymentPhase('error');
            notifyRef.current(message);
            void load();
        }finally{
            busyRef.current=false;

            if(alive.current)setBusy(false);
        }
    }

    const activateRef=useRef(activate);
    activateRef.current=activate;

    useEffect(()=>{
        if(!payment||payment.purchase_method==='coins')return;

        const started=Date.now();
        const deadline=started+
            CONSTANTS.PASS_PAYMENT_COUNTDOWN_SECONDS*1000;

        const timer=setInterval(()=>{
            if(paymentRef.current?.id!==payment.id)return;

            const left=Math.max(
                0,Math.ceil((deadline-Date.now())/1000)
            );

            setSeconds(left);

            if(left===0&&!busyRef.current){
                clearInterval(timer);
                clearTimeout(simulate);

                if(alive.current)setPaymentPhase(old=>
                    old==='waiting'?'expired':old);
            }
        },CONSTANTS.COUNTDOWN_TICK_MS);

        const simulate=setTimeout(()=>{
            clearInterval(timer);

            if(Date.now()>=deadline){
                setPaymentPhase('expired');
                return;
            }

            if(paymentRef.current?.id===payment.id)
                void activateRef.current(payment);

        },CONSTANTS.DEMO_PAYMENT_PROVIDER_DELAY_MS);

        return ()=>{
            clearInterval(timer);
            clearTimeout(simulate);
        };
    },[payment]);

    async function acknowledge(){
        if(!reward||busyRef.current)return;

        busyRef.current=true;
        setBusy(true);

        try{
            const sb=await verifyOwner(userId);

            if(!alive.current)return;

            const result=await sb.rpc(
                'acknowledge_quickcoins_reward',
                {p_booking_id:reward.id}
            );

            if(result.error||result.data?.success!==true)
                throw Error('Could not dismiss reward.');

            if(alive.current){
                setReward(null);
                void load();
            }
        }catch{
            if(alive.current)
                notifyRef.current('Could not dismiss reward. Please try again.');
        }finally{
            busyRef.current=false;

            if(alive.current)setBusy(false);
        }
    }

    return {
        profile,history,campaigns,passes,titles,offers,
        loading,error,load,now,
        password,setPassword,confirm,setConfirm,passwordBusy,
        passwordMessage,passwordOk,changePassword,
        campaign,closing,closeCampaign,
        payment,paymentPhase,paymentError,seconds,
        begin,closePayment,activate,
        reward,acknowledge,busy
    };
}

export type Extras=ReturnType<typeof useCustomerExtras>;
