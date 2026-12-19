/* ════════════════════════════════════════════════════════════
   js/common/utils.js — Phase 5.3.4: Shared Utilities

   Generic, page-agnostic helper functions only. No Supabase, no
   configuration, no map/Geoapify/tracking logic, no booking/wallet
   logic, no admin-specific logic. Loaded BEFORE any page-specific
   script (index.js, dashboard.js, profile.js, auth.js, admin.js),
   same global-script architecture established in Phase 5.3.2/5.3.3
   (no import/export — plain top-level declarations in the shared
   global lexical environment).
   ════════════════════════════════════════════════════════════ */

/* showToast and _tt moved to js/common/toast.js in Phase 5.3.5 —
   loaded before this file. */

/* ── FIELD ERROR MARKING ──────────────────────────────────────
   Identical implementation previously duplicated in auth.js and
   index.js. Generic: takes any element id, flags it as errored,
   and clears the flag on the next input/change. */
const qfFieldErrorListeners=new WeakSet();

function markErr(id){
  const el=document.getElementById(id);

  if(!el)return;

  el.classList.add('err');

  if(qfFieldErrorListeners.has(el)) return;

  qfFieldErrorListeners.add(el);

  const clear=()=>{
    el.classList.remove('err');

    el.removeEventListener('input',clear);
    el.removeEventListener('change',clear);

    qfFieldErrorListeners.delete(el);
  };

  el.addEventListener('input',clear);
  el.addEventListener('change',clear);
}

/* ── GENERIC MODAL CLOSE ───────────────────────────────────────
   Identical implementation previously duplicated in index.js and
   dashboard.js. Generic: takes any overlay/modal element id and
   removes its 'on' class. (Page-specific modal helpers with their
   own hardcoded ids — e.g. profile.js's closeBadgesModal(), or
   admin.js's closeCampaignForm() — are NOT this function and were
   left untouched; see explanation below.) */
function closeModal(id){ document.getElementById(id).classList.remove('on'); }

/* ── IST CLOCK ─────────────────────────────────────────────────
   Identical implementation previously duplicated in index.js and
   dashboard.js. Pure helper: returns the current Date shifted to
   Asia/Kolkata time. No DOM, no business logic. */
function getIST(){ return new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Kolkata'})); }

/* ── DATE FORMATTING (guarded variant) ───────────────────────────
   Identical guarded behavior previously duplicated in admin.js
   (as _fmtDate) and profile.js (as fmtDate): returns '—' for a
   falsy input, otherwise 'DD Mon YYYY' in en-IN locale.
   NOTE: index.js also has its own top-level fmtDate(d), but that
   one has NO falsy-guard (new Date(d)... with no `d ? ... : '—'`
   check) — a genuinely different behavior on falsy input. It was
   NOT merged into this shared helper to avoid any risk of changing
   index.js's behavior; see explanation below. Kept under its
   original name, _fmtDate, so admin.js's existing call sites
   (which already say _fmtDate(...)) need no changes. */
function _fmtDate(d){ return d ? new Date(d).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}) : '—'; }

/* ── HTML ESCAPING ─────────────────────────────────────────────
   Previously only in profile.js (escHtml), but explicitly listed
   in the Phase 5.3.4 spec as a canonical "shared generic utility"
   category. Pure string function, zero dependencies. */
function escHtml(s){
  return String(s)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;');
}

/* ── IMAGE COMPRESSION ────────────────────────────────────────
   Resizes an image file down to a max dimension and re-encodes it
   as JPEG at the given quality, via an off-screen canvas. Used
   before every user-photo upload (worker docs/photos, booking
   arrival/completion photos) to keep Storage usage and page load
   times reasonable. Falls back to the original file untouched if
   anything goes wrong (unsupported format, canvas failure, etc.) —
   compression is a nice-to-have, never a blocker on upload. */
function validateWorkerImage(file){
  if(!file){
    return 'Please select an image.';
  }

  const allowedTypes=['image/jpeg','image/png'];
  const allowedExtensions=['jpg','jpeg','png'];
  const extension=file.name.split('.').pop().toLowerCase();

  if(!allowedTypes.includes(file.type) ||
     !allowedExtensions.includes(extension)){
    return 'Invalid file format. Only JPG, JPEG and PNG images are allowed.';
  }

  if(file.size===0){
    return 'The selected image is empty.';
  }

  if(file.size>5242880){
    return 'Image too large. Maximum allowed size is 5MB.';
  }

  return null;
}

function compressImageFile(file, maxDimension=1280, quality=0.75){
  return new Promise((resolve)=>{
    if(!file || !file.type.startsWith('image/')){ resolve(file); return; }
    const img=new Image();
    const reader=new FileReader();
    reader.onload=(e)=>{
      img.onload=()=>{
        let {width,height}=img;
        if(width>maxDimension || height>maxDimension){
          if(width>height){ height=Math.round(height*(maxDimension/width)); width=maxDimension; }
          else{ width=Math.round(width*(maxDimension/height)); height=maxDimension; }
        }
        const canvas=document.createElement('canvas');
        canvas.width=width; canvas.height=height;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(img,0,0,width,height);
        canvas.toBlob((blob)=>{
          if(!blob){ resolve(file); return; }
          const compressed=new File([blob], file.name.replace(/\.\w+$/,'.jpg'), {type:'image/jpeg'});
          resolve(compressed.size<file.size ? compressed : file);
        }, 'image/jpeg', quality);
      };
      img.onerror=()=>resolve(file);
      img.src=e.target.result;
    };
    reader.onerror=()=>resolve(file);
    reader.readAsDataURL(file);
  });
}

/* Phase 18.29 - Selective action and notification sounds */
(function(){
  'use strict';

  let ctx=null, resumeTask=null, uiUntil=0;
  let gestureUnlockTask=null;
  let lastFeedbackAt=-Infinity, lastFeedbackKind='';
  let lastEmittedAt=-Infinity, lastEmittedKind='';

  const sounds={
    success:[[660,0,.085,.075],[990,.105,.12,.075]],
    error:[[420,0,.085,.06],[300,.075,.12,.06]]
  };

  function unlock(fromGesture=false){
    try{
      if(resumeTask && !fromGesture) return resumeTask;

      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC) return;
      if(!ctx) ctx=new AC();

      if(ctx.state!=='running'){
        const task=ctx.resume().then(flushPendingNotifications).catch(()=>{});

        resumeTask=task;

        task.finally(()=>{
          if(resumeTask===task) resumeTask=null;
        });

        return task;
      }

      flushPendingNotifications();
    }catch(e){}
  }

  function scheduleGestureUnlock(){
    if(gestureUnlockTask) return;
    if(ctx?.state==='running' && !pendingNotifications.size) return;

    const nav=window.navigator;
    const ua=nav?.userAgent||'';

    const chromium=/(?:Chrome|Chromium|Edg)\//.test(ua) &&
      !/iPhone|iPad|iPod/.test(ua);

    // Chromium permits Web Audio after sticky user activation.
    // Other browsers retain the direct trusted-gesture path.

    if(!chromium || !nav?.userActivation?.hasBeenActive){
      unlock(true);
      return;
    }

    gestureUnlockTask=new Promise(resolve=>{
      setTimeout(()=>{
        gestureUnlockTask=null;
        resolve(unlock(true));
      },0);
    });
  }

  function emit(kind,queueUI){
    try{
      if(!ctx || ctx.state!=='running') return false;

      const now=Date.now();

      if(lastEmittedKind===kind &&
         now-lastEmittedAt<350) return true;

      const start=queueUI
        ? Math.max(ctx.currentTime+.005,uiUntil)
        : ctx.currentTime+.02;

      let end=start;

      sounds[kind].forEach(([freq,offset,duration,volume])=>{
        const t=start+offset;
        const osc=ctx.createOscillator();
        const gain=ctx.createGain();
        const attack=.008;

        osc.type='sine';
        osc.frequency.value=freq;

        gain.gain.setValueAtTime(.0001,t);
        gain.gain.exponentialRampToValueAtTime(volume,t+attack);
        gain.gain.exponentialRampToValueAtTime(
          .0001,
          t+duration-.005
        );

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.onended=()=>{
          osc.disconnect();
          gain.disconnect();
        };

        osc.start(t);
        osc.stop(t+duration);

        end=Math.max(end,t+duration);
      });

      if(queueUI) uiUntil=end+.008;
      lastEmittedKind=kind;
      lastEmittedAt=now;

      return true;
    }catch(e){
      return false;
    }
  }

  function ui(kind){
    if(ctx?.state==='running'){
      emit(kind,true);
    }else if(gestureUnlockTask || resumeTask){
      const requested=Date.now();
      const task=gestureUnlockTask || resumeTask;

      task.then(()=>{
        if(Date.now()-requested<500){
          emit(kind,true);
        }
      }).catch(()=>{});
    }
  }

  function feedback(kind){
    if(kind!=='success' && kind!=='error') return;
    if(!ctx && !gestureUnlockTask) return;

    const now=Date.now();

    if(lastFeedbackKind===kind && now-lastFeedbackAt<250){
      return;
    }

    lastFeedbackKind=kind;
    lastFeedbackAt=now;

    ui(kind);
  }

  // Unlock audio without playing routine interaction sounds.
  for(const event of ['click','keydown','touchend']){
    document.addEventListener(event,e=>{
      if(!e.isTrusted) return;
      if(window.navigator?.userActivation &&
         !window.navigator.userActivation.isActive) return;
      scheduleGestureUnlock();
    },{capture:true,passive:true});
  }

  // Event-based notification deduplication.
  const heardNotifications=new Set();
  const audioHistoryKey='qf_audio_history_v2';
  const pendingNotifications=new Map();

  function notify(eventKeys,maxAge=60000){
    const keys=(Array.isArray(eventKeys)?eventKeys:[eventKeys])
      .filter(Boolean).map(String);

    keys.forEach(key=>{
      if(!heardNotifications.has(key) &&
         !pendingNotifications.has(key)){
        pendingNotifications.set(
          key,
          {receivedAt:Date.now(),maxAge}
        );
      }
    });

    flushPendingNotifications();

    if(ctx && ctx.state!=='running' && pendingNotifications.size &&
       window.navigator?.userActivation?.hasBeenActive &&
       !gestureUnlockTask){
      unlock();
    }
  }

  function flushPendingNotifications(){
    const time=Date.now();

    for(const [key,entry] of pendingNotifications){
      if(time-entry.receivedAt>entry.maxAge){
        pendingNotifications.delete(key);
      }
    }

    if(ctx?.state!=='running' || !pendingNotifications.size) return;

    const entries=[...pendingNotifications];
    pendingNotifications.clear();

    const keys=entries.map(([key])=>key);

    const playOnce=()=>{
      const now=Date.now();

      if(ctx?.state!=='running'){
        entries.forEach(([key,t])=>pendingNotifications.set(key,t));
        return;
      }

      const history=new Map();

      for(const storageKey of [
        audioHistoryKey,
        'qf_quote_audio_history_v1'
      ]){
        try{
          const saved=JSON.parse(
            localStorage.getItem(storageKey)||'[]'
          );

          if(Array.isArray(saved)){
            for(const row of saved){
              if(Array.isArray(row) &&
                 typeof row[0]==='string' &&
                 Number.isFinite(row[1]) &&
                 now-row[1]<86400000){

                history.set(
                  row[0],
                  Math.max(history.get(row[0])||0,row[1])
                );
              }
            }
          }
        }catch(e){}
      }

      const fresh=entries.filter(([key,entry])=>
        now-entry.receivedAt<=entry.maxAge &&
        !heardNotifications.has(key) &&
        !history.has(key)
      ).map(([key])=>key);

      if(!fresh.length || !emit('success',true)) return;

      fresh.forEach(key=>{
        heardNotifications.add(key);
        history.set(key,now);
      });

      try{
        localStorage.setItem(
          audioHistoryKey,
          JSON.stringify(
            [...history]
              .sort((a,b)=>a[1]-b[1])
              .slice(-300)
          )
        );
      }catch(e){}
    };

    if(window.navigator?.locks?.request){
      window.navigator.locks
        .request('qf-notification-audio-v1',playOnce)
        .catch(playOnce);
    }else{
      playOnce();
    }
  }



  // Shared success sound and notification history.
  function notifyQuote(eventKey){
    const key=String(eventKey||'');
    if(!key) return;

    if(ctx?.state!=='running'){
      if(!window.navigator?.userActivation?.hasBeenActive){
        return;
      }

      if(!gestureUnlockTask) unlock();
    }

    notify(key,1200);
  }

  window.QFSound={
    notifyQuote,
    feedback,
    availability(online){
      ui('success');
    },

    notify
  };
})();

function playNotifySound(eventKeys){
  window.QFSound.notify(eventKeys);
}

function qfAuthEmailValid(value){
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());
}

function qfAuthPhoneValid(value){
  const phone=String(value).replace(/[\s()-]/g,'');
  return /^(?:\+?91)?[6-9]\d{9}$/.test(phone);
}



/* Coalesce background refresh bursts without dropping updates
   received while a refresh is already running. */

function qfCoalesceRefresh(
  run,
  delay=120,
  report=error=>console.warn('Background refresh failed:',error)
){
  let timer=null;
  let busy=false;
  let pending=false;

  function enqueue(){
    pending=true;

    if(timer!==null || busy) return;

    timer=setTimeout(async()=>{
      timer=null;

      if(!pending) return;

      pending=false;
      busy=true;

      try{
        await run();
      }catch(error){
        report(error);
      }finally{
        busy=false;

        if(pending) enqueue();
      }
    },delay);
  }

  return enqueue;
}

/* Separate chat history DOM updates and scroll measurements
   across rendering opportunities. Skip unchanged messages. */

const qfHistoryRenderStates=new WeakMap();

function qfRenderScrollableHistory(
  el,
  markup,
  forceBottom=false,
  isCurrent=()=>true
){
  if(!el) return;

  const old=qfHistoryRenderStates.get(el);
  const first=el.firstChild;

  if(
    !forceBottom &&
    old?.rendered &&
    old.markup===markup &&
    old.first===first
  ){
    return;
  }

  const state={
    markup,
    first,
    rendered:false
  };

  qfHistoryRenderStates.set(el,state);

  const valid=()=>el.isConnected &&
    isCurrent() &&
    qfHistoryRenderStates.get(el)===state &&
    el.firstChild===state.first;

  requestAnimationFrame(()=>requestAnimationFrame(()=>{

    if(!valid()) return;

    const previousScroll=el.scrollTop;

    const bottom=forceBottom ||
      el.scrollHeight-el.clientHeight-previousScroll<60;

    el.innerHTML=markup;

    state.first=el.firstChild;
    state.rendered=true;

    requestAnimationFrame(()=>requestAnimationFrame(()=>{

      if(!valid()) return;

      el.scrollTop=bottom
        ? el.scrollHeight
        : previousScroll;

    }));

  }));
}

const qfNegotiationDateFormatter=
  new Intl.DateTimeFormat('en-IN',{
    day:'numeric',
    month:'short',
    hour:'2-digit',
    minute:'2-digit',
    hour12:true,
    timeZone:'Asia/Kolkata'
  });

function qfNegotiationDate(value){
  const date=new Date(value);

  return Number.isNaN(date.getTime())
    ? 'Invalid Date'
    : qfNegotiationDateFormatter.format(date);
}

;(()=>{
  const selector='.overlay,.modal-bg,.badges-modal-bg';

  const stack=[], opener=new WeakMap(), seen=new WeakSet();

  let previous=document.activeElement;
  let last=null,moving=false;

  const visible=el=>!!el&&el.isConnected&&
    el.getClientRects().length>0&&
    getComputedStyle(el).visibility!=='hidden';

  const separate=()=>document.querySelector('dialog[open]')||
    [...document.querySelectorAll('.qfd-bg')].some(visible);

  const top=()=>stack[stack.length-1]||null;

  const panel=el=>el.matches('[role=dialog]')
    ?el:el.querySelector('.modal,.badges-modal,.cal-modal-box')||el;

  function items(el){
    return [...el.querySelectorAll(
      'button,a[href],input,select,textarea,summary,[tabindex],[contenteditable="true"]'
    )].filter(e=>visible(e)&&!e.disabled&&e.tabIndex>=0&&
      !e.closest('[inert],[hidden],[aria-hidden="true"]'));
  }

  function focus(el){
    moving=true;
    (items(el)[0]||panel(el)).focus({preventScroll:true});
    moving=false;
  }

  function sync(){
    for(let i=stack.length-1;i>=0;i--){
      if(!stack[i].classList.contains('on')||!visible(stack[i])){
        stack.splice(i,1);
      }
    }

    document.querySelectorAll(selector).forEach(el=>{
      if(!el.classList.contains('on')||!visible(el)||stack.includes(el)) return;

      opener.set(el,el.contains(document.activeElement)
        ?previous:document.activeElement);

      const box=panel(el);

      if(!seen.has(el)){
        seen.add(el);
        box.setAttribute('role','dialog');
        box.setAttribute('aria-modal','true');

        if(!box.hasAttribute('tabindex')) box.tabIndex=-1;

        if(!box.hasAttribute('aria-labelledby')&&!box.hasAttribute('aria-label')){
          const h=box.querySelector('h2,h3,h4');

          if(h&&el.id){
            if(!h.id) h.id='qf-title-'+el.id;
            box.setAttribute('aria-labelledby',h.id);
          }else{
            box.setAttribute('aria-label','QuickFix dialog');
          }
        }
      }

      stack.push(el);
    });

    const current=top(),old=last;

    if(current===old) return;
    last=current;

    if(separate()) return;

    const target=old&&opener.get(old);

    if(current){
      if(!current.contains(document.activeElement)){
        if(visible(target)&&!target.disabled&&current.contains(target)){
          target.focus({preventScroll:true});
        }else{
          focus(current);
        }
      }
    }else if(old){
      if(visible(target)&&!target.disabled){
        target.focus({preventScroll:true});
      }else{
        document.getElementById('main')?.focus({preventScroll:true});
      }
    }
  }

  document.addEventListener('focusin',e=>{
    if(moving||separate()) return;

    const el=top();

    if(el&&el.classList.contains('on')&&!el.contains(e.target)){
      focus(el);
    }else if(!e.target.closest(selector)){
      previous=e.target;
    }
  });

  document.addEventListener('keydown',e=>{
    if(e.key!=='Tab' && e.key!=='Escape') return;
    const el=top();

    if(!el||!el.classList.contains('on')||separate()) return;

    const list=items(el);

    if(e.key==='Tab'){
      if(!list.length){
        e.preventDefault();
        focus(el);
        return;
      }

      const first=list[0],last=list[list.length-1];
      const active=document.activeElement;

      if(!list.includes(active)||
         (e.shiftKey&&active===first)||
         (!e.shiftKey&&active===last)){
        e.preventDefault();
        (e.shiftKey?last:first).focus();
      }

    }else if(e.key==='Escape'){

      const close=list.find(b=>
        /^(close(?: calendar| negotiation| menu)?|cancel|dismiss|keep booking|maybe later)$/i
        .test((b.getAttribute('aria-label')||b.textContent||'').trim())
      );

      e.preventDefault();

      if(close){
        e.stopPropagation();
        close.click();
      }
    }
  },true);

  const observer=new MutationObserver(sync);

  document.querySelectorAll(selector).forEach(el=>{
    observer.observe(el,{
      attributes:true,
      attributeFilter:['class','style']
    });
  });

  sync();
})();
