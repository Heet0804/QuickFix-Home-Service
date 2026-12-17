/* ════════════════════════════════════════════════════════════
   js/common/toast.js — Phase 5.3.5: Shared Toast System

   ONLY toast-related code lives here. showToast() + its backing
   _tt timer handle previously lived in js/common/utils.js (moved
   there in Phase 5.3.4); they've now been relocated to this
   dedicated module, per this phase's objective. No other utility
   (markErr, closeModal, getIST, _fmtDate, escHtml) moves — those
   stay in common/utils.js untouched.

   Same non-module, shared-global-scope architecture as every other
   common/*.js file: no import/export. Must be loaded via a plain
   <script> tag before any page-specific script that calls
   showToast() — i.e. before auth.js, index.js, dashboard.js, and
   profile.js. Not required by admin.js or landing.js (neither uses
   a toast — see audit above). */
let _tt;
let _qfAnnouncementTimer;

function qfAnnounceToast(msg,urgent=false){
  const status=document.getElementById('qfToastStatus');
  const alert=document.getElementById('qfToastAlert');

  if(!status||!alert) return;

  clearTimeout(_qfAnnouncementTimer);

  status.textContent='';
  alert.textContent='';

  const target=urgent?alert:status;

  _qfAnnouncementTimer=setTimeout(()=>{
    target.textContent=String(msg??'');
  },50);
}

function showToast(msg,type){
  const t=document.getElementById('toast');

  if(!t) return;

  const message=String(msg??'');

  const urgent=type==='error' ||
    (
      type!=='status' &&
      /^(?:⚠|❌|Error\b|Unable\b|Could not\b|Failed\b|Service not found\b)/i.test(message.trim())
    );

  t.textContent=message;

  qfAnnounceToast(message,urgent);
  t.classList.add('on');
  clearTimeout(_tt);
  /* Phase 5.6.1: was a hardcoded 3500 — now CONSTANTS.TOAST_DURATION_MS.
     toast.js loads after constants.js on every page that uses it
     (auth.html, index.html, worker-dashboard.html, worker-profile.html),
     per each page's existing <script> order — no load-order change needed. */
  _tt=setTimeout(()=>t.classList.remove('on'),CONSTANTS.TOAST_DURATION_MS);
}