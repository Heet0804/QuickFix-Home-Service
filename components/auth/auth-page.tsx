'use client';
import LegalLinks from '../legal-links';
import { qfSvgText } from "@/lib/original-svg-icons";


import { ThemeToggle } from '../theme-provider';
import { useAuth } from './use-auth';
import { type SignupRole } from './account-logic';

function LeftPanel({role}:{role:SignupRole}) {
    const worker = role==='worker';

    const perks = worker
        ? [
            'Jobs matched to your exact skill',
            'Set your own work radius',
            'Manage shift availability',
            'Track earnings after each job'
        ]
        : [
            'Browse 12 service categories',
            'Live job tracking with OTP safety',
            'Try simulated payments',
            'Rate your experience after each job'
        ];

    return <>
        <div className="left-tag">
            {qfSvgText((worker?'For Professionals':'For Homeowners'))}
        </div>

        <p className="left-heading">
            {qfSvgText((worker?'Get jobs that':'Find local'))}<br/>
            <span>{qfSvgText((worker?'match your skill':'home services'))}</span>
        </p>

        <p className="left-desc">
            {qfSvgText((worker
                ? 'Receive job requests filtered by your skill and radius. Manage your availability.'
                : 'Explore home services, compare quotations and try the booking process.'))}
        </p>

        <ul className="left-perks">
            {qfSvgText((perks.map(perk=>
                <li key={perk}>
                    <div className="perk-ico">✓</div>{qfSvgText((perk))}
                </li>
            )))}
        </ul>
    </>;
}

export default function AuthPage() {
    const a = useAuth();

    return <>

<a className="qf-skip-link" href="#main">Skip to main content</a>

<div className="left" role="complementary" aria-label="About QuickFix">
  <a className="left-logo" href="/landing.html">
    <div className="logo-mark">Q</div>
    <span>Quick<em>Fix</em></span>
  </a>
  <span className="left-mobile-tag">Trusted local<br/>services on demand</span>
  <div className="left-main" id="leftMain"><LeftPanel role={a.role}/></div>
  <div className="left-footer">© 2026 QuickFix &nbsp;·&nbsp; <a href="/landing.html">Home</a><LegalLinks/></div>
</div>

<main className="right" id="main" tabIndex={-1}>
  <ThemeToggle className="qf-theme-btn qf-theme-btn--float"/>
  <a className="back-link" href="/landing.html">← Back to Home</a>
  <div className="role-toggle" style={{display:a.recovery?"none":undefined}}>
    <button id="tabUser" onClick={()=>a.switchRole('user')} className={a.tab("rtab",a.role==="user")}><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="M9 21v-7h6v7"/></svg><span>I'm a User</span></button>
    <button id="tabWorker" onClick={()=>a.switchRole('worker')} className={a.tab("rtab",a.role==="worker")}><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18a2.1 2.1 0 0 0 3 3l5.3-5.3a5 5 0 0 0 6.4-6.4L14 13l-3-3Z"/></svg><span>I'm a Professional</span></button>
  </div>
  <div className="auth-box">
    <h1 id="authTitle">{qfSvgText((a.title))}</h1>
    <p className="sub" id="authSub">{qfSvgText((a.subtitle))}</p>
    <div className="form-tabs" style={{display:a.recovery?"none":undefined}}>
      <button id="ftLogin" onClick={()=>a.switchForm('login')} className={a.tab("ftab",a.form==="login")}>Sign In</button>
      <span className="ftab-sep">/</span>
      <button id="ftSignup" onClick={()=>a.switchForm('signup')} className={a.tab("ftab",a.form==="signup")}>Create Account</button>
    </div>
    <div className="err-banner" id="errBanner" style={{display:a.error?"flex":"none"}}>{qfSvgText((a.error?"⚠️ "+a.error:""))}</div>

    <form id="fRecovery" onSubmit={e=>{e.preventDefault();void a.reset()}} className={a.tab("form-panel",a.recovery)}>

      <div className="fg">
        <label className="flabel" htmlFor="resetPass">
          New Password
        </label>
        <div className="qf-password-field"><input id="resetPass" minLength={6} autoComplete="new-password" required={true} className={a.tab("finput",a.invalid.includes("resetPass"),"err")} onInput={()=>a.clearInvalid("resetPass")} type={a.visible.includes("resetPass")?"text":"password"}/><button type="button" className="qf-password-toggle" aria-controls="resetPass" hidden={false} onClick={()=>a.togglePassword("resetPass")} aria-label={a.visible.includes("resetPass")?"Hide password":"Show password"}>{qfSvgText((a.visible.includes("resetPass")?<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-3 3.8"/><path d="M6.5 6.5C3.6 8.4 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.1-.8"/></svg>:<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>))}</button></div>
      </div>

      <div className="fg">
        <label className="flabel" htmlFor="resetPassConfirm">
          Confirm New Password
        </label>
        <div className="qf-password-field"><input id="resetPassConfirm" minLength={6} autoComplete="new-password" required={true} className={a.tab("finput",a.invalid.includes("resetPassConfirm"),"err")} onInput={()=>a.clearInvalid("resetPassConfirm")} type={a.visible.includes("resetPassConfirm")?"text":"password"}/><button type="button" className="qf-password-toggle" aria-controls="resetPassConfirm" hidden={false} onClick={()=>a.togglePassword("resetPassConfirm")} aria-label={a.visible.includes("resetPassConfirm")?"Hide password":"Show password"}>{qfSvgText((a.visible.includes("resetPassConfirm")?<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-3 3.8"/><path d="M6.5 6.5C3.6 8.4 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.1-.8"/></svg>:<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>))}</button></div>
      </div>

      <button type="submit" id="resetPasswordBtn" className={a.tab("submit-btn",a.loading==="resetPasswordBtn","loading")} disabled={a.busy||!a.recoveryReady}>
        <span id="resetPasswordTxt">{qfSvgText((a.loading==="resetPasswordBtn" ? <><span className="spin"></span> {qfSvgText((a.loadingText))}</> : "Update Password"))}</span>
      </button>

      <button type="button" className="sbtn" onClick={()=>void a.exitRecovery()}>
        Back to Sign In
      </button>

    </form>

    
    <div id="fLogin" className={a.tab("form-panel",!a.recovery&&a.form==="login")}>
      <div className="fg"><label htmlFor="lEmail" className="flabel">Email Address</label><input type="email" id="lEmail" autoComplete="username" required={true} placeholder="you@email.com" onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void a.login()}}} className={a.tab("finput",a.invalid.includes("lEmail"),"err")} onInput={()=>a.clearInvalid("lEmail")}/></div>
      <div className="fg"><label htmlFor="lPass" className="flabel">Password</label><div className="qf-password-field"><input id="lPass" autoComplete="current-password" required={true} placeholder="Your password" onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void a.login()}}} className={a.tab("finput",a.invalid.includes("lPass"),"err")} onInput={()=>a.clearInvalid("lPass")} type={a.visible.includes("lPass")?"text":"password"}/><button type="button" className="qf-password-toggle" aria-controls="lPass" hidden={false} onClick={()=>a.togglePassword("lPass")} aria-label={a.visible.includes("lPass")?"Hide password":"Show password"}>{qfSvgText((a.visible.includes("lPass")?<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-3 3.8"/><path d="M6.5 6.5C3.6 8.4 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.1-.8"/></svg>:<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>))}</button></div></div>
      <div className="forgot-row"><a href="#" onClick={e=>{e.preventDefault();void a.forgot()}} className="forgot-link">Forgot password?</a></div>
      <button id="loginBtn" onClick={()=>void a.login()} className={a.tab("submit-btn",a.loading==="loginBtn","loading")} disabled={a.busy}><span id="loginBtnTxt">{qfSvgText((a.loading==="loginBtn" ? <><span className="spin"></span> {qfSvgText((a.loadingText))}</> : "Sign In →"))}</span></button>
    </div>

    
    <div id="fSignupUser" className={a.tab("form-panel",!a.recovery&&a.form==="signup"&&a.role==="user")}>
      <div className="frow">
        <div className="fg"><label htmlFor="suFname" className="flabel">First Name *</label><input type="text" id="suFname" autoComplete="given-name" required={true} placeholder="Rahul" className={a.tab("finput",a.invalid.includes("suFname"),"err")} onInput={()=>a.clearInvalid("suFname")}/></div>
        <div className="fg"><label htmlFor="suLname" className="flabel">Last Name</label><input type="text" id="suLname" autoComplete="family-name" placeholder="Sharma" className={a.tab("finput",a.invalid.includes("suLname"),"err")} onInput={()=>a.clearInvalid("suLname")}/></div>
      </div>
      <div className="fg"><label htmlFor="suEmail" className="flabel">Email Address *</label><input type="email" id="suEmail" autoComplete="email" required={true} placeholder="you@email.com" className={a.tab("finput",a.invalid.includes("suEmail"),"err")} onInput={()=>a.clearInvalid("suEmail")}/></div>
      <div className="fg"><label htmlFor="suPhone" className="flabel">Phone Number *</label><input type="tel" id="suPhone" autoComplete="tel" required={true} placeholder="+91 98765 43210" className={a.tab("finput",a.invalid.includes("suPhone"),"err")} onInput={()=>a.clearInvalid("suPhone")}/></div>
      <div className="fg"><label htmlFor="suLang" className="flabel">Your Language *</label>
        <select id="suLang" required={true} defaultValue={"en"} className={a.tab("fselect",a.invalid.includes("suLang"),"err")} onInput={()=>a.clearInvalid("suLang")}>
  <option value="en">English</option>
  <option value="hinglish">Hinglish (Hindi + English)</option>
</select>
      </div>
      <div className="fg"><label htmlFor="suPass" className="flabel">Password * <span className="flabel-hint">(min 6 characters)</span></label><div className="qf-password-field"><input id="suPass" autoComplete="new-password" required={true} placeholder="Create a password" className={a.tab("finput",a.invalid.includes("suPass"),"err")} onInput={()=>a.clearInvalid("suPass")} type={a.visible.includes("suPass")?"text":"password"}/><button type="button" className="qf-password-toggle" aria-controls="suPass" hidden={false} onClick={()=>a.togglePassword("suPass")} aria-label={a.visible.includes("suPass")?"Hide password":"Show password"}>{qfSvgText((a.visible.includes("suPass")?<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-3 3.8"/><path d="M6.5 6.5C3.6 8.4 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.1-.8"/></svg>:<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>))}</button></div></div>
      <button id="signupUserBtn" onClick={()=>void a.signup('user')} className={a.tab("submit-btn",a.loading==="signupUserBtn","loading")} disabled={a.busy}><span id="suBtnTxt">{qfSvgText((a.loading==="signupUserBtn" ? <><span className="spin"></span> {qfSvgText((a.loadingText))}</> : "Create Account →"))}</span></button>
    </div>

    
    <div id="fSignupWorker" className={a.tab("form-panel",!a.recovery&&a.form==="signup"&&a.role==="worker")}>
      <div className="frow">
        <div className="fg"><label htmlFor="swName" className="flabel">Full Name *</label><input type="text" id="swName" autoComplete="name" required={true} placeholder="Your name" className={a.tab("finput",a.invalid.includes("swName"),"err")} onInput={()=>a.clearInvalid("swName")}/></div>
        <div className="fg"><label htmlFor="swPhone" className="flabel">Phone *</label><input type="tel" id="swPhone" autoComplete="tel" required={true} placeholder="+91 98765 43210" className={a.tab("finput",a.invalid.includes("swPhone"),"err")} onInput={()=>a.clearInvalid("swPhone")}/></div>
      </div>
      <div className="fg"><label htmlFor="swEmail" className="flabel">Email Address *</label><input type="email" id="swEmail" autoComplete="email" required={true} placeholder="you@email.com" className={a.tab("finput",a.invalid.includes("swEmail"),"err")} onInput={()=>a.clearInvalid("swEmail")}/></div>
      <div className="frow">
        <div className="fg"><label htmlFor="swSkill" className="flabel">Skill / Category *</label>
          <select id="swSkill" required={true} onChange={e=>a.changeSkill(e.currentTarget.value)} className={a.tab("fselect",a.invalid.includes("swSkill"),"err")} onInput={()=>a.clearInvalid("swSkill")}>
            <option value="">Select…</option>
            <option>Electrician</option><option>Plumber</option><option>Carpenter</option>
            <option>Painter</option><option>Cleaner</option>
            <option>Mason</option><option>Pest Control</option>
            <option>Appliance Repair</option><option>Locksmith</option>
            <option>Packers &amp; Movers</option>
            <option>Househelp</option>
<option>Massage &amp; Wellness</option>
          </select>
        </div>
        <div className="fg"><label htmlFor="swRadius" className="flabel">Work Radius (km) *</label><input type="number" id="swRadius" required={true} placeholder="e.g. 10" min="1" className={a.tab("finput",a.invalid.includes("swRadius"),"err")} onInput={()=>a.clearInvalid("swRadius")}/></div>
      </div>
      <div className="fg"><label htmlFor="swArea" className="flabel">Area *</label>
        <select id="swArea" required={true} aria-describedby="swAreaStatus" disabled={a.areaState!=="ready"} className={a.tab("fselect",a.invalid.includes("swArea"),"err")} onInput={()=>a.clearInvalid("swArea")}><option value="">{a.areaPlaceholder}</option>{a.areas.map(x=><option key={x.id} value={String(x.id)}>{x.name}</option>)}</select>

<div id="swAreaStatus" role="status" style={{"fontSize":".75rem","color":"var(--text2)","marginTop":".35rem"}}>{qfSvgText((a.areaNote))}</div>

<button type="button" className="sbtn" id="swAreaRetry" onClick={()=>void a.loadAreas()} style={{display:a.areaState==="error"||a.areaState==="empty"?"inline-flex":"none",marginTop:".5rem"}}>
  Retry
</button>
      </div>
      <div className="fg"><label htmlFor="swExp" className="flabel">Years of Experience *</label><input type="number" id="swExp" required={true} placeholder="e.g. 0.5 or 3" min="0" step="any" className={a.tab("finput",a.invalid.includes("swExp"),"err")} onInput={()=>a.clearInvalid("swExp")}/></div>
      <div className="fg"><label htmlFor="swLang" className="flabel">Language you read best *</label>
        <select id="swLang" required={true} defaultValue={"en"} className={a.tab("fselect",a.invalid.includes("swLang"),"err")} onInput={()=>a.clearInvalid("swLang")}>
  <option value="en">English</option>
  <option value="hinglish">Hinglish (Hindi + English)</option>
</select>
      </div>
      <div className="fg" id="swEmergGrp" style={{display:a.emergency?"":"none"}}>
        <label className="emerg-option">
          <input type="checkbox" id="swEmerg" checked={a.emergencyChecked} onChange={e=>a.setEmergencyChecked(e.currentTarget.checked)}/>
          <span>Available During Emergency Hours (8:30 PM - 8:30 AM)</span>
        </label>
      </div>
      <div className="fg">
        <label className="flabel" id="swDocTitle" htmlFor="swDocFile">Sample ID Image *</label>

        <p className="flabel-hint" id="swDocNotice">
          Use a fictional sample image only.
          Do not upload a real Aadhaar, PAN, passport,
          driving licence or other sensitive document.
        </p>
        <label id="swDocLabel" htmlFor="swDocFile" className={a.tab("file-upload-label",!!a.doc,"has-file")}>
          <span className="file-upload-icon"><svg className="qf-svg-icon" data-qf-icon="req" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M7 3.5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z"/><path d="M9 9h6M9 13h6M9 17h3"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#128196;</span></span>
          <span className="file-upload-main">{qfSvgText((a.doc?"File selected":"Click to upload or drag & drop"))}</span>
          <span className="file-upload-sub">Accepted: JPG, JPEG, PNG · Max 5MB</span>
<span className="file-upload-name" id="swDocName" style={{display:a.doc?"block":"none"}}>{qfSvgText((a.doc?"✅ "+a.doc:""))}</span>
<input type="file" id="swDocFile" aria-labelledby="swDocTitle" aria-describedby="swDocNotice" required={true} accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={e=>a.upload(e.currentTarget,'doc')}/>
        </label>
      </div>
      <div className="fg">
        <label className="flabel" id="swPhotoTitle" htmlFor="swPhotoFile">Profile Photo *</label>

        <p className="flabel-hint" id="swPhotoNotice">
          Use a sample image only.
          Profile photos may be publicly visible.
        </p>
        <label id="swPhotoLabel" htmlFor="swPhotoFile" className={a.tab("file-upload-label",!!a.photo,"has-file")}>
          <span className="file-upload-icon"><svg className="qf-svg-icon" data-qf-icon="smile" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M8 9h.01m8 0h.01M8 15q4 4 8 0"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#128578;</span></span>
          <span className="file-upload-main">{qfSvgText((a.photo?"Photo selected":"Click to upload or take a photo"))}</span>
          <span className="file-upload-sub">Accepted: JPG, JPEG, PNG · Max 5MB</span>
          <span className="file-upload-name" id="swPhotoName" style={{display:a.photo?"block":"none"}}>{qfSvgText((a.photo?"✅ "+a.photo:""))}</span>
          <input type="file" id="swPhotoFile" aria-labelledby="swPhotoTitle" aria-describedby="swPhotoNotice" required={true} accept=".jpg,.jpeg,.png,image/jpeg,image/png" capture="user" onChange={e=>a.upload(e.currentTarget,'photo')}/>
        </label>
      </div>
      <div className="fg"><label htmlFor="swPass" className="flabel">Password * <span className="flabel-hint">(min 6 characters)</span></label><div className="qf-password-field"><input id="swPass" autoComplete="new-password" required={true} placeholder="Create a password" className={a.tab("finput",a.invalid.includes("swPass"),"err")} onInput={()=>a.clearInvalid("swPass")} type={a.visible.includes("swPass")?"text":"password"}/><button type="button" className="qf-password-toggle" aria-controls="swPass" hidden={false} onClick={()=>a.togglePassword("swPass")} aria-label={a.visible.includes("swPass")?"Hide password":"Show password"}>{qfSvgText((a.visible.includes("swPass")?<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-3 3.8"/><path d="M6.5 6.5C3.6 8.4 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.1-.8"/></svg>:<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>))}</button></div></div>
      <button id="signupWorkerBtn" onClick={()=>void a.signup('worker')} className={a.tab("submit-btn",a.loading==="signupWorkerBtn","loading")} disabled={a.busy}><span id="swBtnTxt">{qfSvgText((a.loading==="signupWorkerBtn" ? <><span className="spin"></span> {qfSvgText((a.loadingText))}</> : "Register as Professional →"))}</span></button>
    </div>

    
  </div>
</main>

<div id="toast" aria-hidden="true" className={a.tab("toast",a.toastOpen)}>{qfSvgText((a.toast))}</div>

<div className="qf-sr-only" id="qfToastStatus" role="status" aria-atomic="true">{a.toast}</div>

<div className="qf-sr-only" id="qfToastAlert" role="alert" aria-atomic="true">{a.error}</div>











<dialog id="qfLoginStatusDialog" aria-labelledby="qfLoginStatusTitle" aria-describedby="qfLoginStatusText" data-state={a.status?.mode||"pending"} onCancel={e=>e.preventDefault()} ref={a.dialogRef}>

    <div className="qf-login-status-content">

        <div className="qf-login-status-icon" aria-hidden="true" style={{display:a.status?.mode==="success"?"":"none"}}>

            
<svg viewBox="0 0 100 100" fill="none" stroke="var(--teal)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" style={{transform:"scale("+a.scale+")",transformOrigin:"50% 50%"}}>

    <circle className="qf-round" cx="50" cy="50" r="40" transform="rotate(-90 50 50)" strokeDasharray="251.3274" strokeDashoffset={251.3274*(1-a.ring)} opacity={a.ring>0?1:0}/>

    <path className="qf-tick" d="M30 50L44 64L72 36" strokeWidth="5" pathLength="1" strokeDasharray="1" strokeDashoffset={1-a.tick} opacity={a.tick>0?1:0}/>
</svg>


        </div>

        <div role="status" aria-live="polite" aria-atomic="true">

            <h2 id="qfLoginStatusTitle" tabIndex={-1} autoFocus={true}>{qfSvgText((a.status?.title||"Signing in..."))}</h2>

            <p id="qfLoginStatusText">{qfSvgText((a.status?.text||"Please wait while we verify your account."))}</p>

        </div>

    </div>

</dialog>


    </>;
}
