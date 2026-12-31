'use client';
import LegalLinks from '../legal-links';
import { qfSvgText } from "@/lib/original-svg-icons";


import {
 useEffect,
 useRef,
 useState,
 type MouseEvent,
 type ReactNode
} from 'react';

import { ThemeToggle } from '../theme-provider';
import { getBrowserClient } from '../../lib/supabase';
import { resolveRole } from '../../lib/auth';
import { dashboardPath } from '../../lib/routes';
import { CONSTANTS } from '../../lib/constants';

function Navigation() {
 const [open,setOpen]=useState(false);
 const count=useRef(0);
 const timer=useRef<ReturnType<typeof setTimeout> | null>(null);

 useEffect(()=>{
  function resize(){
   if(window.innerWidth>900)setOpen(false);
  }

  window.addEventListener('resize',resize);

  return ()=>{
   window.removeEventListener('resize',resize);
   if(timer.current!==null)clearTimeout(timer.current);
  };
 },[]);

 function logoClick(event:MouseEvent<HTMLAnchorElement>){
  if(timer.current!==null){
   clearTimeout(timer.current);
   timer.current=null;
  }

  if(!event.shiftKey){
   count.current=0;
   return;
  }

  event.preventDefault();
  count.current++;

  if(count.current===3){
   count.current=0;
   try{
    sessionStorage.setItem('qf_admin_entry_v1',String(Date.now()));
}catch{return;}
window.location.href='/admin';
   return;
  }

  timer.current=setTimeout(()=>{
   count.current=0;
   timer.current=null;
  },CONSTANTS.LOGO_EASTER_EGG_WINDOW_MS);
 }

 return (<>
 <nav>
  <a className="logo" href="/landing.html" onClick={logoClick}>
    <div className="logo-mark">Q</div>
    <span className="logo-text">Quick<span>Fix</span></span>
  </a>
  <div className={open ? "nav-right open" : "nav-right"} id="navRight" onClick={event => { if (event.target instanceof Element && event.target.closest("a")) setOpen(false); }}>
    <ThemeToggle />
    <a className="nav-dash" id="navDash" href="#">My Dashboard →</a>
    <a className="nav-cta" href="/auth.html">Get Started →</a>
  </div>
  <button className={open ? "nav-toggle active" : "nav-toggle"} id="navToggle" onClick={() => setOpen(value => !value)} aria-label="Toggle menu" aria-expanded={open} aria-controls="navRight">
    <span></span><span></span><span></span>
  </button>
</nav>
 <div
  className={open ? 'nav-overlay open' : 'nav-overlay'}
  id="navOverlay"
  onClick={()=>setOpen(false)}
 ></div>
 </>);
}

function Reveal({
 className,
 children
}:{
 className:string;
 children:ReactNode
}){
 const ref=useRef<HTMLDivElement>(null);
 const [ready,setReady]=useState(false);
 const [visible,setVisible]=useState(false);

 useEffect(()=>{
  const element=ref.current;

  if(
   !element ||
   !('IntersectionObserver' in window) ||
   window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )return;

  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){
    setVisible(true);
    observer.disconnect();
   }
  },{threshold:0.15});

  setReady(true);
  observer.observe(element);

  return ()=>observer.disconnect();
 },[]);

 return (
  <div
   ref={ref}
   className={
    className+' reveal'+
    (ready?' qf-reveal-ready':'')+
    (visible?' on':'')
   }
  >
   {qfSvgText((children))}
  </div>
 );
}

function IconDefinitions() {
 return (
<svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
  <defs>
    <symbol id="i-home" viewBox="0 0 24 24"><path d="M4 11 12 4l8 7"/><path d="M6 10v9.5h12V10M10 19.5v-5h4v5"/></symbol>
    <symbol id="i-wrench" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></symbol>
    <symbol id="i-bolt" viewBox="0 0 24 24"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z"/></symbol>
    <symbol id="i-saw" viewBox="0 0 24 24"><path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"/></symbol>
    <symbol id="i-palette" viewBox="0 0 24 24"><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-1 1.5-2.2-.5-1.2.2-2.3 1.6-2.3H17a3.5 3.5 0 0 0 3.5-3.5C20.5 7 16.8 3.5 12 3.5Z"/><path d="M7.5 11h.01M10 7.5h.01M14.5 7.5h.01"/></symbol>
    <symbol id="i-broom" viewBox="0 0 24 24"><path d="m16 22-1-4"/><path d="M19 14a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2h-3a1 1 0 0 1-1-1V4a2 2 0 0 0-4 0v5a1 1 0 0 1-1 1H6a2 2 0 0 0-2 2v1a1 1 0 0 0 1 1"/><path d="M19 14H5l-1.973 6.767A1 1 0 0 0 4 22h16a1 1 0 0 0 .973-1.233z"/><path d="m8 22 1-4"/></symbol>
    <symbol id="i-brick" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M3.5 9.7h17M3.5 14.3h17M10 5v4.7M15 9.7v4.6M8 14.3V19"/></symbol>
    <symbol id="i-bug" viewBox="0 0 24 24"><ellipse cx="12" cy="13.5" rx="4" ry="5.5"/><path d="M9.5 8.5a2.5 2.5 0 0 1 5 0M8 11 4.5 9M16 11l3.5-2M8 14H4M16 14h4M8.5 17.5 5 19.5M15.5 17.5l3.5 2M12 8v11"/></symbol>
    <symbol id="i-plug" viewBox="0 0 24 24"><path d="M9 3.5v5M15 3.5v5"/><path d="M6.5 8.5h11v3a5.5 5.5 0 0 1-11 0v-3Z"/><path d="M12 17v3.5"/></symbol>
    <symbol id="i-key" viewBox="0 0 24 24"><circle cx="8" cy="14.5" r="4"/><path d="m11 11.5 8.5-8.5M16 6l2.5 2.5M13.5 8.5l2 2"/></symbol>
    <symbol id="i-box" viewBox="0 0 24 24"><path d="M12 3.5 20 8v8l-8 4.5L4 16V8l8-4.5Z"/><path d="m4 8 8 4.5L20 8M12 12.5v8"/></symbol>
    <symbol id="i-search" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></symbol>
    <symbol id="i-cal" viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 3v3M16 3v3"/></symbol>
    <symbol id="i-signal" viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2"/></symbol>
    <symbol id="i-check-c" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.3 2.5 2.5 4.5-5"/></symbol>
    <symbol id="i-heart" viewBox="0 0 24 24"><ellipse cx="12" cy="18" rx="7.5" ry="3"/><ellipse cx="12" cy="12.2" rx="5.5" ry="2.6"/><ellipse cx="12" cy="7.2" rx="3.5" ry="2.2"/></symbol>
  </defs>
</svg>
 );
}

function Hero() {
 return (
<section className="hero">
  <div className="hero-badge"><span className="pulse"></span>Home services platform</div>
  <h1>Your home fixed,<br/><span className="accent">on demand</span></h1>
  <p className="hero-sub">Try home service booking. Compare quotes and track jobs. No real payments.</p>
  <div className="path-wrap">
    <a className="path-card path-user" href="/customer">
      <span className="card-icon"><svg className="ic" aria-hidden="true"><use href="#i-home"/></svg></span>
      <span className="card-tag">For Homeowners</span>
      <h2 className="card-title">I Need a Service</h2>
      <p className="card-desc">Find a home repair or household service.</p>
      <ul className="card-perks">
        <li><span className="perk-dot"></span>Compare quotes before booking</li>
        <li><span className="perk-dot"></span>Live tracking &amp; arrival code</li>
        <li><span className="perk-dot"></span>Simulated payments</li>
        <li><span className="perk-dot"></span>Rate after every job</li>
      </ul>
      <span className="card-btn">Book a Service <i className="card-arrow">→</i></span>
    </a>
    <a className="path-card path-worker" href="/auth.html?role=worker">
      <span className="card-icon"><svg className="ic" aria-hidden="true"><use href="#i-wrench"/></svg></span>
      <span className="card-tag">For Professionals</span>
      <h2 className="card-title">I Want to Work</h2>
      <p className="card-desc">Receive test jobs based on your skills and location.</p>
      <ul className="card-perks">
        <li><span className="perk-dot"></span>Find jobs that match your skills</li>
        <li><span className="perk-dot"></span>Set how far you can travel</li>
        <li><span className="perk-dot"></span>Manage your availability</li>
        <li><span className="perk-dot"></span>Track your earnings</li>
      </ul>
      <span className="card-btn">Join as Professional <i className="card-arrow">→</i></span>
    </a>
  </div>
  <div className="stats-strip">
    <div className="stat-item"><span className="stat-num">4.9★</span><span className="stat-lbl">Avg Rating</span></div>
    <div className="stat-div"></div>
    <div className="stat-item"><span className="stat-num">2k+</span><span className="stat-lbl">Jobs Done</span></div>
    <div className="stat-div"></div>
    <div className="stat-item"><span className="stat-num">2 min</span><span className="stat-lbl">Acceptance</span></div>
    <div className="stat-div"></div>
    <div className="stat-item"><span className="stat-num">24/7</span><span className="stat-lbl">Emergency</span></div>
  </div>
</section>
 );
}

function HowItWorks() {
 return (
<Reveal className="section"><span className="section-label">How It Works</span>
  <h2 className="section-title">Book in 3 steps</h2>
  <p className="section-sub">See how a test booking works.</p>
  <div className="steps-grid">
    <div className="step-card"><span className="step-ico"><svg className="ic" aria-hidden="true"><use href="#i-search"/></svg></span><span className="step-number">STEP 1</span><h3 className="step-title">Describe your issue</h3><p className="step-desc">Choose a service. Add details and send your request.</p></div>
    <div className="step-card"><span className="step-ico"><svg className="ic" aria-hidden="true"><use href="#i-signal"/></svg></span><span className="step-number">STEP 2</span><h3 className="step-title">Compare &amp; negotiate</h3><p className="step-desc">Review quotes and negotiate up to 3 rounds before booking.</p></div>
    <div className="step-card"><span className="step-ico"><svg className="ic" aria-hidden="true"><use href="#i-check-c"/></svg></span><span className="step-number">STEP 3</span><h3 className="step-title">Confirm &amp; track</h3><p className="step-desc">Complete simulated checkout. Track arrival, use a one-time password (OTP) to start the job, then rate it.</p></div>
  </div></Reveal>
 );
}

function Services() {
 return (
<Reveal className="section section-flush"><span className="section-label">Services</span>
  <h2 className="section-title">Home services,<br/>one platform</h2>
  <p className="section-sub">Browse all 12 service categories. Service requests are for testing only.</p>
  <div className="services-grid">
    <a className="svc-pill" href="/customer?service=Electrician"><span className="svc-pill-ico"><svg className="ic" aria-hidden="true"><use href="#i-bolt"/></svg></span><span className="svc-pill-lbl">Electrician</span></a>
    <a className="svc-pill" href="/customer?service=Plumber"><span className="svc-pill-ico"><svg className="ic" aria-hidden="true"><use href="#i-wrench"/></svg></span><span className="svc-pill-lbl">Plumber</span></a>
    <a className="svc-pill" href="/customer?service=Carpenter"><span className="svc-pill-ico"><svg className="ic" aria-hidden="true"><use href="#i-saw"/></svg></span><span className="svc-pill-lbl">Carpenter</span></a>    <a className="svc-pill" href="/customer?service=Painter"><span className="svc-pill-ico"><svg className="ic" aria-hidden="true"><use href="#i-palette"/></svg></span><span className="svc-pill-lbl">Painter</span></a>    <a className="svc-pill" href="/customer?service=Cleaner"><span className="svc-pill-ico"><svg className="ic" aria-hidden="true"><use href="#i-broom"/></svg></span><span className="svc-pill-lbl">Cleaner</span></a>    <a className="svc-pill" href="/customer?service=Mason"><span className="svc-pill-ico"><svg className="ic" aria-hidden="true"><use href="#i-brick"/></svg></span><span className="svc-pill-lbl">Mason</span></a>    <a className="svc-pill" href="/customer?service=Pest%20Control"><span className="svc-pill-ico"><svg className="ic" aria-hidden="true"><use href="#i-bug"/></svg></span><span className="svc-pill-lbl">Pest Control</span></a>    <a className="svc-pill" href="/customer?service=Appliance%20Repair"><span className="svc-pill-ico"><svg className="ic" aria-hidden="true"><use href="#i-plug"/></svg></span><span className="svc-pill-lbl">Appliance Repair</span></a>    <a className="svc-pill" href="/customer?service=Locksmith"><span className="svc-pill-ico"><svg className="ic" aria-hidden="true"><use href="#i-key"/></svg></span><span className="svc-pill-lbl">Locksmith</span></a>    <a className="svc-pill" href="/customer?service=Packers%20%26%20Movers"><span className="svc-pill-ico"><svg className="ic" aria-hidden="true"><use href="#i-box"/></svg></span><span className="svc-pill-lbl">Packers &amp; Movers</span></a>    <a className="svc-pill" href="/customer?service=Househelp"><span className="svc-pill-ico"><svg className="ic" aria-hidden="true"><use href="#i-home"/></svg></span><span className="svc-pill-lbl">Househelp</span></a>
    <a className="svc-pill" href="/customer?service=Massage%20%26%20Wellness"><span className="svc-pill-ico"><svg className="ic" aria-hidden="true"><use href="#i-heart"/></svg></span><span className="svc-pill-lbl">Massage &amp; Wellness</span></a>
  </div></Reveal>
 );
}

function Footer() {
 return (
<footer>
  <p className="footer-brand"><strong>QuickFix</strong></p>
  <p>
    <a href="/customer">Book a Service</a>
    <a href="/auth.html?role=worker">Join as Professional</a>
  </p>
  <p className="footer-copy">© 2026 QuickFix · Home Service Booking Platform</p>
  <LegalLinks/></footer>
 );
}


export default function LandingPage(){
 useEffect(()=>{
  let active=true;

  try{
   const role=new URLSearchParams(window.location.search).get('role');
   if(role)sessionStorage.setItem('qf_role',role);
  }catch{}

  async function restore(){
   try{
    const {data:{session},error}=
     await getBrowserClient().auth.getSession();

    if(!active || error || !session?.user)return;

    const role=await resolveRole(session.user);

    if(active && (role==='user'||role==='worker')){
     window.location.replace(dashboardPath(role));
    }
   }catch(error){
    console.warn('Session restoration failed:',error);
   }
  }

  void restore();

  return ()=>{active=false};
 },[]);

 return <>
  <a className="qf-skip-link" href="#main">Skip to main content</a>
  <Navigation/>
  <IconDefinitions/>
  <main id="main" tabIndex={-1}>
   <Hero/>
   <HowItWorks/>
   <Services/>
  <div className="section section-flush qfs"><span className="section-label">FAQ</span><h2 className="section-title">Frequently asked questions</h2><p className="section-sub">Quick answers about booking with QuickFix.</p>
<div className="hp-faq">
        <details name="hp-faq">
          <summary>What is QuickFix?</summary>
          <p>QuickFix is a personal hobby project that demonstrates home service booking across 12 categories. It has no real service coverage. Test bookings depend on registered test accounts and locations. Use test data only. No real payments are made.</p>
        </details>
        <details name="hp-faq" open={true}>
          <summary>How do I book a professional?</summary>
          <p>Choose a service and describe the problem. Send your request. When professionals send quotes, choose the offer you prefer.</p>
        </details>
        <details name="hp-faq">
          <summary>Can I negotiate the price?</summary>
          <p>Yes. You can negotiate privately for up to 3 rounds. A quote is the service price before extra fees or benefits.</p>
        </details>
        <details name="hp-faq">
          <summary>What extra charges can apply?</summary>
          <p>The professional receives the agreed quotation. Platform and convenience fees are shown separately. Emergency fee rates and optional preferred professional charges may apply. No visiting fee is added to new quotations.</p>
        </details>
        <details name="hp-faq">
          <summary>What are Emergency Hours?</summary>
          <p>8:30 PM to 8:30 AM IST: Electrician, Plumber, Locksmith, Appliance Repair, Househelp and Cleaner professionals can receive emergency requests if opted in and eligible. All categories can receive normal requests during daytime, if professionals are available.</p>
        </details>
        <details name="hp-faq">
          <summary>How can I pay?</summary>
          <p>Choose simulated Google Pay or cash. No money is charged or collected.</p>
        </details>
        <details name="hp-faq">
          <summary>Can I cancel a booking?</summary>
          <p>Yes. Open My Bookings and select Cancel on an accepted, confirmed or scheduled booking. Cancel for free up to 10 minutes before the service.</p>
        </details>
        <details name="hp-faq">
          <summary>How do I know the professional has arrived?</summary>
          <p>Track arrival in My Bookings. Confirm arrival with a one-time password (OTP) before work starts.</p>
        </details>
        <details name="hp-faq">
          <summary>What are Offers and Passes?</summary>
          <p>Find limited-time service passes under Offers. Your purchases appear under My Passes. No real money is charged.</p>
        </details>
      </div>
</div>
</main>
  <Footer/>
 </>;
}
