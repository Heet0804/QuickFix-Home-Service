
'use client';
import { qfSvgText } from "@/lib/original-svg-icons";


import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import {getBrowserClient} from '../../lib/supabase';

import {
    useCustomerExtras,type Extras,type Reward
} from './use-customer-extras';

import {
    activeOffers,campaignPrice,countdown,isLive,perks,clock,
    type Campaign,type PassRow
} from './customer-extra-logic';

import {formatTime} from './booking-logic';
import {DemoQR} from './quotation-flow';
import {useCustomerAlerts} from './use-customer-alerts';

function dateText(value:string,year=false){
    return new Date(value).toLocaleDateString('en-IN',
        year
            ?{day:'2-digit',month:'short',year:'numeric'}
            :{day:'2-digit',month:'short'});
}

function LoadState({a}:{a:Extras}){
    if(a.error)return <div className="empty" role="alert">
        <p>{qfSvgText((a.error))}</p>
        <button type="button" className="btn bo"
            onClick={()=>void a.load()}>Retry</button>
    </div>;

    if(a.loading)return <div className="qf-sk-set" role="status"
        aria-label="Loading">
        <div className="qf-sk-card" aria-hidden="true">
            <div className="qf-sk-head">
                <span className="qf-sk-avatar"/>
                <div>
                    <span className="qf-sk-line qf-sk-medium"/>
                    <span className="qf-sk-line qf-sk-short"/>
                </div>
            </div>
            <span className="qf-sk-line"/>
            <span className="qf-sk-line qf-sk-medium"/>
        </div>
    </div>;

    return null;
}

function AccountDetails({a}:{a:Extras}){
    if(!a.profile)return <LoadState a={a}/>;

    return <>
        <div><strong>Name:</strong> {qfSvgText((a.profile.name||'—'))}</div>
        <div><strong>Email:</strong> {qfSvgText((a.profile.email||'—'))}</div>
        <div><strong>Phone:</strong> {qfSvgText((a.profile.phone||'—'))}</div>
        <div><strong>Saved Address:</strong> {qfSvgText((a.profile.saved_address||'—'))}</div>
    </>;
}

function History({a}:{a:Extras}){
    if(a.loading||a.error)return <LoadState a={a}/>;

    if(!a.history.length)return <div className="empty">
        <div className="emptyico qf-service-icon">
            <svg className="ic" aria-hidden="true"><use href="#i-cal"/></svg>
        </div>
        <h3>No bookings yet</h3>
        <p>Your bookings will appear here.</p>
    </div>;

    return <div className="bklist">
        {qfSvgText((a.history.map(b=><div className="bkitem" key={b.id}>
            <div className="bkico">{qfSvgText((b.worker_emoji||'🔧'))}</div>
            <div className="bkdet">
                <div className="bktit">{qfSvgText((b.service||'Service'))}</div>
                <div className="bkmeta">
                    <span>{qfSvgText((dateText(b.date,true)))}</span>
                    <span>{qfSvgText((formatTime(b.time)))}</span>
                </div>
            </div>
            <div className="bkst">
                <span className="bdg bgg">{qfSvgText((b.status||'—'))}</span>
            </div>
        </div>)))}
    </div>;
}

const icons:Record<string,string>={
    electrician:'⚡',
    plumber:'🔧',
    carpenter:'🪚',
    painter:'🎨',
    cleaner:'🧹',
    mason:'🧱',
    'pest control':'🐜',
    'appliance repair':'🔌',
    locksmith:'🔑',
    'packers & movers':'📦'
};

function Offer({c,a}:{c:Campaign;a:Extras}){
    const units=countdown(c.offer_end_date,a.now);

    return <div className="offer-card" id={'offer-card-'+c.id}>
        <div className="campaign-badge">{qfSvgText("🎉 Limited Time Offer")}</div>
        <div className="campaign-hero">
            <div className="campaign-icon">
                {qfSvgText((icons[c.service.toLowerCase()]||'🎫'))}
            </div>
            <h2 className="campaign-title">{qfSvgText((c.title))}</h2>
            {qfSvgText((c.description&&<p className="campaign-desc">
                {qfSvgText((c.description))}
            </p>))}
            <div className="campaign-price-amt">{qfSvgText((campaignPrice(c)))}</div>
        </div>
        <ul className="campaign-perks">
            {qfSvgText((perks(c).map(p=><li key={p}>✓ {qfSvgText((p))}</li>)))}
        </ul>
        <div className="campaign-countdown">
            <div className="campaign-countdown-lbl">{qfSvgText("⏳ Offer Ends In")}</div>
            <div className="campaign-countdown-units">
                {qfSvgText((['Days','Hrs','Min','Sec'].map((label,i)=>
                    <div className="campaign-unit" key={label}>
                        <span>{qfSvgText((units[i]))}</span><small>{qfSvgText((label))}</small>
                    </div>
                )))}
            </div>
        </div>
        <div className="campaign-actions">
            <button type="button" className="btn bp campaign-buy"
                disabled={a.busy||!isLive(c,a.now)}
                onClick={()=>a.begin(c)}>{qfSvgText("⚡ ")}{qfSvgText((c.purchase_method==='coins'
                    ?'Redeem '+c.coin_price+' 🪙':'Buy Pass'))}
            </button>
        </div>
    </div>;
}

function PassCard({p,title}:{p:PassRow;title?:string}){
    const status=p.status==='active'&&
        Date.parse(p.expiry_date)<=Date.now()?'expired':p.status;

    return <div className="offer-card">
        <h2 className="campaign-title">{qfSvgText((title||'Service Pass'))}</h2>
        <div className={'pass-status pass-status-'+
            (status==='active'?'active':'expired')}>
            {qfSvgText((String(status).toUpperCase()))}
        </div>
        <div className="pass-row">
            <span>Purchased</span>
            <strong>{qfSvgText((dateText(p.purchase_date)))}</strong>
        </div>
        <div className="pass-row">
            <span>Expires</span>
            <strong>{qfSvgText((dateText(p.expiry_date)))}</strong>
        </div>
        <div className="pass-row">
            <span>Visits Remaining</span>
            <strong>{qfSvgText((p.visits_remaining))} / {qfSvgText((p.total_visits))}</strong>
        </div>
        <ul className="campaign-perks">
            {qfSvgText((p.emergency_included&&<li>✓ Emergency Included</li>))}
            {qfSvgText((p.priority_booking&&<li>✓ Priority Booking</li>))}
        </ul>
    </div>;
}

function AccountPage({a,onHome}:{a:Extras;onHome:()=>void}){
    return <div id="page-account" className={"page on"}>
  <div className="wrap">
    <div className="bc"><a href="#" onClick={e=>{e.preventDefault();onHome()}}>Home</a> / <span>My Account</span></div>
    <div className="pghdr"><h2><svg className="qf-svg-icon" data-qf-icon="user" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#128100;</span> My Account</h2><p>Your details, booking history, and password.</p></div>

    <div className="csec">
      <div className="cst"><svg className="qf-svg-icon" data-qf-icon="req" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M7 3.5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z"/><path d="M9 9h6M9 13h6M9 17h3"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#128203;</span> Account Details</div>
      <div id="acctDetails" className="qf-static-font-size-color-2"><AccountDetails a={a}/></div>
    </div>

    <div className="csec">
      <div className="cst"><svg className="qf-svg-icon" data-qf-icon="book" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M3 5c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2zM12 7v14"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#128214;</span> Booking History</div>
      <div id="acctBookings"><History a={a}/></div>
    </div>

    <div className="csec">
      <div className="cst"><svg className="qf-svg-icon" data-qf-icon="lock" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 15v2"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#128274;</span> Change Password</div>
      <div id="acctPwMsg">{qfSvgText((a.passwordMessage&&<p className={a.passwordOk?"qf-static-color-font-size-4":"qf-static-color-font-size-3"}>{qfSvgText((a.passwordMessage))}</p>))}</div>
      <form onSubmit={e=>{e.preventDefault();void a.changePassword()}} autoComplete="off">
        <input type="text" id="acctUsername" aria-label="Account username" autoComplete="username" style={{"display":"none"}} readOnly={true} value={a.profile?.email||""}/>
        <div className="fg"><label htmlFor="acctNewPw" className="flabel">New Password</label><input type="password" className="finput" id="acctNewPw" placeholder="At least 6 characters" autoComplete="new-password" value={a.password} onChange={e=>a.setPassword(e.currentTarget.value)}/></div>
        <div className="fg"><label htmlFor="acctConfirmPw" className="flabel">Confirm Password</label><input type="password" className="finput" id="acctConfirmPw" placeholder="Re-enter new password" autoComplete="new-password" value={a.confirm} onChange={e=>a.setConfirm(e.currentTarget.value)}/></div>
        <button type="button" className="btn bp" onClick={()=>void a.changePassword()} disabled={a.passwordBusy}>Update Password</button>
      </form>
    </div>
  </div>
</div>;
}

function OffersPage({a}:{a:Extras}){
    const offers=activeOffers(a.campaigns,a.passes,a.now);

    return <div id="page-offers" className={"page on"}>
  <div className="wrap">
    <div className="pghdr"><h2><svg className="qf-svg-icon" data-qf-icon="gift" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V20h14v-7.5M12 8.5V20"/><path d="M12 8.5C10 8.5 8 8 8 6.2 8 4.9 9 4 10.2 4 11.5 4 12 6 12 8.5Zm0 0c2 0 4-.5 4-2.3C16 4.9 15 4 13.8 4 12.5 4 12 6 12 8.5Z"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#127873;</span> Offers</h2><p>Limited-time service passes — grab one before it's gone.</p></div>
    <div className="offers-grid" id="offersGrid"><LoadState a={a}/>{qfSvgText((!a.error&&!a.loading&&offers.map(c=><Offer key={c.id} c={c} a={a}/>)))}</div>
    <div className="offers-empty" id="offersEmpty" style={{display:a.loading||a.error||offers.length?"none":"flex"}}>
      <div className="offers-empty-icon"><svg className="qf-svg-icon" data-qf-icon="clock" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#128338;</span></div>
      <p className="offers-empty-title">No offers available right now.</p>
      <p className="offers-empty-sub">Check back soon!</p>
    </div>
  </div>
</div>;
}

function PassesPage({a}:{a:Extras}){
    return <div id="page-passes" className={"page on"}>
  <div className="wrap">
    <div className="pghdr"><h2><svg className="qf-svg-icon" data-qf-icon="ticket" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M3 9a2 2 0 0 0 0 6v2.5A1.5 1.5 0 0 0 4.5 19h15a1.5 1.5 0 0 0 1.5-1.5V15a2 2 0 0 1 0-6V6.5A1.5 1.5 0 0 0 19.5 5h-15A1.5 1.5 0 0 0 3 6.5Z"/><path d="M14 5v14" strokeDasharray="2 2.5"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#127915;</span> My Passes</h2></div>
    <div className="offers-grid" id="passesGrid"><LoadState a={a}/>{qfSvgText((!a.error&&!a.loading&&a.passes.map(p=><PassCard key={p.id} p={p} title={a.titles[String(p.campaign_id)]}/>)))}</div>
    <div className="offers-empty" id="passesEmpty" style={{display:a.loading||a.error||a.passes.length?"none":"flex"}}>
      <div className="offers-empty-icon"><svg className="qf-svg-icon" data-qf-icon="ticket" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M3 9a2 2 0 0 0 0 6v2.5A1.5 1.5 0 0 0 4.5 19h15a1.5 1.5 0 0 0 1.5-1.5V15a2 2 0 0 1 0-6V6.5A1.5 1.5 0 0 0 19.5 5h-15A1.5 1.5 0 0 0 3 6.5Z"/><path d="M14 5v14" strokeDasharray="2 2.5"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#127915;</span></div>
      <p className="offers-empty-title">You haven't purchased any passes yet.</p>
      <p className="offers-empty-sub">Browse Offers to get started!</p>
    </div>
  </div>
</div>;
}

function Wallet({a,onWalletClose}:{
    a:Extras;onWalletClose:()=>void
}){
    return <div id="walletModal" className={"overlay on"} role={"dialog"} aria-modal={true} aria-label={"Quick Wallet"}>
  <div className="modal qf-static-max-width-5">
    <div className="mico qf-static-background-2"><svg className="qf-svg-icon" data-qf-icon="wallet" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><path d="M4 7.5V17a2 2 0 0 0 2 2h12.5a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 18.5 8H6.5A2.5 2.5 0 0 1 4 7.5Z"/><circle cx="16" cy="13.5" r="1"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#128176;</span></div>
    <h2>Quick Wallet</h2>
    <div className="mdet qf-static-text-align-padding-bottom">
      <div className="qf-static-padding">
        <div className="qf-static-font-size-font-weight-4">Current Balance</div>
        <div className="qf-static-font-size-font-weight-5" id="wBalance">{qfSvgText((a.profile?.quickcoins_balance??"—"))}</div>
      </div>
      <div className="qf-static-border-top"></div>
      <div className="qf-static-padding">
        <div className="qf-static-font-size-font-weight-4">Lifetime Earnings</div>
        <div className="qf-static-font-size-font-weight-5" id="wEarned">{qfSvgText((a.profile?.quickcoins_earned??"—"))}</div>
      </div>
      <div className="qf-static-border-top"></div>
      <div className="qf-static-padding">
        <div className="qf-static-font-size-font-weight-4">Redeemed</div>
        <div className="qf-static-font-size-font-weight-5" id="wRedeemed">{qfSvgText((a.profile?.quickcoins_redeemed??"—"))}</div>
      </div>
      <div className="qf-static-border-top"></div>
      <div className="qf-static-padding">
        <div className="qf-static-font-size-font-weight-4">Completed Bookings</div>
        <div className="qf-static-font-size-font-weight-5" id="wBookings">{qfSvgText((a.profile?.total_completed_bookings??"—"))}</div>
      </div>
    </div>
    <QfLoyaltyWallet/>
    <p className="qf-static-font-size-color-16">QuickCoins are virtual reward points earned by completing bookings. They are not real money and cannot be withdrawn.</p>
    <div className="qf-static-display-justify-content">
      <button className="btn bo" onClick={onWalletClose}>Close</button>
    </div>
  </div>
</div>;
}

function CampaignPopup({a,c}:{a:Extras;c:Campaign}){
    const units=countdown(c.offer_end_date,a.now);
    return <div id="campaignModal" className={"overlay campaign-overlay on"+(a.closing?" campaign-closing":"")} role={"dialog"} aria-modal={true} aria-label={"Limited Time Offer"}>
  <div className="modal campaign-modal">
    <button className="campaign-close-x" onClick={a.closeCampaign} aria-label="Close">✕</button>
    <div className="campaign-badge"><svg className="qf-svg-icon" data-qf-icon="gift" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V20h14v-7.5M12 8.5V20"/><path d="M12 8.5C10 8.5 8 8 8 6.2 8 4.9 9 4 10.2 4 11.5 4 12 6 12 8.5Zm0 0c2 0 4-.5 4-2.3C16 4.9 15 4 13.8 4 12.5 4 12 6 12 8.5Z"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#127881;</span> Limited Time Offer</div>
    <div className="campaign-hero">
      <div className="campaign-icon"><svg className="qf-svg-icon" data-qf-icon="bolt" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#9889;</span></div>
      <h2 className="campaign-title" id="campaignTitle">{qfSvgText((c.title))}</h2>
      <div className="campaign-price-amt" id="campaignPrice">{qfSvgText((campaignPrice(c)))}</div>
    </div>
    <ul className="campaign-perks" id="campaignPerks">{qfSvgText((perks(c).map(p=><li key={p}>✓ {qfSvgText((p))}</li>)))}</ul>
    <div className="campaign-countdown">
      <div className="campaign-countdown-lbl"><svg className="qf-svg-icon" data-qf-icon="hourglass" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M6 3h12M6 21h12M7 3v3l5 6-5 6v3M17 3v3l-5 6 5 6v3"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#9203;</span> Offer Ends In</div>
      <div className="campaign-countdown-units">
        <div className="campaign-unit"><span id="cdDays">{qfSvgText((units[0]))}</span><small>Days</small></div>
        <div className="campaign-unit"><span id="cdHrs">{qfSvgText((units[1]))}</span><small>Hrs</small></div>
        <div className="campaign-unit"><span id="cdMin">{qfSvgText((units[2]))}</span><small>Min</small></div>
        <div className="campaign-unit"><span id="cdSec">{qfSvgText((units[3]))}</span><small>Sec</small></div>
      </div>
    </div>
    <div className="campaign-actions">
      <button className="btn bp campaign-buy" onClick={()=>a.begin(c)} disabled={a.closing||!isLive(c,a.now)}><svg className="qf-svg-icon" data-qf-icon="bolt" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#9889;</span>{qfSvgText((c.purchase_method==="coins"?"Redeem "+c.coin_price+" 🪙":"Buy Pass"))}</button>
      <button className="btn bo campaign-later" onClick={a.closeCampaign}>Maybe Later</button>
    </div>
  </div>
</div>;
}

function PaymentPopup({a,c}:{a:Extras;c:Campaign}){
    return <div id="paymentModal" className={"overlay on"} role={"dialog"} aria-modal={true} aria-labelledby={"payTitle"}>
  <div className="modal" style={{"maxWidth":"420px"}}>
    <div className="mico" style={{"background":"#e8f4ef"}}><svg className="ic" aria-hidden="true"><use href="#i-coin"/></svg></div>
    <h2 id="payTitle">{qfSvgText((c.title))}</h2>
    <p id="payMethodNote">{qfSvgText((c.purchase_method==="coins"?"This offer is redeemable with QuickCoins only.":"This pass uses simulated Google Pay. No money is charged."))}</p>
    <div className="demo-note"><span className="dn-ico" aria-hidden="true"><svg className="qf-svg-icon" data-qf-icon="tube" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M8 3h8M9 3v9l-5 8h16l-5-8V3M7 16h10"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#129514;</span></span><span><strong>Simulated payment — no money charged.</strong> Nothing is charged. Payment is simulated and confirms automatically.</span></div>

    <div id="payCoinsSection" style={{display:c.purchase_method==="coins"&&a.paymentPhase!=="success"?"":"none",textAlign:"center",padding:"1rem 0"}}>
      <p id="payCoinsInfo" style={{"fontSize":".9rem","color":"var(--text2)","marginBottom":".9rem"}}>{qfSvgText(("Redeem "+c.coin_price+" 🪙 for this pass (your balance: "+(a.profile?.quickcoins_balance??"—")+" 🪙)"))}{qfSvgText((a.paymentError&&<span role="alert"> {qfSvgText((a.paymentError))}</span>))}</p>
      <button className="btn bp bfull blg" id="payCoinsConfirmBtn" disabled={a.busy||a.profile===null||a.profile.quickcoins_balance<c.coin_price||a.paymentPhase==="success"} onClick={()=>void a.activate(c)}>{qfSvgText((a.busy?"Processing…":a.profile===null?"Loading balance…":a.profile.quickcoins_balance<c.coin_price?"Insufficient QuickCoins":"Redeem "+c.coin_price+" 🪙"))}</button>
    </div>

    <div id="paySection" style={{display:c.purchase_method!=="coins"&&a.paymentPhase!=="success"?"":"none"}}>
      <div className="qrwrap">
        {qfSvgText((c.purchase_method!=="coins"&&<DemoQR amount={Number(c.price)} pass/>))}
        <div className="qrexpiry" id="payExpiry" style={{display:a.paymentPhase==="waiting"?"":"none"}}><svg className="qf-svg-icon" data-qf-icon="clock" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#9201;</span> Time Remaining <span id="payTimer">{qfSvgText((clock(a.seconds)))}</span></div>
      </div>
      <p className="payment-status" id="payStatus">{qfSvgText((a.paymentPhase==="expired"?"Payment Session Expired — Please try again.":a.busy?"Activating pass…":a.paymentError||"Waiting for payment..."))}</p>
    </div>

    <div id="payOk" className={"gpayok"+(a.paymentPhase==="success"?" on":"")}><div className="goi"><svg className="qf-svg-icon qf-icon-good" data-qf-icon="check" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.5 2.5 4.5-5"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#9989;</span></div><h3>Payment Successful</h3><p>Pass activated successfully.</p></div>

    <div style={{"marginTop":".75rem"}}><button className="btn bo bfull" onClick={a.closePayment} disabled={a.busy}>Close</button></div>
  </div>
</div>;
}

function RewardPopup({a,reward}:{a:Extras;reward:Reward}){
    const [countCoins,setCountCoins]=useState(0);
    const [countBalance,setCountBalance]=useState(0);
    const [confetti,setConfetti]=useState(true);

    const [pieces]=useState(()=>Array.from({length:24},(_,i)=>({
        left:(i%2===0?Math.random()*16:84+Math.random()*16)+'%',
        background:['#b5651d','#d4890a','#4a8b6e','#d4875a','#fdf6ee'][i%5],
        animationDelay:Math.random()*.3+'s',
        '--tx':((i%2===0?1:-1)*(40+Math.random()*90))+'px'
    } as CSSProperties)));

    const [coins]=useState(()=>Array.from({length:10},()=>({
        left:5+Math.random()*90+'%',
        animationDelay:Math.random()*.6+'s'
    })));

    useEffect(()=>{
        if(matchMedia('(prefers-reduced-motion: reduce)').matches){
            setCountCoins(reward.coins);
            setCountBalance(reward.balance);
            setConfetti(false);
            return;
        }

        const start=performance.now();

        let frame=0;

        function tick(time:number){
            const advance=(duration:number)=>
                1-Math.pow(1-Math.min(1,(time-start)/duration),3);

            setCountCoins(Math.round(reward.coins*advance(1400)));
            setCountBalance(Math.round(reward.balance*advance(1650)));

            if(time-start<1650)
                frame=requestAnimationFrame(tick);
        }

        frame=requestAnimationFrame(tick);

        const timer=setTimeout(()=>setConfetti(false),2600);

        return ()=>{
            cancelAnimationFrame(frame);
            clearTimeout(timer);
        };
    },[reward.id,reward.coins,reward.balance]);

    return <div id="rewardModal" className={"overlay on"} role={"dialog"} aria-modal={true} aria-label={"Service completed"}>
  <div className="modal qf-static-max-width-5">
    <div className="mico reward-badge-glow qf-static-background-5"><svg className="qf-svg-icon" data-qf-icon="trophy" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M7 3h10v5a5 5 0 0 1-10 0V3ZM7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4M12 13v5m-4 3h8m-6-3h4"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#127942;</span></div>
    <h2>Service Completed Successfully</h2>
    <p>Thank you for choosing QuickFix.</p>
    <div className="mdet qf-static-text-align-padding-bottom">
      <div className="qf-static-padding">
        <div className="qf-static-font-size-font-weight-6" id="rewardCoins">{qfSvgText(("+"+countCoins+" QuickCoins Credited"))}</div>
      </div>
      <div className="qf-static-border-top"></div>
      <div className="qf-static-padding">
        <div className="qf-static-font-size-font-weight-4">Current Wallet Balance</div>
        <div className="qf-static-font-size-font-weight-5" id="rewardBalance">{qfSvgText((countBalance+" QC"))}</div>
      </div>
    </div>
    <div className="qf-static-display-justify-content">
      <button className="btn bp reward-cta" onClick={()=>void a.acknowledge()} disabled={a.busy}>Continue</button>
    </div>
  </div>

        {qfSvgText((confetti&&<>
            <div className="reward-confetti-layer" aria-hidden="true">
                {qfSvgText((pieces.map((style,i)=>
                    <span className="reward-confetti-piece"
                        key={i} style={style}/>)))}
            </div>
            <div className="reward-coin-layer" aria-hidden="true">
                {qfSvgText((coins.map((style,i)=>
                    <span className="reward-coin-piece"
                        key={i} style={style}>{qfSvgText("🪙")}</span>)))}
            </div>
        </>))}
        </div>;
}

export default function CustomerExtras({
    userId,view,walletOpen,onWalletClose,onHome,notify
}:{
    userId:string;
    view:string;
    walletOpen:boolean;
    onWalletClose:()=>void;
    onHome:()=>void;
    notify:(message:string)=>void;
}){
    const a=useCustomerExtras(userId,view,walletOpen,notify);
    useCustomerAlerts(userId);

    const modalId=a.payment?'paymentModal':
        a.reward?'rewardModal':
        a.campaign?'campaignModal':
        walletOpen?'walletModal':null;

    const latest=useRef(a);
    latest.current=a;

    const closeWallet=useRef(onWalletClose);
    closeWallet.current=onWalletClose;

    useEffect(()=>{
        if(!modalId)return;

        const previous=document.activeElement as HTMLElement|null;
        const modal=document.getElementById(modalId);

        if(!modal)return;

        const focusable=()=>Array.from(modal.querySelectorAll<HTMLElement>(
            'button:not([disabled]),a[href],input:not([disabled]),[tabindex="0"]'
        )).filter(el=>el.getClientRects().length>0);

        focusable()[0]?.focus({preventScroll:true});

        function keys(event:KeyboardEvent){
            if(event.key==='Escape'){
                event.preventDefault();

                if(modalId==='walletModal')closeWallet.current();
                else if(modalId==='campaignModal')latest.current.closeCampaign();
                else if(modalId==='paymentModal')latest.current.closePayment();

                return;
            }

            if(event.key!=='Tab')return;

            const items=focusable();

            if(!items.length){
                event.preventDefault();
                return;
            }

            const first=items[0],last=items[items.length-1];

            if(event.shiftKey&&document.activeElement===first){
                event.preventDefault();
                last.focus();
            }else if(!event.shiftKey&&document.activeElement===last){
                event.preventDefault();
                first.focus();
            }
        }

        document.addEventListener('keydown',keys,true);

        return ()=>{
            document.removeEventListener('keydown',keys,true);

            if(previous?.isConnected)
                previous.focus({preventScroll:true});
        };
    },[modalId]);

    return <>
        {qfSvgText((view==='account'&&<AccountPage a={a} onHome={onHome}/>))}
        {qfSvgText((view==='offers'&&<OffersPage a={a}/>))}
        {qfSvgText((view==='passes'&&<PassesPage a={a}/>))}

        {qfSvgText((modalId&&typeof document!=='undefined'&&createPortal(
            <>
                {qfSvgText((modalId==='paymentModal'&&a.payment&&
                    <PaymentPopup a={a} c={a.payment}/>))}
                {qfSvgText((modalId==='rewardModal'&&a.reward&&
                    <RewardPopup key={a.reward.id} a={a} reward={a.reward}/>))}
                {qfSvgText((modalId==='campaignModal'&&a.campaign&&
                    <CampaignPopup a={a} c={a.campaign}/>))}
                {qfSvgText((modalId==='walletModal'&&
                    <Wallet a={a} onWalletClose={onWalletClose}/>))}
            </>,
            document.body
        )))}
    </>;
}

/* QuickFix Phase 7 - Customer loyalty balance */
type QfLoyaltyStatus={
    completed_bookings:number;
    total_earned:number;
    total_used:number;
    reserved:number;
    available:number;
    next_milestone:number;
    bookings_remaining:number;
    next_reward:number;
};

function QfLoyaltyWallet(){
    const [loyalty,setLoyalty]=useState<QfLoyaltyStatus|null>(null);
    const [error,setError]=useState('');
    const [retry,setRetry]=useState(0);

    useEffect(()=>{
        let active=true;

        setLoyalty(null);
        setError('');

        async function load(){
            try{
                const {data,error}=await getBrowserClient()
                    .rpc('qf_loyalty_status');

                if(error)throw error;

                if(data?.success!==true){
                    throw Error('Loyalty balance unavailable.');
                }

                if(active)setLoyalty(data as QfLoyaltyStatus);

            }catch(e){
                if(active)setError(
                    e&&typeof e==='object'&&'message' in e
                        ?String(e.message)
                        :'Could not load loyalty balance.'
                );
            }
        }

        void load();

        return()=>{active=false;};

    },[retry]);

    const money=(v:number)=>'\u20B9'+Number(v||0).toLocaleString('en-IN');

    const row=(label:string,value:string)=>
        <div className="qf-static-padding" key={label}>
            <div className="qf-static-font-size-font-weight-4">{label}</div>
            <div className="qf-static-font-size-font-weight-5">{value}</div>
        </div>;

    return <section
        className="mdet qf-static-text-align-padding-bottom"
        aria-label="Loyalty rewards">

        <strong>Loyalty Rewards</strong>

        {error?<div role="alert">
            <p>{error}</p>
            <button type="button" className="btn bo"
                onClick={()=>setRetry(v=>v+1)}>Retry</button>
        </div>:!loyalty?<p role="status">
            Loading loyalty balance...
        </p>:<>

            {row('Available loyalty balance',money(loyalty.available))}
            {row('Lifetime loyalty rewards',money(loyalty.total_earned))}
            {row('Loyalty discounts used',money(loyalty.total_used))}
            {row('Reserved for active bookings',money(loyalty.reserved))}

            <progress
                max={Math.max(1,loyalty.next_milestone)}
                value={Math.min(
                    loyalty.next_milestone,
                    loyalty.completed_bookings
                )}
                aria-label="Progress toward next loyalty reward"/>

            <p>
                {loyalty.bookings_remaining} more completed booking(s)
                to unlock {money(loyalty.next_reward)} at
                {' '}{loyalty.next_milestone} completed bookings.
            </p>

            <p className="qf-static-font-size-color-16">
                Loyalty discounts automatically apply to eligible cash
                or GPay quotations. Unused rewards remain available for
                future bookings. Visiting fees are excluded.
            </p>

        </>}
    </section>;
}
