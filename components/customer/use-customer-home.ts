'use client';

import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {Session} from '@supabase/supabase-js';
import {getBrowserClient} from '../../lib/supabase';
import {resolveRole} from '../../lib/auth';
import {dashboardPath} from '../../lib/routes';
import {CONSTANTS} from '../../lib/constants';
import {matchService} from './service-search';
import type {Preference} from './booking-logic';

type CustomerMode='checking'|'guest'|'customer';
type LogoutMode='all'|'others';

const emergencyCategories=[
    'Electrician',
    'Plumber',
    'Locksmith',
    'Appliance Repair',
    'Househelp',
    'Cleaner'
];

function clockParts(timestamp:string){
    const parts=new Intl.DateTimeFormat('en-GB',{
        timeZone:'Asia/Kolkata',
        hour:'2-digit',
        minute:'2-digit',
        second:'2-digit',
        hourCycle:'h23'
    }).formatToParts(new Date(timestamp));

    const get=(name:string)=>
        Number(parts.find(part=>part.type===name)?.value||0);

    const h=get('hour');
    const m=get('minute');
    const s=get('second');

    const pad=(n:number)=>String(n).padStart(2,'0');

    return {
        clock:pad(h%12||12)+':'+pad(m)+':'+pad(s)+' '+(h<12?'AM':'PM'),
        emergency:h*60+m>=1230||h*60+m<510
    };
}

export function useCustomerHome(initialTime:string){
    const [mode,setMode]=useState<CustomerMode>('checking');
    const [view,setView]=useState<'home'|'booking'|'requests'|'bookings'|'account'|'offers'|'passes'|'favourites'>('home');
    const [walletOpen,setWalletOpen]=useState(false);
    const [customerId,setCustomerId]=useState<string|null>(null);
    const modeRef=useRef<CustomerMode>('checking');

    const sessionRef=useRef<Session|null>(null);
    const currentUid=useRef<string|null>(null);

    const [cachedNav,setCachedNav]=useState(false);

    const [time,setTime]=useState(()=>clockParts(initialTime));
    const [menu,setMenu]=useState(false);
    const [mobile,setMobile]=useState(false);
    const [account,setAccount]=useState(false);

    const [toast,setToast]=useState('');
    const [toastOpen,setToastOpen]=useState(false);
    const toastTimer=useRef<ReturnType<typeof setTimeout>|null>(null);

    const [service,setService]=useState<string|null>(null);
    const [preference,setPreference]=useState<Preference|null>(null);
    const guestRef=useRef<HTMLDialogElement>(null);

    const [logout,setLogout]=useState<LogoutMode|null>(null);
    const logoutRef=useRef<HTMLDialogElement>(null);
    const logoutBusy=useRef(false);

    function notify(text:string){
        setToast(text);
        setToastOpen(true);

        if(toastTimer.current)clearTimeout(toastTimer.current);

        toastTimer.current=setTimeout(()=>{
            setToastOpen(false);
            toastTimer.current=setTimeout(()=>{
                setToast('');
                toastTimer.current=null;
            },350);
        },CONSTANTS.TOAST_DURATION_MS);
    }

    function updateMode(next:CustomerMode){
        modeRef.current=next;
        setMode(next);
        if(next!=='customer'){
            setCustomerId(null);
            setWalletOpen(false);
        }

        if(next!=='checking')setCachedNav(false);
    }

    function closeMenus(){
        setMenu(false);
        setAccount(false);
    }

    function clearCustomerCache(){
        try{
            sessionStorage.clear();
            localStorage.removeItem('qf_bookings');
        }catch{}
    }

    function validCategory(category:string){
        return CONSTANTS.SERVICE_CATEGORIES.some(x=>x===category);
    }

    useLayoutEffect(()=>{
        const body=document.body;

        body.classList.toggle(
            'qf-guest',
            mode!=='customer'&&!cachedNav
        );

        body.classList.toggle(
            'qf-customer-auth',
            mode==='customer'
        );

        body.classList.toggle(
            'qf-nav-cached',
            mode==='checking'&&cachedNav
        );

        body.classList.toggle('qf-home-emergency',time.emergency);
    },[mode,cachedNav,time.emergency]);

    useEffect(()=>{
        const tick=()=>setTime(clockParts(new Date().toISOString()));

        tick();

        const timer=setInterval(tick,1000);

        return ()=>clearInterval(timer);
    },[]);

    useEffect(()=>{
        try{
            const cached=JSON.parse(
                sessionStorage.getItem('qf_user')||'null'
            );

            setCachedNav(
                sessionStorage.getItem('qf_role')==='user'&&!!cached?.id
            );
        }catch{}

        const sb=getBrowserClient();

        let alive=true;
        let version=0;
        let initializationTimer:ReturnType<typeof setTimeout>|null=null;

        async function initialize(session:Session|null,requestVersion:number){
            const stillCurrent=()=>alive&&requestVersion===version;

            try{
                if(!session?.user){
                    if(!stillCurrent())return;

                    const wasCustomer=modeRef.current==='customer';

                    sessionRef.current=null;
                    currentUid.current=null;

                    clearCustomerCache();
                    updateMode('guest');
                    closeMenus();

                    if(wasCustomer){
                        location.replace('/customer');
                        return;
                    }

                    const intent=new URLSearchParams(location.search)
                        .get('service');

                    if(intent&&validCategory(intent)){
                        if(
                            !clockParts(new Date().toISOString()).emergency ||
                            emergencyCategories.includes(intent)
                        ){
                            setService(intent);
                            guestRef.current?.showModal();
                        }
                    }

                    return;
                }

                const accountRole=await resolveRole(session.user);

                if(!stillCurrent())return;

                if(accountRole==='admin'||accountRole==='worker'){
                    location.replace(dashboardPath(accountRole));
                    return;
                }

                if(accountRole!=='user'){
                    sessionRef.current=null;
                    updateMode('guest');

                    notify(
                        'Could not verify your account. Please sign in again.'
                    );

                    return;
                }

                
                let {data:profile,error}=await sb
                    .from('users')
                    .select('id,name,phone,role')
                    .eq('id',session.user.id)
                    .maybeSingle();

                if(!stillCurrent())return;

                // Heal only a genuinely missing verified customer profile.
                // Unlike an unconditional upsert, this cannot overwrite
                // an existing role, phone number or account details.
                if(!error&&!profile&&session.user.email){
                    const verified=await sb.auth.getUser();

                    if(!stillCurrent())return;

                    if(!verified.error&&
                        verified.data.user?.id===session.user.id&&
                        await resolveRole(verified.data.user)==='user'){

                        if(!stillCurrent())return;

                        const healed=await sb.from('users').insert({
                            id:session.user.id,
                            email:session.user.email,
                            name:session.user.user_metadata?.name||'',
                            phone:'',
                            role:'user'
                        }).select('id,name,phone,role').single();

                        profile=healed.data;
                        error=healed.error;

                        // Another tab may have inserted the same profile.
                        if(healed.error?.code==='23505'){
                            const existing=await sb.from('users')
                                .select('id,name,phone,role')
                                .eq('id',session.user.id)
                                .single();

                            profile=existing.data;
                            error=existing.error;
                        }
                    }
                }

                if(!stillCurrent())return;

                if(error||!profile||profile.id!==session.user.id){
                    sessionRef.current=null;
                    updateMode('guest');

                    notify(
                        'Could not verify your account. Please sign in again.'
                    );

                    return;
                }

                if(profile.role&&profile.role!=='user'){
                    sessionRef.current=null;
                    updateMode('guest');

                    notify('Could not verify your customer account.');
                    return;
                }

                sessionRef.current=session;

                sessionStorage.setItem('qf_user',JSON.stringify({
                    id:profile.id,
                    email:session.user.email,
                    name:profile.name||'',
                    phone:profile.phone||'',
                    role:'user'
                }));

                sessionStorage.setItem('qf_role','user');

                setCustomerId(session.user.id);
                updateMode('customer');

                /*
                 * Preserve service intent for the subsequent
                 * authenticated booking component.
                 */
                const intent=new URLSearchParams(location.search)
                    .get('service');

                if(intent&&validCategory(intent)){
                    setService(intent);

                    if(
                        !clockParts(new Date().toISOString()).emergency||
                        emergencyCategories.includes(intent)
                    ){
                        setView('booking');
                    }
                }
            }catch{
                if(!stillCurrent())return;

                sessionRef.current=null;
                updateMode('guest');

                notify(
                    'Could not verify your account. Please sign in again.'
                );
            }
        }

        const {data:{subscription}}=sb.auth.onAuthStateChange(
            (event,session)=>{
                if(!alive)return;

                const uid=session?.user?.id||null;

                if(
                    event!=='INITIAL_SESSION' &&
                    event!=='SIGNED_OUT' &&
                    uid&&uid===currentUid.current&&
                    modeRef.current==='customer'
                ){
                    sessionRef.current=session;
                    return;
                }

                currentUid.current=uid;

                const requestVersion=++version;

                if(initializationTimer)clearTimeout(initializationTimer);

                if(!uid){
                    sessionRef.current=null;
                }else if(modeRef.current==='customer'){
                    sessionRef.current=null;
                    updateMode('checking');
                }

                initializationTimer=setTimeout(
                    ()=>void initialize(session,requestVersion),
                    0
                );
            }
        );

        return ()=>{
            alive=false;
            version++;

            subscription.unsubscribe();

            if(initializationTimer)clearTimeout(initializationTimer);

            document.body.classList.remove(
                'qf-guest',
                'qf-nav-cached',
                'qf-customer-auth',
                'qf-home-emergency'
            );

            if(toastTimer.current)clearTimeout(toastTimer.current);
        };
    },[]);

    useEffect(()=>{
        function resize(){
            const button=document.querySelector<HTMLElement>('.hbg');

            const next=!!button&&getComputedStyle(button).display!=='none';

            setMobile(next);

            if(!next)setMenu(false);
        }

        function outside(event:MouseEvent){
            const box=document.getElementById('navAcct');

            if(event.target instanceof Node&&!box?.contains(event.target)){
                setAccount(false);
            }
        }

        function escape(event:KeyboardEvent){
            if(
                event.key!=='Escape' ||
                event.defaultPrevented ||
                document.querySelector('dialog[open]')
            )return;

            setMenu(false);
            setAccount(false);

            const button=document.querySelector<HTMLElement>('.hbg');

            if(button&&getComputedStyle(button).display!=='none'){
                button.focus({preventScroll:true});
            }
        }

        resize();

        window.addEventListener('resize',resize);
        document.addEventListener('click',outside);
        document.addEventListener('keydown',escape);

        return ()=>{
            window.removeEventListener('resize',resize);
            document.removeEventListener('click',outside);
            document.removeEventListener('keydown',escape);
        };
    },[mode]);

    useEffect(()=>{
        if(menu&&mobile){
            const button=document.querySelector<HTMLElement>('.hbg');

            if(button?.matches(':focus-visible')){
                document.querySelector<HTMLElement>('.nav-close')
                    ?.focus({preventScroll:true});
            }
        }
    },[menu,mobile]);

    function toggleMenu(){
        setMenu(old=>!old);
        setAccount(false);
    }

    function toggleAccount(){
        if(modeRef.current!=='customer')return;

        setAccount(old=>!old);
    }

    function authLink(form:'login'|'signup'){
        return '/auth.html?role=user&form='+form+
            (service&&validCategory(service)
                ? '&service='+encodeURIComponent(service)
                : '');
    }

    function requireCustomer(category:string|null=null){
        if(modeRef.current==='customer'&&sessionRef.current?.user){
            return true;
        }

        if(modeRef.current==='checking'){
            notify('Please wait while we check your session.');
            return false;
        }

        setService(category);

        if(guestRef.current&&!guestRef.current.open){
            guestRef.current.showModal();
        }

        return false;
    }

    function scrollTo(id:string){
        const target=document.getElementById(id);

        if(!target)return;

        target.scrollIntoView({
            behavior:matchMedia('(prefers-reduced-motion: reduce)').matches
                ? 'auto'
                : 'smooth',
            block:'start'
        });
    }

    function choose(category:string,nextPreference:Preference|null=null){
        if(!validCategory(category))return;

        const liveEmergency=clockParts(new Date().toISOString()).emergency;

        if(liveEmergency&&!emergencyCategories.includes(category)){
            notify('Choose a service marked 24/7 during emergency hours.');
            return;
        }

        if(!requireCustomer(category))return;

        if(nextPreference&&nextPreference.userId!==currentUid.current)return;
        setPreference(nextPreference);
        setService(category);

        const url=new URL(location.href);
        url.searchParams.set('service',category);

        history.replaceState(
            history.state,
            '',
            url.pathname+url.search+url.hash
        );

        closeMenus();
        setView('booking');
        window.scrollTo({top:0,behavior:'auto'});
    }

    function search(){
        const input=document.getElementById('homeSearch') as
            HTMLInputElement|null;

        const raw=input?.value.trim()||'';

        if(!raw){
            notify('Please enter a service to search.');
            input?.focus();
            return;
        }

        const result=matchService(raw);

        if(result.kind==='missing'){
            notify('Service not found. Please select a service category.');
            input?.focus();
            return;
        }

        if(result.kind==='ambiguous'){
            notify('Multiple services matched. Please be more specific.');
            input?.focus();
            return;
        }

        if(
            clockParts(new Date().toISOString()).emergency&&
            !emergencyCategories.includes(result.category)
        ){
            notify('Choose a service marked 24/7 during emergency hours.');
            return;
        }

        choose(result.category);

        if(input)input.value='';
    }

    function goPage(page:string){
        closeMenus();
        if(page!=='wallet')setWalletOpen(false);

        if(page==='home'){
            setView('home');
            setPreference(null);
            setService(null);

            const url=new URL(location.href);
            url.searchParams.delete('service');

            history.replaceState(
                history.state,'',
                url.pathname+url.search+url.hash
            );

            window.scrollTo({
                top:0,
                behavior:matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'auto'
                    : 'smooth'
            });

            return;
        }

        if(!requireCustomer())return;

        if(page==='wallet'){
            setWalletOpen(true);
            return;
        }

        if(page==='requests'||page==='bookings'||page==='account'||page==='offers'||page==='passes'||page==='favourites'){
            setView(page);
            setPreference(null);
            setService(null);

            const url=new URL(location.href);
            url.searchParams.delete('service');

            history.replaceState(
                history.state,'',
                url.pathname+url.search+url.hash
            );

            window.scrollTo({top:0,behavior:'auto'});

            return;
        }

        notify('This section is unavailable.');
    }

    function bookNow(){
        closeMenus();

        if(!requireCustomer())return;

        goPage('home');

        requestAnimationFrame(()=>{
            document.getElementById('hpCatTitle')
                ?.focus({preventScroll:true});

            scrollTo('hpCatTitle');
        });
    }

    function askLogout(kind:LogoutMode){
        closeMenus();

        if(!requireCustomer()||logoutBusy.current)return;

        setLogout(kind);
    }

    useEffect(()=>{
        const dialog=logoutRef.current;

        if(!dialog)return;

        if(logout&&!dialog.open)dialog.showModal();
        else if(!logout&&dialog.open)dialog.close();
    },[logout]);

    async function confirmLogout(){
        if(!logout||logoutBusy.current)return;

        const kind=logout;

        logoutBusy.current=true;
        setLogout(null);

        const sb=getBrowserClient();

        try{
            if(kind==='others'){
                const {error}=await sb.auth.signOut({scope:'others'});

                notify(
                    error
                        ? '⚠️ Could not sign out other devices. Please try again.'
                        : '✅ Signed out of all other devices'
                );

                return;
            }

            try{
                await sb.auth.signOut();
            }catch{}

            sessionRef.current=null;
            clearCustomerCache();
            updateMode('guest');

            location.replace('/customer');
        }finally{
            logoutBusy.current=false;
        }
    }

    return {
        mode,view,customerId,service,preference,notify,walletOpen,setWalletOpen,
        clock:time.clock,
        emergency:time.emergency,
        menu,mobile,account,
        toast,toastOpen,
        guestRef,authLink,
        logout,logoutRef,setLogout,
        confirmLogout,askLogout,
        toggleMenu,toggleAccount,
        choose,search,goPage,bookNow,scrollTo,
        cls:(base:string,active:boolean,extra:string)=>
            base+(active?' '+extra:'')
    };
}
