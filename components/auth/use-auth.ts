'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { getBrowserClient } from '../../lib/supabase';
import { resolveRole } from '../../lib/auth';
import { dashboardPath, type AccountRole } from '../../lib/routes';
import { CONSTANTS } from '../../lib/constants';
import { qfAuthEmailValid, qfAuthPhoneValid } from '../../lib/utils';

import {
    type SignupRole,
    type Area,
    validateImage,
    createOrResume,
    saveWorkerImages
} from './account-logic';

type AuthForm = 'login' | 'signup';
type AreaState = 'loading' | 'ready' | 'empty' | 'error';

type Status = {
    mode:'pending'|'success';
    title:string;
    text:string;
};

const delay = (ms:number) =>
    new Promise<void>(resolve => setTimeout(resolve,ms));

const tab = (base:string,on:boolean,extra='on') =>
    base + (on ? ' '+extra : '');

function field(id:string) {
    return document.getElementById(id) as
        HTMLInputElement | HTMLSelectElement | null;
}

function value(id:string) {
    return field(id)?.value || '';
}

function file(id:string) {
    return document.querySelector<HTMLInputElement>('#'+id)?.files?.[0] || null;
}

export function useAuth() {
    const [role,setRole] = useState<SignupRole>('user');
    const [form,setForm] = useState<AuthForm>('login');

    const [recovery,setRecovery] = useState(false);
    const [recoveryReady,setRecoveryReady] = useState(false);
    const [recoverySub,setRecoverySub] =
        useState('Verifying your password reset link…');

    const [busy,setBusy] = useState(false);
    const locked = useRef(false);
    const redirecting = useRef(false);
    const initialized = useRef(false);
    const recoveryId = useRef<string|null>(null);

    const [error,setError] = useState('');
    const [invalid,setInvalid] = useState<string[]>([]);
    const [visible,setVisible] = useState<string[]>([]);

    const [loading,setLoading] = useState('');
    const [loadingText,setLoadingText] = useState('');

    const [areas,setAreas] = useState<Area[]>([]);
    const [areaState,setAreaState] = useState<AreaState>('loading');
    const areasBusy = useRef(false);

    const [skill,setSkill] = useState('');
    const [emergencyChecked,setEmergencyChecked] = useState(false);

    const emergencyCategories =
        ['Electrician','Plumber','Locksmith','Appliance Repair','Househelp','Cleaner'];

    const emergency = emergencyCategories.includes(skill);

    const [doc,setDoc] = useState('');
    const [photo,setPhoto] = useState('');

    const [toast,setToast] = useState('');
    const [toastOpen,setToastOpen] = useState(false);
    const toastTimer = useRef<ReturnType<typeof setTimeout>|null>(null);

    const [status,setStatus] = useState<Status|null>(null);
    const dialogRef = useRef<HTMLDialogElement>(null);

    const [ring,setRing] = useState(0);
    const [tick,setTick] = useState(0);
    const [scale,setScale] = useState(1);

    const motion = useRef<(()=>void)|null>(null);
    const audio = useRef<AudioContext|null>(null);

    function errorSound() {
        try {
            const AC = window.AudioContext ||
                (window as Window & {
                    webkitAudioContext?:typeof AudioContext
                }).webkitAudioContext;

            if (!AC) return;

            audio.current ||= new AC();

            const ctx = audio.current;

            void ctx.resume().then(() => {
                const start = ctx.currentTime + .02;

                for (const [frequency,offset,duration,volume] of [
                    [420,0,.085,.06],
                    [300,.075,.12,.06]
                ]) {
                    const oscillator = ctx.createOscillator();
                    const gain = ctx.createGain();
                    const t = start+offset;

                    oscillator.type = 'sine';
                    oscillator.frequency.value = frequency;

                    gain.gain.setValueAtTime(.0001,t);
                    gain.gain.exponentialRampToValueAtTime(volume,t+.008);
                    gain.gain.exponentialRampToValueAtTime(
                        .0001,t+duration-.005
                    );

                    oscillator.connect(gain);
                    gain.connect(ctx.destination);

                    oscillator.onended = () => {
                        oscillator.disconnect();
                        gain.disconnect();
                    };

                    oscillator.start(t);
                    oscillator.stop(t+duration);
                }
            }).catch(()=>{});
        } catch {}
    }

    function fail(message:string,ids:string[] = []) {
        setInvalid(old => [...new Set([...old,...ids])]);
        setError(message);
        errorSound();

        requestAnimationFrame(() => {
            document.getElementById('errBanner')?.scrollIntoView({
                behavior:'smooth',
                block:'nearest'
            });
        });
    }

    function clearInvalid(id:string) {
        setInvalid(old => old.filter(x=>x!==id));
    }

    function togglePassword(id:string) {
        setVisible(old =>
            old.includes(id) ? old.filter(x=>x!==id) : [...old,id]
        );
    }

    function notify(message:string) {
        setToast(message);
        setToastOpen(true);

        if (toastTimer.current) clearTimeout(toastTimer.current);

        toastTimer.current = setTimeout(
            ()=>setToastOpen(false),
            CONSTANTS.TOAST_DURATION_MS
        );
    }

    function lock() {
        if (locked.current || redirecting.current) return false;

        locked.current = true;
        setBusy(true);
        setVisible([]);
        setError('');

        return true;
    }

    function unlock() {
        if (redirecting.current) return;

        locked.current = false;
        setBusy(false);
        setLoading('');
        setStatus(null);
    }

    function begin(button:string,text:string) {
        setLoading(button);
        setLoadingText(text);
    }

    function navigate(accountRole:AccountRole) {
        redirecting.current = true;

        let target = dashboardPath(accountRole);

        const service = new URLSearchParams(location.search).get('service');

        if (
            accountRole === 'user' &&
            service &&
            CONSTANTS.SERVICE_CATEGORIES.some(x=>x===service)
        ) {
            target += '?service='+encodeURIComponent(service);
        }

        location.replace(target);
    }

    function pending(
        title='Signing in...',
        text='Please wait while we verify your account.'
    ) {
        setRing(0);
        setTick(0);
        setScale(1);
        setStatus({mode:'pending',title,text});
    }

    async function success(
        accountRole:AccountRole,
        title='Welcome back!',
        text='Successfully signed in. Opening your dashboard...'
    ) {
        redirecting.current = true;
        setStatus({mode:'success',title,text});

        const reduced =
            matchMedia('(prefers-reduced-motion: reduce)').matches;

        const duration = reduced ? 850 : 1550;

        const start = performance.now();
        const clamp = (n:number) => Math.max(0,Math.min(1,n));

        await new Promise<void>(resolve => {
            const frame = () => {
                const elapsed = performance.now()-start;

                if (reduced) {
                    setRing(1);
                    setTick(1);
                    setScale(1);
                } else {
                    setRing(clamp(elapsed/850));

                    const progress = clamp((elapsed-850)/350);

                    setTick(1-Math.pow(1-progress,3));

                    const bounce = clamp((elapsed-1200)/350);

                    setScale(
                        1+.04*(1-Math.cos(2*Math.PI*bounce))
                    );
                }

                if (elapsed >= duration) resolve();
                else requestAnimationFrame(frame);
            };

            frame();
        });

        navigate(accountRole);
    }

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        try {
            if (status && !dialog.open) dialog.showModal();
            if (!status && dialog.open) dialog.close();
        } catch {
            if (dialog.open) dialog.close();
        }
    },[status]);

    function animateSwap(update:()=>void) {
        const box = document.querySelector<HTMLElement>('.right .auth-box');

        motion.current?.();

        if (
            !box ||
            recovery ||
            matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            update();
            return;
        }

        const old = box.querySelector<HTMLElement>(
            '#fLogin.on,#fSignupUser.on,#fSignupWorker.on'
        );

        if (!old) {
            update();
            return;
        }

        const rect = box.getBoundingClientRect();
        const top = old.getBoundingClientRect().top-rect.top;

        flushSync(update);

        const next = box.querySelector<HTMLElement>(
            '#fLogin.on,#fSignupUser.on,#fSignupWorker.on'
        );

        if (!next || next===old) return;

        const end = box.getBoundingClientRect().height;
        const display = old.style.display;
        const wasInert = old.inert;

        old.inert = true;
        old.style.display = 'block';

        const animations:Animation[] = [];

        const animate = (
            node:HTMLElement,
            frames:Keyframe[],
            duration:number,
            delayMs=0
        ) => {
            const animation = node.animate(frames,{
                duration,
                delay:delayMs,
                fill:'both',
                easing:'cubic-bezier(.37,0,.3,1)'
            });

            animations.push(animation);
            return animation;
        };

        const resize = animate(box,[
            {height:rect.height+'px',position:'relative',overflow:'clip'},
            {height:end+'px',position:'relative',overflow:'clip'}
        ],440);

        const layer = {
            position:'absolute',
            left:'0px',
            right:'0px',
            top:top+'px'
        };

        const outgoing = animate(old,[
            {...layer,opacity:1},
            {...layer,opacity:0}
        ],145);

        outgoing.onfinish = () => {
            outgoing.cancel();
            old.style.display = display;
            old.inert = wasInert;
        };

        animate(next,[{opacity:0},{opacity:1}],295,145);

        const finish = () => {
            for (const animation of animations) {
                animation.onfinish = null;
                animation.cancel();
            }

            old.style.display = display;
            old.inert = wasInert;
            motion.current = null;
        };

        motion.current = finish;
        resize.onfinish = finish;
    }

    function switchRole(next:SignupRole) {
        if (locked.current || redirecting.current || recovery) return;

        setVisible([]);
        setError('');

        sessionStorage.setItem('qf_role',next);

        if (form==='signup' && next!==role) {
            animateSwap(()=>setRole(next));
        } else {
            setRole(next);
        }
    }

    function switchForm(next:AuthForm) {
        if (locked.current || redirecting.current || recovery) return;

        setVisible([]);
        setError('');

        if (next!==form) animateSwap(()=>setForm(next));
    }

    function changeSkill(next:string) {
        setSkill(next);

        if (!emergencyCategories.includes(next)) {
            setEmergencyChecked(false);
        }
    }

    function upload(input:HTMLInputElement,kind:'doc'|'photo') {
        const selected = input.files?.[0] || null;
        const validation = selected ? validateImage(selected) : null;

        const setName = kind==='doc' ? setDoc : setPhoto;

        if (!selected || validation) {
            input.value='';
            setName('');

            if (validation) fail(validation);
            return;
        }

        setError('');
        setName(selected.name);
    }

    async function loadAreas() {
        if (areasBusy.current) return;

        areasBusy.current = true;

        const previous = value('swArea');

        setAreas([]);
        setAreaState('loading');

        try {
            const {data,error} = await getBrowserClient()
                .from('areas')
                .select('id,name,lat,lng')
                .order('name',{ascending:true})
                .abortSignal(AbortSignal.timeout(10000));

            if (error) throw error;

            const rows = (data||[]) as Area[];

            setAreas(rows);
            setAreaState(rows.length ? 'ready' : 'empty');

            if (rows.length) {
                clearInvalid('swArea');

                requestAnimationFrame(() => {
                    const selector = field('swArea');

                    if (
                        selector &&
                        rows.some(x=>String(x.id)===previous)
                    ) {
                        selector.value=previous;
                    }
                });
            }
        } catch {
            setAreas([]);
            setAreaState('error');
        } finally {
            areasBusy.current=false;
        }
    }

    async function login() {
        if (!lock()) return;

        const sb = getBrowserClient();

        try {
            const email = value('lEmail').trim();
            const password = value('lPass');

            if (!email || !password) {
                fail(
                    'Please fill in all fields.',
                    [!email?'lEmail':'',!password?'lPass':''].filter(Boolean)
                );
                return;
            }

            if (!qfAuthEmailValid(email)) {
                fail('Enter a valid email address.',['lEmail']);
                return;
            }

            begin('loginBtn','Signing in…');
            pending();

            const {data,error} = await sb.auth.signInWithPassword({
                email,password
            });

            if (error) {
                const message = error.message;

                fail(
                    message.includes('Invalid login')
                        ? 'Incorrect email or password.'
                        : message.includes('not confirmed')
                            ? 'Please confirm your email first. Check your inbox.'
                            : message
                );

                return;
            }

            const resolved = await resolveRole(data.user);

            if (!resolved || !data.user) {
                fail('Could not verify your account. Please try again.');
                return;
            }

            if (resolved==='admin') {
                navigate('admin');
                return;
            }

            const {data:profile,error:profileError} = await sb
                .from(resolved==='worker'?'workers':'users')
                .select('*')
                .eq('id',data.user.id)
                .single();

            if (profileError || !profile) {
                await sb.auth.signOut({scope:'local'});

                fail(
                    'Profile not found. Retry signup with the same email and password.'
                );

                return;
            }

            if (
                resolved==='worker' &&
                profile.banned_until &&
                new Date(profile.banned_until)>new Date()
            ) {
                await sb.auth.signOut();

                const until = new Date(profile.banned_until).toLocaleString(
                    'en-IN',{dateStyle:'medium',timeStyle:'short'}
                );

                fail(
                    '🚫 This account has been suspended until '+until+
                    '. Please try again after that time.'
                );

                return;
            }

            const session:Record<string,unknown> = {
                id:data.user.id,
                email:profile.email||email,
                name:profile.name||'',
                phone:profile.phone||'',
                role:resolved
            };

            if (resolved==='worker') {
                try {
                    await sb.auth.signOut({scope:'others'});
                } catch {}

                try {
                    await sb.rpc('record_worker_session_activity',{
                        p_event_type:'login'
                    });
                } catch {}

                Object.assign(session,{
                    skill:profile.skill||'',
                    radius:profile.radius||10,
                    exp:profile.exp||0,
                    price:profile.price||'',
                    bio:profile.bio||'',
                    is_available:profile.is_available||false,
                    emergency_available:profile.emergency_available||false,
                    area:profile.area||'',
                    lat:profile.lat||null,
                    lng:profile.lng||null
                });
            }

            sessionStorage.setItem('qf_user',JSON.stringify(session));
            sessionStorage.setItem('qf_role',resolved);

            await success(resolved);
        } catch {
            fail('Request failed. Please try again.');
        } finally {
            unlock();
        }
    }

    async function signup(accountRole:SignupRole) {
        if (!lock()) return;

        const sb = getBrowserClient();

        let established = false;

        try {
            const customer = accountRole==='user';
            const prefix = customer?'su':'sw';

            const fields = customer
                ? ['suFname','suEmail','suPhone','suPass']
                : [
                    'swName','swEmail','swPhone','swSkill',
                    'swRadius','swArea','swPass'
                ];

            const missing = fields.filter(id=>!value(id).trim());

            if (missing.length) {
                fail('Please fill in all required fields.',missing);
                return;
            }

            const name = customer
                ? (value('suFname').trim()+' '+value('suLname').trim()).trim()
                : value('swName').trim();

            const email = value(prefix+'Email').trim();
            const phone = value(prefix+'Phone').trim();
            const password = value(prefix+'Pass');
            const preferredLanguage = value(prefix+'Lang')||'en';

            if (password.length<CONSTANTS.MIN_PASSWORD_LENGTH) {
                fail('Password must be at least 6 characters.');
                return;
            }

            if (!qfAuthEmailValid(email)) {
                fail('Enter a valid email address.',[prefix+'Email']);
                return;
            }

            if (!qfAuthPhoneValid(phone)) {
                fail('Enter a valid Indian mobile number.',[prefix+'Phone']);
                return;
            }

            const workerSkill = value('swSkill').trim();
            const radius = Number(value('swRadius'));

            const area = areas.find(
                x=>String(x.id)===value('swArea')
            );

            const expValue = value('swExp').trim();
            const expNumber = Number(expValue);

            const documentFile = file('swDocFile');
            const photoFile = file('swPhotoFile');

            if (!customer) {
                if (
                    !Number.isInteger(radius) ||
                    radius<1 ||
                    radius>100
                ) {
                    fail(
                        'Work radius must be a whole number from 1 to 100 km.',
                        ['swRadius']
                    );
                    return;
                }

                if (!area) {
                    fail('Please select a valid area.',['swArea']);
                    return;
                }

                if (
                    !expValue ||
                    !Number.isFinite(expNumber) ||
                    expNumber<0 ||
                    expNumber>80
                ) {
                    fail(
                        'Enter experience between 0 and 80 years, e.g. 0.5 or 3.',
                        ['swExp']
                    );
                    return;
                }

                if (!documentFile) {
                    fail('Please upload a fictional sample ID image.');
                    return;
                }

                const docError = validateImage(documentFile);

                if (docError) {
                    fail('Sample ID image: '+docError);
                    return;
                }

                if (!photoFile) {
                    fail('Please upload a profile photo.');
                    return;
                }

                const photoError = validateImage(photoFile);

                if (photoError) {
                    fail('Profile photo: '+photoError);
                    return;
                }
            }

            begin(
                customer?'signupUserBtn':'signupWorkerBtn',
                customer?'Creating account…':'Registering…'
            );

            pending('Creating account...','Setting up your profile...');

            const result = await createOrResume(
                email,password,name,accountRole
            );

            if ('error' in result) {
                fail(result.error);
                return;
            }

            established=true;

            const uid = result.uid;

            const session:Record<string,unknown> = {
                id:uid,email,name,phone,role:accountRole
            };

            if (customer) {
                const {error} = await sb.from('users').insert({
                    id:uid,
                    email,
                    name,
                    phone,
                    role:'user',
                    preferred_language:preferredLanguage
                });

                if (error) {
                    throw new Error(
                        'Profile save failed. Retry registration with the same email and password.'
                    );
                }
            } else {
                if (!area || !documentFile || !photoFile) {
                    throw new Error('Professional registration details missing.');
                }

                const images = await saveWorkerImages(
                    uid,documentFile,photoFile
                );

                const emergencyAvailable =
                    emergencyCategories.includes(workerSkill) &&
                    emergencyChecked;

                const workerProfile = {
                    id:uid,
                    name,
                    phone,
                    skill:workerSkill,
                    radius,
                    exp:String(expNumber),
                    is_available:false,
                    rating:0,
                    total_jobs:0,
                    emergency_available:emergencyAvailable,
                    area:area.name,
                    lat:area.lat,
                    lng:area.lng,
                    document_url:images.docUrl,
                    document_name:images.docName,
                    profile_photo_url:images.photoUrl,
                    preferred_language:preferredLanguage
                };

                const {error} = await sb.from('workers').insert(
                    workerProfile
                );

                if (error) {
                    throw new Error(
                        error.message.includes(
                            'already registered under a different account role'
                        )
                            ? 'This phone number is already linked to a customer account. A professional account must use a different phone number.'
                            : 'Professional profile save failed: '+error.message
                    );
                }

                Object.assign(session,{
                    skill:workerSkill,
                    radius,
                    exp:String(expNumber),
                    emergency_available:emergencyAvailable,
                    area:area.name,
                    lat:area.lat,
                    lng:area.lng
                });
            }

            sessionStorage.setItem('qf_user',JSON.stringify(session));
            sessionStorage.setItem('qf_role',accountRole);

            await success(
                accountRole,
                'Account created!',
                'Opening your dashboard...'
            );
        } catch (exception) {
            if (established) {
                await sb.auth.signOut({scope:'local'});
            }

            fail(
                exception instanceof Error
                    ? exception.message
                    : 'Request failed. Please try again.'
            );
        } finally {
            unlock();
        }
    }

    async function forgot() {
        if (recovery || !lock()) return;

        try {
            const email = value('lEmail').trim();

            if (!qfAuthEmailValid(email)) {
                fail(
                    'Enter your valid email address above first.',
                    ['lEmail']
                );
                return;
            }

            const {error} = await getBrowserClient().auth
                .resetPasswordForEmail(email,{
                    redirectTo:location.origin+
                        location.pathname+'?recovery=1'
                });

            if (error) throw error;

            notify(
                'If an account exists, a reset link has been sent. Check your inbox.'
            );
        } catch {
            fail(
                'Could not send the reset request. Please wait and try again.'
            );
        } finally {
            unlock();
        }
    }

    async function initRecovery() {
        const sb = getBrowserClient();

        const hash = new URLSearchParams(location.hash.slice(1));
        const query = new URLSearchParams(location.search);

        const access = hash.get('access_token');
        const refresh = hash.get('refresh_token');
        const code = query.get('code');

        history.replaceState(null,'',location.pathname+'?recovery=1');

        let established=false;

        try {
            let result;

            if (hash.get('type')==='recovery' && access && refresh) {
                result = await sb.auth.setSession({
                    access_token:access,
                    refresh_token:refresh
                });
            } else if (query.get('recovery')==='1' && code) {
                result = await sb.auth.exchangeCodeForSession(code);
            } else {
                throw new Error('Missing recovery session');
            }

            const uid = result.data.session?.user.id;

            if (result.error || !uid) {
                throw new Error('Invalid recovery session');
            }

            established=true;

            const {data,error} = await sb.auth.getUser();

            if (error || data.user?.id!==uid) {
                throw new Error('Recovery verification failed');
            }

            recoveryId.current=uid;
            setRecoveryReady(true);
            setRecoverySub('Choose and confirm your new password.');
        } catch {
            if (established) {
                await sb.auth.signOut({scope:'local'});
            }

            setRecoverySub('Request a new password reset link.');
            fail('This password reset link is invalid or expired.');
        }
    }

    async function exitRecovery() {
        if (!lock()) return;

        try {
            if (recoveryId.current) {
                const {error} = await getBrowserClient()
                    .auth.signOut({scope:'local'});

                if (error) throw error;
            }

            recoveryId.current=null;
            setRecoveryReady(false);

            sessionStorage.removeItem('qf_user');
            sessionStorage.removeItem('qf_role');

            redirecting.current=true;
            location.replace(location.pathname);
        } catch {
            fail(
                'Could not sign out. Please try returning to Sign In again.'
            );
        } finally {
            unlock();
        }
    }

    async function reset() {
        if (!recoveryId.current || !lock()) return;

        let done=false;

        try {
            const password = value('resetPass');

            if (
                password.length<CONSTANTS.MIN_PASSWORD_LENGTH ||
                !password.trim()
            ) {
                fail(
                    'Password must be at least 6 characters.',
                    ['resetPass']
                );
                return;
            }

            if (password!==value('resetPassConfirm')) {
                fail('Passwords do not match.',['resetPassConfirm']);
                return;
            }

            begin('resetPasswordBtn','Updating…');

            const sb = getBrowserClient();

            const {data,error} = await sb.auth.getUser();

            if (error || data.user?.id!==recoveryId.current) {
                recoveryId.current=null;
                setRecoveryReady(false);

                throw new Error('Recovery session expired');
            }

            const {error:updateError} = await sb.auth.updateUser({
                password
            });

            if (updateError) throw updateError;

            const p = field('resetPass');
            const c = field('resetPassConfirm');

            if (p) p.value='';
            if (c) c.value='';

            setRecoveryReady(false);
            notify('Password updated successfully.');
            done=true;
        } catch {
            fail(
                'Could not update password. Check the reset link and choose a new password.'
            );
        } finally {
            unlock();
        }

        if (done) await exitRecovery();
    }

    useEffect(() => {
        if (initialized.current) return;
        initialized.current=true;

        const query = new URLSearchParams(location.search);
        const hash = new URLSearchParams(location.hash.slice(1));

        const isRecovery =
            query.get('recovery')==='1' ||
            hash.get('type')==='recovery';

        const initialRole =
            (query.get('role')||sessionStorage.getItem('qf_role'))==='worker'
                ? 'worker'
                : 'user';

        setRole(initialRole);
        sessionStorage.setItem('qf_role',initialRole);
        setForm(query.get('form')==='signup'?'signup':'login');

        const language =
            navigator.language.toLowerCase().split('-')[0]==='hi'
                ? 'hinglish'
                : 'en';

        for (const id of ['suLang','swLang']) {
            const item = field(id);
            if (item) item.value=language;
        }

        if (isRecovery) {
            setRecovery(true);
            locked.current=true;
            setBusy(true);

            void initRecovery().finally(unlock);
        } else {
            void loadAreas();

            locked.current=true;
            setBusy(true);

            void (async () => {
                try {
                    const {data,error} = await getBrowserClient()
                        .auth.getSession();

                    if (error || !data.session?.user) return;

                    const accountRole = await resolveRole(
                        data.session.user
                    );

                    if (accountRole) navigate(accountRole);
                    else fail(
                        'Could not verify your account. Please sign in again.'
                    );
                } catch {
                    fail(
                        'Could not verify your account. Please sign in again.'
                    );
                } finally {
                    unlock();
                }
            })();
        }
    },[]);

    useEffect(() => {
        const hide = () => setVisible([]);

        const visibility = () => {
            if (document.hidden) hide();
        };

        window.addEventListener('pagehide',hide);
        window.addEventListener('pageshow',hide);
        document.addEventListener('visibilitychange',visibility);

        return () => {
            window.removeEventListener('pagehide',hide);
            window.removeEventListener('pageshow',hide);
            document.removeEventListener('visibilitychange',visibility);
        };
    },[]);

    const titles = {
        user:{
            login:'Welcome back',
            signup:'Create your account'
        },
        worker:{
            login:'Professional sign in',
            signup:'Join as a Professional'
        }
    };

    const subtitles = {
        user:{
            login:'Sign in to book services near you.',
            signup:'Set up your account in seconds.'
        },
        worker:{
            login:'Sign in to see job requests near you.',
            signup:'Register to start receiving local jobs.'
        }
    };

    const areaPlaceholder = {
        loading:'Loading areas…',
        ready:'Select your area…',
        empty:'No service areas available',
        error:'Could not load areas'
    }[areaState];

    const areaNote = {
        loading:'Loading service areas…',
        ready:'',
        empty:'No service areas are currently configured.',
        error:'Could not load service areas. Please retry.'
    }[areaState];

    return {
        role,form,recovery,recoveryReady,
        busy,error,invalid,visible,
        loading,loadingText,
        areas,areaState,areaPlaceholder,areaNote,
        emergency,emergencyChecked,setEmergencyChecked,
        doc,photo,toast,toastOpen,status,dialogRef,
        ring,tick,scale,
        title:recovery?'Reset your password':titles[role][form],
        subtitle:recovery?recoverySub:subtitles[role][form],
        tab,clearInvalid,togglePassword,
        switchRole,switchForm,changeSkill,upload,loadAreas,
        login,signup,forgot,reset,exitRecovery
    };
}
