'use client';
import LegalLinks from '../legal-links';
import { qfSvgText } from "@/lib/original-svg-icons";


import {ThemeToggle} from '../theme-provider';
import {useCustomerHome} from './use-customer-home';
import BookingPage from './booking-page';
import RequestsPage from './requests-page';
import BookingsPage from './bookings-page';
import CustomerExtras from './customer-extras';

export default function CustomerHome({initialTime}:{initialTime:string}){
    const a=useCustomerHome(initialTime);

    return <>
<a className="qf-skip-link" href="#main">Skip to main content</a>

<nav>
  <svg width="0" height="0" style={{position:"absolute"}} aria-hidden="true" focusable="false">
    <defs>
      <symbol id="i-home" viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/></symbol>
      <symbol id="i-cal" viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 3v3M16 3v3"/></symbol>
      <symbol id="i-req" viewBox="0 0 24 24"><path d="M7 3.5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z"/><path d="M9 9h6M9 13h6M9 17h3"/></symbol>
      <symbol id="i-gift" viewBox="0 0 24 24"><rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V20h14v-7.5M12 8.5V20"/><path d="M12 8.5C10 8.5 8 8 8 6.2 8 4.9 9 4 10.2 4 11.5 4 12 6 12 8.5Zm0 0c2 0 4-.5 4-2.3C16 4.9 15 4 13.8 4 12.5 4 12 6 12 8.5Z"/></symbol>
      <symbol id="i-ticket" viewBox="0 0 24 24"><path d="M3 9a2 2 0 0 0 0 6v2.5A1.5 1.5 0 0 0 4.5 19h15a1.5 1.5 0 0 0 1.5-1.5V15a2 2 0 0 1 0-6V6.5A1.5 1.5 0 0 0 19.5 5h-15A1.5 1.5 0 0 0 3 6.5Z"/><path d="M14 5v14" strokeDasharray="2 2.5"/></symbol>
      <symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></symbol>
      <symbol id="i-wallet" viewBox="0 0 24 24"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><path d="M4 7.5V17a2 2 0 0 0 2 2h12.5a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 18.5 8H6.5A2.5 2.5 0 0 1 4 7.5Z"/><circle cx="16" cy="13.5" r="1"/></symbol>
      <symbol id="i-back" viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></symbol>
      <symbol id="i-phone" viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></symbol>
      <symbol id="i-out" viewBox="0 0 24 24"><path d="M9 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H9"/><path d="M16 8l4 4-4 4M20 12H9.5"/></symbol>
      <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
      <symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
      <symbol id="i-chev" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
      <symbol id="i-alert" viewBox="0 0 24 24"><path d="M12 3.5 2.5 20h19L12 3.5Z"/><path d="M12 10v4.5M12 17.5v.01"/></symbol>
      <symbol id="i-chat" viewBox="0 0 24 24"><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/></symbol>
      <symbol id="i-lock" viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 15v2"/></symbol>
      <symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></symbol>
      <symbol id="i-swap" viewBox="0 0 24 24"><path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/></symbol>
      <symbol id="i-check" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.5 2.5 4.5-5"/></symbol>
      <symbol id="i-coin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/></symbol>
      <symbol id="i-bolt" viewBox="0 0 24 24"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z"/></symbol>
      <symbol id="i-wrench" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></symbol>
      <symbol id="i-hammer" viewBox="0 0 24 24"><path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"/></symbol>
      <symbol id="i-roller" viewBox="0 0 24 24"><rect x="4" y="4" width="14" height="5" rx="1.5"/><path d="M18 6.5h2v5H12v3"/><rect x="10.5" y="14.5" width="3" height="6" rx="1"/></symbol>
      <symbol id="i-broom" viewBox="0 0 24 24"><path d="m16 22-1-4"/><path d="M19 14a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2h-3a1 1 0 0 1-1-1V4a2 2 0 0 0-4 0v5a1 1 0 0 1-1 1H6a2 2 0 0 0-2 2v1a1 1 0 0 0 1 1"/><path d="M19 14H5l-1.973 6.767A1 1 0 0 0 4 22h16a1 1 0 0 0 .973-1.233z"/><path d="m8 22 1-4"/></symbol>
      <symbol id="i-bricks" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M3.5 9.7h17M3.5 14.3h17M10 5v4.7M15 9.7v4.6M8 14.3V19"/></symbol>
      <symbol id="i-bug" viewBox="0 0 24 24"><ellipse cx="12" cy="14" rx="4" ry="5.5"/><path d="M12 8.5v11M9.5 5l1.5 2.5M14.5 5 13 7.5M3.5 12.5 8 13M3.5 18l4.7-2M20.5 12.5 16 13M20.5 18l-4.7-2"/></symbol>
      <symbol id="i-plug" viewBox="0 0 24 24"><path d="M9 3.5v5M15 3.5v5"/><path d="M6.5 8.5h11V12a5.5 5.5 0 0 1-11 0V8.5Z"/><path d="M12 17.5v3"/></symbol>
      <symbol id="i-key" viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3M14 9l2 2"/></symbol>
      <symbol id="i-box" viewBox="0 0 24 24"><path d="M12 3 20.5 7.5v9L12 21l-8.5-4.5v-9L12 3Z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/></symbol>
      <symbol id="i-heart" viewBox="0 0 24 24"><ellipse cx="12" cy="18" rx="7.5" ry="3"/><ellipse cx="12" cy="12.2" rx="5.5" ry="2.6"/><ellipse cx="12" cy="7.2" rx="3.5" ry="2.2"/></symbol>
      <symbol id="i-tag" viewBox="0 0 24 24"><path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7a1 1 0 0 1 .7.3l7.6 7.6a1 1 0 0 1 0 1.4l-7.7 7.7a1 1 0 0 1-1.4 0L3.8 12.9a1 1 0 0 1-.3-.7Z"/><circle cx="8" cy="8" r="1.2"/></symbol>
    </defs>
  </svg>
  <div className="navi">
    <button className="hbg" onClick={a.toggleMenu} aria-controls="navLinks" aria-expanded={a.menu} aria-label={a.menu?"Close menu":"Open menu"}><span></span><span></span><span></span></button>
    <div className="logo" onClick={()=>a.goPage('home')}><div className="lgmk">Q</div><span className="lgtx">Quick<span>Fix</span></span></div>
    <div id="navOverlay" onClick={a.toggleMenu} className={a.cls("nav-overlay",a.menu,"on")}></div>
    <div id="navLinks" className={a.cls("navlinks",a.menu,"open")} inert={a.mobile&&!a.menu}>
      <div className="nav-head">
        <div className="nav-brand"><div className="lgmk">Q</div><span className="lgtx">Quick<span>Fix</span></span></div>
        <button className="nav-close" onClick={a.toggleMenu} aria-label="Close menu"><svg className="ic" aria-hidden="true"><use href="#i-x"/></svg></button>
      </div>
      <button className={a.cls("nl",a.view==="home","on")} data-pg="home" onClick={()=>a.goPage('home')}><svg className="ic" aria-hidden="true"><use href="#i-home"/></svg>Home</button>
      <button className={a.cls("nl",a.view==="bookings","on")} onClick={()=>a.goPage('bookings')} data-pg="bookings"><svg className="ic" aria-hidden="true"><use href="#i-cal"/></svg>My Bookings</button>
      <button className={a.cls("nl",a.view==="requests","on")} data-pg="requests" onClick={()=>a.goPage('requests')}><svg className="ic" aria-hidden="true"><use href="#i-req"/></svg>My Service Requests</button>
      <button type="button" className={a.cls("nl",a.view==="favourites","on")} data-pg="favourites" onClick={()=>a.goPage('favourites')}><svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>My Favourites</button>
      <button className={a.cls("nl",a.view==="offers","on")} onClick={()=>a.goPage('offers')} data-pg="offers"><svg className="ic" aria-hidden="true"><use href="#i-gift"/></svg>Offers</button>
      <button className={a.cls("nl",a.view==="passes","on")} onClick={()=>a.goPage('passes')} data-pg="passes"><svg className="ic" aria-hidden="true"><use href="#i-ticket"/></svg>My Passes</button>
      <div id="navAcct" className={a.cls("nav-acct",a.account,"open")}>
        <button className="nl nav-acct-btn" id="navAcctBtn" onClick={e=>{e.stopPropagation();a.toggleAccount()}} aria-haspopup="true" aria-expanded={a.account}><svg className="ic" aria-hidden="true"><use href="#i-user"/></svg>Account<svg className="ic" aria-hidden="true"><use href="#i-chev"/></svg></button>
        <div className="nav-acct-menu" id="navAcctMenu">
          <div className="nav-sec">Account</div>
          <button className={a.cls("nl",a.view==="account","on")} onClick={()=>a.goPage('account')} data-pg="account"><svg className="ic" aria-hidden="true"><use href="#i-user"/></svg>Profile</button>
          <button className="nl" onClick={()=>a.goPage('wallet')}><svg className="ic" aria-hidden="true"><use href="#i-wallet"/></svg>Quick Wallet</button>
          <a className="nl nl-back qf-static-text-decoration-color" href="/landing.html"><svg className="ic" aria-hidden="true"><use href="#i-back"/></svg>Back to Home</a>
          <button className="nl" onClick={()=>a.askLogout('others')}><svg className="ic" aria-hidden="true"><use href="#i-phone"/></svg>Sign out other devices</button>
          <button className="nl nl-signout qf-static-color" onClick={()=>a.askLogout('all')}><svg className="ic" aria-hidden="true"><use href="#i-out"/></svg>Sign Out</button>
        </div>
      </div>
      <button className="nl ncta" onClick={a.bookNow}><svg className="ic" aria-hidden="true"><use href="#i-plus"/></svg>Book Now</button>
    </div>
    <div className="qf-static-display-align-items">
      <ThemeToggle className="qf-theme-btn theme-toggle"/>

      <div className="guest-auth-actions">
        <a className="nl guest-login" href="/auth.html?role=user&form=login">Login</a>
        <a className="nl ncta guest-signup" href="/auth.html?role=user&form=signup">Sign Up</a>
      </div>
      <div id="istClock" className={a.cls("clock",a.emergency,"em")}><div className="cdot"></div><span className="ctm" id="istTime">{qfSvgText((a.clock))}</span><span className="qf-static-color-font-size">IST</span></div>
    </div>
  </div>
</nav>

<div id="emergBar" aria-label="Emergency service hours" role="region" className={a.cls("ebar",a.emergency,"on")}>
  <div className="epulse"></div>
  <div className="ebar-text">
    <div className="ebar-row">
      <span className="ebar-title"><svg className="ic" aria-hidden="true"><use href="#i-alert"/></svg>Emergency Hours Active</span>
      <span className="ebar-hours qf-static-opacity-font-size">8:30 PM – 8:30 AM IST</span>
    </div>
    <span className="ebar-sub">6 emergency service categories</span>
  </div>
  <span className="elt" id="emergTime">{qfSvgText((a.clock))}</span>
</div>

<main id="main" tabIndex={-1}>

<div className={a.view==="home"?"page on":"page"} id="page-home">
  <div className="wrap">
    <div className="hero">
      <div className="hbadge"><div className="dot"></div> 500+ Verified Professionals</div>
      <h1>Trusted local repair<br/>crew, on demand</h1>
      <p>Pick a service and describe the problem. Compare prices from nearby professionals and choose a quote.</p>
      <div className="hsrch">
        <input type="text" id="homeSearch" placeholder="Search for a service" aria-label="Search for a home service" onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();a.search()}}}/>
        <button onClick={a.search}><svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>Search</button>
      </div>
      <div className="hstats">
        <div><strong>4.9★</strong><span>Avg Rating</span></div>
        <div><strong>2k+</strong><span>Jobs Done</span></div>
        <div><strong>2 min</strong><span>Acceptance</span></div>
        <div><strong>24/7</strong><span>Emergency</span></div>
      </div>
    </div>
    <div className="hp-top">
      <section className="hp-card hp-cats-card" aria-labelledby="hpCatTitle">
        <div className="sechdr">
  <div>
    <h2 className="sectit" id="hpCatTitle" tabIndex={-1}>What do you need fixed?</h2>
    <p className="hp-cat-sub">From emergency wiring to weekly cooking help — we’ve got you</p>
  </div>
</div>
        <div className="cats" id="homeCats" inert={false}>
          <div className="catc" role="button" tabIndex={0} onClick={()=>a.choose("Electrician")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();a.choose("Electrician")}}}><div className="catic"><svg className="ic" aria-hidden="true"><use href="#i-bolt"/></svg></div><div className="catlbl">Electrician</div></div>
          <div className="catc" role="button" tabIndex={0} onClick={()=>a.choose("Plumber")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();a.choose("Plumber")}}}><div className="catic"><svg className="ic" aria-hidden="true"><use href="#i-wrench"/></svg></div><div className="catlbl">Plumber</div></div>
          <div className="catc" data-qf-normal-only="" role="button" tabIndex={0} onClick={()=>a.choose("Carpenter")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();a.choose("Carpenter")}}}><div className="catic"><svg className="ic" aria-hidden="true"><use href="#i-hammer"/></svg></div><div className="catlbl">Carpenter</div></div>
          <div className="catc" data-qf-normal-only="" role="button" tabIndex={0} onClick={()=>a.choose("Painter")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();a.choose("Painter")}}}><div className="catic"><svg className="ic" aria-hidden="true"><use href="#i-roller"/></svg></div><div className="catlbl">Painter</div></div>
          <div className="catc" role="button" tabIndex={0} onClick={()=>a.choose("Cleaner")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();a.choose("Cleaner")}}}><div className="catic"><svg className="ic" aria-hidden="true"><use href="#i-broom"/></svg></div><div className="catlbl">Cleaner</div></div>
          <div className="catc" data-qf-normal-only="" role="button" tabIndex={0} onClick={()=>a.choose("Mason")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();a.choose("Mason")}}}><div className="catic"><svg className="ic" aria-hidden="true"><use href="#i-bricks"/></svg></div><div className="catlbl">Mason</div></div>
          <div className="catc" data-qf-normal-only="" role="button" tabIndex={0} onClick={()=>a.choose("Pest Control")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();a.choose("Pest Control")}}}><div className="catic"><svg className="ic" aria-hidden="true"><use href="#i-bug"/></svg></div><div className="catlbl">Pest Control</div></div>
          <div className="catc" role="button" tabIndex={0} onClick={()=>a.choose("Appliance Repair")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();a.choose("Appliance Repair")}}}><div className="catic"><svg className="ic" aria-hidden="true"><use href="#i-plug"/></svg></div><div className="catlbl">Appliance Repair</div></div>
          <div className="catc" role="button" tabIndex={0} onClick={()=>a.choose("Locksmith")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();a.choose("Locksmith")}}}><div className="catic"><svg className="ic" aria-hidden="true"><use href="#i-key"/></svg></div><div className="catlbl">Locksmith</div></div>
          <div className="catc" data-qf-normal-only="" role="button" tabIndex={0} onClick={()=>a.choose("Packers & Movers")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();a.choose("Packers & Movers")}}}><div className="catic"><svg className="ic" aria-hidden="true"><use href="#i-box"/></svg></div><div className="catlbl">Packers &amp; Movers</div></div>
          <div className="catc" role="button" tabIndex={0} onClick={()=>a.choose("Househelp")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();a.choose("Househelp")}}}><div className="catic"><svg className="ic" aria-hidden="true"><use href="#i-home"/></svg></div><div className="catlbl">Househelp</div></div>
          <div className="catc" data-qf-normal-only="" role="button" tabIndex={0} onClick={()=>a.choose("Massage & Wellness")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();a.choose("Massage & Wellness")}}}><div className="catic"><svg className="ic" aria-hidden="true"><use href="#i-heart"/></svg></div><div className="catlbl">Massage &amp; Wellness</div></div>
          <div className="qf-static-grid-column-text-align qf-home-emergency-note"><svg className="qf-svg-icon" data-qf-icon="siren" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M5 17V11a7 7 0 0 1 14 0v6M3 17h18v4H3ZM12 2V0M3 5 1 3m20 2 2-2"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#128680;</span> Emergency hours &mdash; Services marked 24/7 are available, subject to professional availability (8:30 PM &ndash; 8:30 AM IST)</div>
        </div>
      </section>
      <aside className="hp-side">
        <div className="hp-banner">
          <span className="hp-banner-tag">How pricing works</span>
          <h2>Compare quotes.<br/>Pick the best offer.</h2>
          <p>Compare prices from nearby professionals. Negotiate up to 3 rounds before booking.</p>
          <button type="button" className="hp-banner-btn" onClick={()=>a.scrollTo('hpHow')}>See how it works →</button>
          <div className="hp-banner-art" aria-hidden="true">
  <span><svg className="ic"><use href="#i-chat"/></svg></span>
  <span>₹</span>
  <span><svg className="ic"><use href="#i-check"/></svg></span>
</div>
        </div>
        <div className="hp-card hp-promise">
          <div className="hp-promise-h">Platform features</div>
          <ul>
            <li>Compare prices before you book</li>
            <li>Use a one-time password (OTP) to confirm arrival</li>
            <li>Track arrival in My Bookings</li>
            <li>Free cancellation up to 10 min before</li>
            <li>Emergency requests: Electrician, Plumber, Locksmith, Appliance Repair, Househelp and Cleaner, 8:30 PM to 8:30 AM IST (if available)</li>
          </ul>
        </div>
      </aside>
    </div>

    <section className="hp-sec" aria-labelledby="hpWhyT">
      <div className="hp-sec-hd">
        <h2 className="hp-h2" id="hpWhyT">Why choose QuickFix</h2>
        <p className="hp-sub">Compare prices and stay in control of your booking.</p>
      </div>
      <div className="hp-why">
        <div className="hp-card hp-why-c">
          <div className="hp-ico" aria-hidden="true"><svg className="ic"><use href="#i-chat"/></svg></div>
          <h3>Quotes &amp; negotiation</h3>
          <p>Receive quotes from nearby professionals. Negotiate the price privately for up to 3 rounds.</p>
        </div>
        <div className="hp-card hp-why-c">
          <div className="hp-ico" aria-hidden="true"><svg className="ic"><use href="#i-lock"/></svg></div>
          <h3>Confirm arrival with OTP</h3>
          <p>Confirm arrival with a one-time password (OTP) before the job starts.</p>
        </div>
        <div className="hp-card hp-why-c">
          <div className="hp-ico" aria-hidden="true"><svg className="ic"><use href="#i-pin"/></svg></div>
          <h3>Live tracking</h3>
          <p>Open My Bookings to track your professional until arrival.</p>
        </div>
        <div className="hp-card hp-why-c">
          <div className="hp-ico" aria-hidden="true"><svg className="ic"><use href="#i-alert"/></svg></div>
          <h3>Emergency hours</h3>
          <p>Electrician, Plumber, Locksmith, Appliance Repair, Househelp and Cleaner professionals can receive emergency requests from 8:30 PM to 8:30 AM IST if opted in and eligible. Availability may vary.</p>
        </div>
      </div>
    </section>

    <section className="hp-sec" id="hpHow" aria-labelledby="hpHowT">
      <div className="hp-sec-hd">
        <h2 className="hp-h2" id="hpHowT">How QuickFix works</h2>
        <p className="hp-sub">Try the booking process in 3 steps.</p>
      </div>
      <div className="hp-steps">

        <article className="hp-step">
          <div className="hp-step-top"><div className="hp-ico" aria-hidden="true"><svg className="ic"><use href="#i-req"/></svg></div><span className="hp-stepno">STEP 1</span></div>
          <h3>Describe your issue</h3>
          <p>Choose a service. Add details and send your request.</p>
        </article>

        <article className="hp-step">
          <div className="hp-step-top"><div className="hp-ico" aria-hidden="true"><svg className="ic"><use href="#i-swap"/></svg></div><span className="hp-stepno">STEP 2</span></div>
          <h3>Compare &amp; negotiate</h3>
          <p>Review quotes and negotiate up to 3 rounds before booking.</p>
        </article>

        <article className="hp-step">

          <div className="hp-step-top"><div className="hp-ico" aria-hidden="true"><svg className="ic"><use href="#i-check"/></svg></div><span className="hp-stepno">STEP 3</span></div>
          <h3>Confirm &amp; track</h3>
          <p>Complete simulated checkout. Track arrival, use a one-time password (OTP) to start the job, then rate it.</p>
        </article>

      </div>
    </section>

    <section id="hpReviews" aria-labelledby="hpRevT" className={"hp-sec hp-rev is-live"}>
      <div className="hp-sec-hd hp-rev-hd">
        <div>
          <h2 className="hp-h2" id="hpRevT">Sample Customer Feedback</h2>
          <p className="hp-sub">Example reviews only. These are not real customer reviews.</p>
        </div>
      </div>

      <div className="hp-rev-vp" role="group" aria-label="Sample customer reviews, row 1" tabIndex={0}>
        <div className="hp-rev-track hp-rev-l">
          <article className="hp-rev-card">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Electrician</span></div>
            <p className="hp-rev-text">Tripping switchboard sorted in under an hour. He explained the fault clearly and the bill matched the quote.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">P</span><div className="hp-rev-meta"><strong>Priya S.</strong><span>Andheri West, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Plumber</span></div>
            <p className="hp-rev-text">Leaking kitchen tap replaced the same evening. Neat work, and he cleaned up before leaving.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">R</span><div className="hp-rev-meta"><strong>Rahul M.</strong><span>Bandra West, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="4 out of 5 stars">★★★★<i>★</i></span><span className="hp-rev-svc">Cleaner</span></div>
            <p className="hp-rev-text">Deep clean of our 2BHK was thorough. Took a little longer than planned, but the kitchen looks brand new.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">S</span><div className="hp-rev-meta"><strong>Sneha K.</strong><span>Powai, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Carpenter</span></div>
            <p className="hp-rev-text">Fixed a jammed wardrobe door and rebuilt a shelf. Fair price after a quick back-and-forth on the quote.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">A</span><div className="hp-rev-meta"><strong>Arjun D.</strong><span>Borivali West, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Painter</span></div>
            <p className="hp-rev-text">Two bedrooms repainted in a day and a half. Clean edges, no paint on the floor and good advice on shades.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">M</span><div className="hp-rev-meta"><strong>Meera N.</strong><span>Dadar, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="4 out of 5 stars">★★★★<i>★</i></span><span className="hp-rev-svc">Appliance Repair</span></div>
            <p className="hp-rev-text">Our AC had stopped cooling. The technician found a gas leak and fixed it, and cooling is back to normal.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">I</span><div className="hp-rev-meta"><strong>Imran Q.</strong><span>Goregaon East, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card" aria-hidden="true" data-clone="">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Electrician</span></div>
            <p className="hp-rev-text">Tripping switchboard sorted in under an hour. He explained the fault clearly and the bill matched the quote.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">P</span><div className="hp-rev-meta"><strong>Priya S.</strong><span>Andheri West, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card" aria-hidden="true" data-clone="">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Plumber</span></div>
            <p className="hp-rev-text">Leaking kitchen tap replaced the same evening. Neat work, and he cleaned up before leaving.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">R</span><div className="hp-rev-meta"><strong>Rahul M.</strong><span>Bandra West, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card" aria-hidden="true" data-clone="">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="4 out of 5 stars">★★★★<i>★</i></span><span className="hp-rev-svc">Cleaner</span></div>
            <p className="hp-rev-text">Deep clean of our 2BHK was thorough. Took a little longer than planned, but the kitchen looks brand new.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">S</span><div className="hp-rev-meta"><strong>Sneha K.</strong><span>Powai, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card" aria-hidden="true" data-clone="">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Carpenter</span></div>
            <p className="hp-rev-text">Fixed a jammed wardrobe door and rebuilt a shelf. Fair price after a quick back-and-forth on the quote.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">A</span><div className="hp-rev-meta"><strong>Arjun D.</strong><span>Borivali West, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card" aria-hidden="true" data-clone="">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Painter</span></div>
            <p className="hp-rev-text">Two bedrooms repainted in a day and a half. Clean edges, no paint on the floor and good advice on shades.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">M</span><div className="hp-rev-meta"><strong>Meera N.</strong><span>Dadar, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card" aria-hidden="true" data-clone="">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="4 out of 5 stars">★★★★<i>★</i></span><span className="hp-rev-svc">Appliance Repair</span></div>
            <p className="hp-rev-text">Our AC had stopped cooling. The technician found a gas leak and fixed it, and cooling is back to normal.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">I</span><div className="hp-rev-meta"><strong>Imran Q.</strong><span>Goregaon East, Mumbai</span></div></div>
          </article>
        </div>
      </div>

      <div className="hp-rev-vp" role="group" aria-label="Sample customer reviews, row 2" tabIndex={0}>
        <div className="hp-rev-track hp-rev-r">
          <article className="hp-rev-card">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Pest Control</span></div>
            <p className="hp-rev-text">Cockroach treatment was quick and odour-free. A follow-up visit a few weeks later was no trouble at all.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">K</span><div className="hp-rev-meta"><strong>Kavita R.</strong><span>Malad West, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Locksmith</span></div>
            <p className="hp-rev-text">Locked out late at night. He arrived fast, opened the door without damage and fitted a new lock.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">V</span><div className="hp-rev-meta"><strong>Vikram T.</strong><span>Kandivali East, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="4 out of 5 stars">★★★★<i>★</i></span><span className="hp-rev-svc">Packers &amp; Movers</span></div>
            <p className="hp-rev-text">Shifted a 1BHK across the city. Everything arrived intact and the team was careful with the furniture.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">A</span><div className="hp-rev-meta"><strong>Ananya P.</strong><span>Chembur, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Mason</span></div>
            <p className="hp-rev-text">Repaired cracked bathroom tiles and fixed the seepage. Tidy finish, and honest about what was needed.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">S</span><div className="hp-rev-meta"><strong>Suresh B.</strong><span>Ghatkopar East, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Appliance Repair</span></div>
            <p className="hp-rev-text">Washing machine had stopped draining. Diagnosed and repaired on the spot with no unnecessary parts.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">N</span><div className="hp-rev-meta"><strong>Neha J.</strong><span>Juhu, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="4 out of 5 stars">★★★★<i>★</i></span><span className="hp-rev-svc">Electrician</span></div>
            <p className="hp-rev-text">Installed two ceiling fans and a new MCB. Neat work, and he arrived within the promised window.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">F</span><div className="hp-rev-meta"><strong>Farhan A.</strong><span>Vile Parle East, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card" aria-hidden="true" data-clone="">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Pest Control</span></div>
            <p className="hp-rev-text">Cockroach treatment was quick and odour-free. A follow-up visit a few weeks later was no trouble at all.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">K</span><div className="hp-rev-meta"><strong>Kavita R.</strong><span>Malad West, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card" aria-hidden="true" data-clone="">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Locksmith</span></div>
            <p className="hp-rev-text">Locked out late at night. He arrived fast, opened the door without damage and fitted a new lock.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">V</span><div className="hp-rev-meta"><strong>Vikram T.</strong><span>Kandivali East, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card" aria-hidden="true" data-clone="">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="4 out of 5 stars">★★★★<i>★</i></span><span className="hp-rev-svc">Packers &amp; Movers</span></div>
            <p className="hp-rev-text">Shifted a 1BHK across the city. Everything arrived intact and the team was careful with the furniture.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">A</span><div className="hp-rev-meta"><strong>Ananya P.</strong><span>Chembur, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card" aria-hidden="true" data-clone="">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Mason</span></div>
            <p className="hp-rev-text">Repaired cracked bathroom tiles and fixed the seepage. Tidy finish, and honest about what was needed.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">S</span><div className="hp-rev-meta"><strong>Suresh B.</strong><span>Ghatkopar East, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card" aria-hidden="true" data-clone="">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="5 out of 5 stars">★★★★★</span><span className="hp-rev-svc">Appliance Repair</span></div>
            <p className="hp-rev-text">Washing machine had stopped draining. Diagnosed and repaired on the spot with no unnecessary parts.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">N</span><div className="hp-rev-meta"><strong>Neha J.</strong><span>Juhu, Mumbai</span></div></div>
          </article>
          <article className="hp-rev-card" aria-hidden="true" data-clone="">
            <div className="hp-rev-top"><span className="hp-rev-stars" role="img" aria-label="4 out of 5 stars">★★★★<i>★</i></span><span className="hp-rev-svc">Electrician</span></div>
            <p className="hp-rev-text">Installed two ceiling fans and a new MCB. Neat work, and he arrived within the promised window.</p>
            <div className="hp-rev-who"><span className="hp-rev-av" aria-hidden="true">F</span><div className="hp-rev-meta"><strong>Farhan A.</strong><span>Vile Parle East, Mumbai</span></div></div>
          </article>
        </div>
      </div>
    </section>

    <section className="hp-sec hp-coins" id="hpCoins" aria-labelledby="hpCoinsT">

      <div className="hp-sec-hd">
        <h2 className="hp-h2" id="hpCoinsT">
          Introducing Quick Coins
        </h2>

        <p className="hp-sub">
          Earn rewards on completed bookings and save on future services.
        </p>
      </div>

      <div className="hp-why hp-coins-grid">

        <article className="hp-card hp-why-c">
          <div className="hp-ico" aria-hidden="true"><svg className="ic"><use href="#i-coin"/></svg></div>
          <h3>Earn Quick Coins</h3>
          <p>
            Collect virtual reward points by completing your
            QuickFix bookings.
          </p>
        </article>

        <article className="hp-card hp-why-c">
          <div className="hp-ico" aria-hidden="true"><svg className="ic"><use href="#i-gift"/></svg></div>
          <h3>Collect Rewards</h3>
          <p>
            Keep earning coins and track your rewards
            through your personal Quick Wallet.
          </p>
        </article>

        <article className="hp-card hp-why-c">
          <div className="hp-ico" aria-hidden="true"><svg className="ic"><use href="#i-tag"/></svg></div>
          <h3>Redeem &amp; Save</h3>
          <p>
            Redeem your available coins for discounts
            on eligible future bookings.
          </p>
        </article>

      </div>

      <div className="hp-card hp-coins-redeem">

        <h3>Quick Coins Redemption</h3>

        <div className="hp-coins-tiers">

          <div className="hp-coin-tier">
            <span>100 Quick Coins</span>
            <strong>₹10 OFF</strong>
          </div>

          <div className="hp-coin-tier">
            <span>250 Quick Coins</span>
            <strong>₹30 OFF</strong>
          </div>

          <div className="hp-coin-tier">
            <span>500 Quick Coins</span>
            <strong>₹75 OFF</strong>
          </div>

          <div className="hp-coin-tier">
            <span>1,000 Quick Coins</span>
            <strong>₹200 OFF</strong>
          </div>

        </div>

        <p className="hp-coins-note">
          Quick Coins are virtual reward points, not real money,
          and cannot be withdrawn as cash.
        </p>

      </div>

    </section>

    <section className="hp-sec" aria-labelledby="hpFaqT">
      <div className="hp-sec-hd">
        <h2 className="hp-h2" id="hpFaqT">Frequently asked questions</h2>
        <p className="hp-sub">Quick answers about booking with QuickFix.</p>
      </div>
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
          <p>The agreed service price includes QuickFix commission. Emergency and preferred professional charges may apply. Check the total before you confirm.</p>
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
    </section>

  </div>
</div>


        {qfSvgText((a.mode==='customer'&&a.customerId&&a.view==='booking'&&a.service&&
            <BookingPage
                key={'booking:'+a.customerId+':'+a.service+':'+(a.preference?.bookingId??'normal')}
                category={a.service}
                preference={a.preference?.userId===a.customerId?a.preference:null}
                userId={a.customerId}
                notify={a.notify}
                onSuccess={()=>a.goPage('requests')}
                onBack={()=>a.goPage('home')}
                onNormal={()=>a.service&&a.choose(a.service,null)}
            />))
        }

        {qfSvgText((a.mode==='customer'&&a.customerId&&a.view==='requests'&&
            <RequestsPage
                key={'requests:'+a.customerId}
                userId={a.customerId}
                notify={a.notify}
                onNormal={category=>a.choose(category,null)}
                onBookings={()=>a.goPage('bookings')}
            />))
        }
        {qfSvgText((a.mode==='customer'&&a.customerId&&a.view==='bookings'&&
            <BookingsPage
                key={'bookings:'+a.customerId}
                userId={a.customerId}
                notify={a.notify}
                onHome={()=>a.goPage('home')}
                onRebook={(category,preference)=>
                    a.choose(category,preference??null)}
            />))
        }

        {a.mode==='customer'&&a.customerId&&a.view==='favourites'&&
            <BookingsPage key={'favourites:'+a.customerId} favouritesOnly
                userId={a.customerId} notify={a.notify}
                onHome={()=>a.goPage('bookings')}
                onRebook={(category,preference)=>a.choose(category,preference??null)}/>}
        {qfSvgText((a.mode==='customer'&&a.customerId&&
            <CustomerExtras
                key={'extras:'+a.customerId}
                userId={a.customerId}
                view={a.view}
                walletOpen={a.walletOpen}
                onWalletClose={()=>a.setWalletOpen(false)}
                onHome={()=>a.goPage('home')}
                notify={a.notify}
            />))}
</main><dialog id="guestAuthDialog" className="guest-auth-dialog" aria-labelledby="guestAuthTitle" ref={a.guestRef}>
  <div className="guest-dialog-icon" aria-hidden="true">
  <svg className="ic"><use href="#i-lock"/></svg>
</div>

  <h2 id="guestAuthTitle">Continue with QuickFix</h2>

  <p>Login or create an account to book services and receive quotations from professionals.</p>

  <div className="guest-dialog-actions">
    <a className="btn bp" id="guestAuthLogin" href={a.authLink("login")}>
      Login
    </a>

    <a className="btn bo" id="guestAuthSignup" href={a.authLink("signup")}>
      Create an Account
    </a>

    <form method="dialog">
      <button className="guest-browse-btn" type="submit">
  <svg className="ic" aria-hidden="true"><use href="#i-back"/></svg>
  Continue Browsing
</button>
    </form>
  </div>
</dialog>

<footer><strong>QuickFix</strong><span className="footer-copy">Trusted local service booking · © 2026</span><LegalLinks/></footer>



        <dialog
            ref={a.logoutRef}
            className="qfd-bg"
            aria-labelledby="qfdTitle"
            aria-describedby="qfdMsg"
            style={{
                display:a.logout?'flex':'none',
                width:'100%',
                height:'100%',
                maxWidth:'none',
                maxHeight:'none',
                border:0
            }}
            onCancel={e=>{
                e.preventDefault();
                a.setLogout(null);
            }}
            onClick={e=>{
                if(e.target===e.currentTarget)a.setLogout(null);
            }}
        >
            <div className="qfd">
                <div className="qfd-ico" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="8.5"/>
                        <path d="M9.7 9.5a2.4 2.4 0 1 1 3.4 2.2c-.7.4-1.1.9-1.1 1.6M12 16.5v.01"/>
                    </svg>
                </div>

                <h3 id="qfdTitle">
                    {qfSvgText((a.logout==='others'
                        ? 'Sign out other devices'
                        : 'Confirm Logout'))}
                </h3>

                <p id="qfdMsg">
                    {qfSvgText((a.logout==='others'
                        ? 'Sign out of all your other devices? This device will stay signed in.'
                        : 'Are you sure you want to log out?'))}
                </p>

                <div className="qfd-acts">
                    <button
                        type="button"
                        className="qfd-btn qfd-cancel"
                        onClick={()=>a.setLogout(null)}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="qfd-btn qfd-ok"
                        autoFocus
                        onClick={()=>void a.confirmLogout()}
                    >
                        {qfSvgText((a.logout==='others'?'Sign out others':'Logout'))}
                    </button>
                </div>
            </div>
        </dialog>

        <div
            className={a.cls('toast',a.toastOpen,'on')}
            id="toast"
        >
            <span id="qfToastStatus" role="status" aria-live="polite" aria-atomic="true">{qfSvgText((a.toast))}</span>
        </div>

        <div className="qf-sr-only" id="qfToastAlert" role="alert" aria-atomic="true"/>
    </>;
}
