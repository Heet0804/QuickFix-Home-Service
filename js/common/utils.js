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

/* QF_SVG_ICONS_V1: Display-only icons; original text and data values are preserved. */
(function(){
  'use strict';

  const icons={"🏠":"<svg class=\"qf-svg-icon\" data-qf-icon=\"home\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 10.5 12 3l9 7.5\"/><path d=\"M5 9.5V20h14V9.5\"/><path d=\"M10 20v-6h4v6\"/></svg>","🏡":"<svg class=\"qf-svg-icon\" data-qf-icon=\"home\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 10.5 12 3l9 7.5\"/><path d=\"M5 9.5V20h14V9.5\"/><path d=\"M10 20v-6h4v6\"/></svg>","📅":"<svg class=\"qf-svg-icon\" data-qf-icon=\"cal\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3\" y=\"4.5\" width=\"18\" height=\"16\" rx=\"2.5\"/><path d=\"M3 9.5h18M8 3v3M16 3v3\"/></svg>","📋":"<svg class=\"qf-svg-icon\" data-qf-icon=\"req\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 3.5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z\"/><path d=\"M9 9h6M9 13h6M9 17h3\"/></svg>","📄":"<svg class=\"qf-svg-icon\" data-qf-icon=\"req\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 3.5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z\"/><path d=\"M9 9h6M9 13h6M9 17h3\"/></svg>","🎁":"<svg class=\"qf-svg-icon\" data-qf-icon=\"gift\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3.5\" y=\"8.5\" width=\"17\" height=\"4\" rx=\"1\"/><path d=\"M5 12.5V20h14v-7.5M12 8.5V20\"/><path d=\"M12 8.5C10 8.5 8 8 8 6.2 8 4.9 9 4 10.2 4 11.5 4 12 6 12 8.5Zm0 0c2 0 4-.5 4-2.3C16 4.9 15 4 13.8 4 12.5 4 12 6 12 8.5Z\"/></svg>","🎉":"<svg class=\"qf-svg-icon\" data-qf-icon=\"gift\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3.5\" y=\"8.5\" width=\"17\" height=\"4\" rx=\"1\"/><path d=\"M5 12.5V20h14v-7.5M12 8.5V20\"/><path d=\"M12 8.5C10 8.5 8 8 8 6.2 8 4.9 9 4 10.2 4 11.5 4 12 6 12 8.5Zm0 0c2 0 4-.5 4-2.3C16 4.9 15 4 13.8 4 12.5 4 12 6 12 8.5Z\"/></svg>","🎫":"<svg class=\"qf-svg-icon\" data-qf-icon=\"ticket\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 9a2 2 0 0 0 0 6v2.5A1.5 1.5 0 0 0 4.5 19h15a1.5 1.5 0 0 0 1.5-1.5V15a2 2 0 0 1 0-6V6.5A1.5 1.5 0 0 0 19.5 5h-15A1.5 1.5 0 0 0 3 6.5Z\"/><path d=\"M14 5v14\" stroke-dasharray=\"2 2.5\"/></svg>","👤":"<svg class=\"qf-svg-icon\" data-qf-icon=\"user\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4.5 20a7.5 7.5 0 0 1 15 0\"/></svg>","👶":"<svg class=\"qf-svg-icon\" data-qf-icon=\"user\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4.5 20a7.5 7.5 0 0 1 15 0\"/></svg>","👷":"<svg class=\"qf-svg-icon\" data-qf-icon=\"user\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4.5 20a7.5 7.5 0 0 1 15 0\"/></svg>","💰":"<svg class=\"qf-svg-icon\" data-qf-icon=\"wallet\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3\"/><path d=\"M4 7.5V17a2 2 0 0 0 2 2h12.5a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 18.5 8H6.5A2.5 2.5 0 0 1 4 7.5Z\"/><circle cx=\"16\" cy=\"13.5\" r=\"1\"/></svg>","💸":"<svg class=\"qf-svg-icon\" data-qf-icon=\"wallet\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3\"/><path d=\"M4 7.5V17a2 2 0 0 0 2 2h12.5a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 18.5 8H6.5A2.5 2.5 0 0 1 4 7.5Z\"/><circle cx=\"16\" cy=\"13.5\" r=\"1\"/></svg>","❌":"<svg class=\"qf-svg-icon qf-icon-bad\" data-qf-icon=\"x\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 6l12 12M18 6 6 18\"/></svg>","⚠":"<svg class=\"qf-svg-icon qf-icon-warn\" data-qf-icon=\"alert\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 3.5 2.5 20h19L12 3.5Z\"/><path d=\"M12 10v4.5M12 17.5v.01\"/></svg>","💬":"<svg class=\"qf-svg-icon\" data-qf-icon=\"chat\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z\"/></svg>","🗣":"<svg class=\"qf-svg-icon\" data-qf-icon=\"chat\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z\"/></svg>","🔒":"<svg class=\"qf-svg-icon\" data-qf-icon=\"lock\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"4.5\" y=\"10.5\" width=\"15\" height=\"10\" rx=\"2.5\"/><path d=\"M8 10.5V8a4 4 0 0 1 8 0v2.5M12 15v2\"/></svg>","🔐":"<svg class=\"qf-svg-icon\" data-qf-icon=\"lock\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"4.5\" y=\"10.5\" width=\"15\" height=\"10\" rx=\"2.5\"/><path d=\"M8 10.5V8a4 4 0 0 1 8 0v2.5M12 15v2\"/></svg>","📍":"<svg class=\"qf-svg-icon\" data-qf-icon=\"pin\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z\"/><circle cx=\"12\" cy=\"9.5\" r=\"2.5\"/></svg>","📌":"<svg class=\"qf-svg-icon\" data-qf-icon=\"pin\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z\"/><circle cx=\"12\" cy=\"9.5\" r=\"2.5\"/></svg>","✅":"<svg class=\"qf-svg-icon qf-icon-good\" data-qf-icon=\"check\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"m8.5 12.2 2.5 2.5 4.5-5\"/></svg>","🪙":"<svg class=\"qf-svg-icon\" data-qf-icon=\"coin\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"8.5\"/><circle cx=\"12\" cy=\"12\" r=\"4.5\"/></svg>","⚡":"<svg class=\"qf-svg-icon\" data-qf-icon=\"bolt\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z\"/></svg>","🔧":"<svg class=\"qf-svg-icon\" data-qf-icon=\"wrench\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z\"/></svg>","🛠":"<svg class=\"qf-svg-icon\" data-qf-icon=\"wrench\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z\"/></svg>","🪚":"<svg class=\"qf-svg-icon\" data-qf-icon=\"wrench\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z\"/></svg>","🔨":"<svg class=\"qf-svg-icon\" data-qf-icon=\"hammer\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9\"/><path d=\"m18 15 4-4\"/><path d=\"m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5\"/></svg>","🎨":"<svg class=\"qf-svg-icon\" data-qf-icon=\"roller\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"4\" y=\"4\" width=\"14\" height=\"5\" rx=\"1.5\"/><path d=\"M18 6.5h2v5H12v3\"/><rect x=\"10.5\" y=\"14.5\" width=\"3\" height=\"6\" rx=\"1\"/></svg>","🧹":"<svg class=\"qf-svg-icon\" data-qf-icon=\"broom\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m16 22-1-4\"/><path d=\"M19 14a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2h-3a1 1 0 0 1-1-1V4a2 2 0 0 0-4 0v5a1 1 0 0 1-1 1H6a2 2 0 0 0-2 2v1a1 1 0 0 0 1 1\"/><path d=\"M19 14H5l-1.973 6.767A1 1 0 0 0 4 22h16a1 1 0 0 0 .973-1.233z\"/><path d=\"m8 22 1-4\"/></svg>","🧱":"<svg class=\"qf-svg-icon\" data-qf-icon=\"bricks\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3.5\" y=\"5\" width=\"17\" height=\"14\" rx=\"1.5\"/><path d=\"M3.5 9.7h17M3.5 14.3h17M10 5v4.7M15 9.7v4.6M8 14.3V19\"/></svg>","🐜":"<svg class=\"qf-svg-icon\" data-qf-icon=\"bug\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><ellipse cx=\"12\" cy=\"14\" rx=\"4\" ry=\"5.5\"/><path d=\"M12 8.5v11M9.5 5l1.5 2.5M14.5 5 13 7.5M3.5 12.5 8 13M3.5 18l4.7-2M20.5 12.5 16 13M20.5 18l-4.7-2\"/></svg>","🪲":"<svg class=\"qf-svg-icon\" data-qf-icon=\"bug\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><ellipse cx=\"12\" cy=\"14\" rx=\"4\" ry=\"5.5\"/><path d=\"M12 8.5v11M9.5 5l1.5 2.5M14.5 5 13 7.5M3.5 12.5 8 13M3.5 18l4.7-2M20.5 12.5 16 13M20.5 18l-4.7-2\"/></svg>","🦟":"<svg class=\"qf-svg-icon\" data-qf-icon=\"bug\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><ellipse cx=\"12\" cy=\"14\" rx=\"4\" ry=\"5.5\"/><path d=\"M12 8.5v11M9.5 5l1.5 2.5M14.5 5 13 7.5M3.5 12.5 8 13M3.5 18l4.7-2M20.5 12.5 16 13M20.5 18l-4.7-2\"/></svg>","🐀":"<svg class=\"qf-svg-icon\" data-qf-icon=\"bug\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><ellipse cx=\"12\" cy=\"14\" rx=\"4\" ry=\"5.5\"/><path d=\"M12 8.5v11M9.5 5l1.5 2.5M14.5 5 13 7.5M3.5 12.5 8 13M3.5 18l4.7-2M20.5 12.5 16 13M20.5 18l-4.7-2\"/></svg>","🪱":"<svg class=\"qf-svg-icon\" data-qf-icon=\"bug\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><ellipse cx=\"12\" cy=\"14\" rx=\"4\" ry=\"5.5\"/><path d=\"M12 8.5v11M9.5 5l1.5 2.5M14.5 5 13 7.5M3.5 12.5 8 13M3.5 18l4.7-2M20.5 12.5 16 13M20.5 18l-4.7-2\"/></svg>","🔌":"<svg class=\"qf-svg-icon\" data-qf-icon=\"plug\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M9 3.5v5M15 3.5v5\"/><path d=\"M6.5 8.5h11V12a5.5 5.5 0 0 1-11 0V8.5Z\"/><path d=\"M12 17.5v3\"/></svg>","🔑":"<svg class=\"qf-svg-icon\" data-qf-icon=\"key\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"8\" cy=\"15\" r=\"4\"/><path d=\"m11 12 9-9M16 7l3 3M14 9l2 2\"/></svg>","📦":"<svg class=\"qf-svg-icon\" data-qf-icon=\"box\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 3 20.5 7.5v9L12 21l-8.5-4.5v-9L12 3Z\"/><path d=\"M3.5 7.5 12 12l8.5-4.5M12 12v9\"/></svg>","💵":"<svg class=\"qf-svg-icon\" data-qf-icon=\"cash\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"2\" y=\"5.5\" width=\"20\" height=\"13\" rx=\"2\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M5 9h1m12 6h1\"/></svg>","💳":"<svg class=\"qf-svg-icon\" data-qf-icon=\"card\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M2 10h20M6 15h4\"/></svg>","📱":"<svg class=\"qf-svg-icon\" data-qf-icon=\"phonepay\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M8 2H2v6M16 2h6v6M2 16v6h6M22 16v6h-6\"/><rect x=\"5.5\" y=\"5.5\" width=\"5\" height=\"5\" rx=\"0.5\"/><rect x=\"13.5\" y=\"5.5\" width=\"5\" height=\"5\" rx=\"0.5\"/><rect x=\"5.5\" y=\"13.5\" width=\"5\" height=\"5\" rx=\"0.5\"/><path d=\"M13.5 13.5H16v2.5h2.5v2.5h-5M18.5 13.5v.5\"/></svg>","⏰":"<svg class=\"qf-svg-icon\" data-qf-icon=\"clock\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/></svg>","⏱":"<svg class=\"qf-svg-icon\" data-qf-icon=\"clock\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/></svg>","🕒":"<svg class=\"qf-svg-icon\" data-qf-icon=\"clock\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/></svg>","🕙":"<svg class=\"qf-svg-icon\" data-qf-icon=\"clock\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/></svg>","⏳":"<svg class=\"qf-svg-icon\" data-qf-icon=\"hourglass\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 3h12M6 21h12M7 3v3l5 6-5 6v3M17 3v3l-5 6 5 6v3\"/></svg>","⭐":"<svg class=\"qf-svg-icon\" data-qf-icon=\"star\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M12 2.8 14.8 9l6.7.7-5 4.6 1.5 6.6-6-3.4-6 3.4 1.5-6.6-5-4.6L9.2 9Z\"/></svg>","🌟":"<svg class=\"qf-svg-icon\" data-qf-icon=\"star\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M12 2.8 14.8 9l6.7.7-5 4.6 1.5 6.6-6-3.4-6 3.4 1.5-6.6-5-4.6L9.2 9Z\"/></svg>","✨":"<svg class=\"qf-svg-icon\" data-qf-icon=\"sparkle\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z\"/></svg>","💫":"<svg class=\"qf-svg-icon\" data-qf-icon=\"sparkle\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z\"/></svg>","🥇":"<svg class=\"qf-svg-icon qf-icon-gold\" data-qf-icon=\"medal\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"15\" r=\"5\"/><path d=\"M8 11 5 3h5l2 5 2-5h5l-3 8\"/></svg>","🥈":"<svg class=\"qf-svg-icon qf-icon-silver\" data-qf-icon=\"medal\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"15\" r=\"5\"/><path d=\"M8 11 5 3h5l2 5 2-5h5l-3 8\"/></svg>","🥉":"<svg class=\"qf-svg-icon qf-icon-bronze\" data-qf-icon=\"medal\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"15\" r=\"5\"/><path d=\"M8 11 5 3h5l2 5 2-5h5l-3 8\"/></svg>","🏅":"<svg class=\"qf-svg-icon\" data-qf-icon=\"medal\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"15\" r=\"5\"/><path d=\"M8 11 5 3h5l2 5 2-5h5l-3 8\"/></svg>","🏆":"<svg class=\"qf-svg-icon\" data-qf-icon=\"trophy\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 3h10v5a5 5 0 0 1-10 0V3ZM7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4M12 13v5m-4 3h8m-6-3h4\"/></svg>","🚨":"<svg class=\"qf-svg-icon\" data-qf-icon=\"siren\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 17V11a7 7 0 0 1 14 0v6M3 17h18v4H3ZM12 2V0M3 5 1 3m20 2 2-2\"/></svg>","🚫":"<svg class=\"qf-svg-icon\" data-qf-icon=\"ban\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m6 6 12 12\"/></svg>","🔍":"<svg class=\"qf-svg-icon\" data-qf-icon=\"search\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"m15.5 15.5 5 5\"/></svg>","📞":"<svg class=\"qf-svg-icon\" data-qf-icon=\"handset\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 3 3 5c0 9 7 16 16 16l2-3-5-4-3 3c-3-1-5-3-6-6l3-3Z\"/></svg>","🖌":"<svg class=\"qf-svg-icon\" data-qf-icon=\"brush\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m14 4 6 6-10 9-5 1 1-5ZM12 6l6 6\"/></svg>","💅":"<svg class=\"qf-svg-icon\" data-qf-icon=\"brush\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m14 4 6 6-10 9-5 1 1-5ZM12 6l6 6\"/></svg>","✏":"<svg class=\"qf-svg-icon\" data-qf-icon=\"edit\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 20h4L20 8l-4-4L4 16zM14 6l4 4\"/></svg>","📝":"<svg class=\"qf-svg-icon\" data-qf-icon=\"edit\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 20h4L20 8l-4-4L4 16zM14 6l4 4\"/></svg>","🗑":"<svg class=\"qf-svg-icon\" data-qf-icon=\"trash\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7\"/></svg>","🪪":"<svg class=\"qf-svg-icon\" data-qf-icon=\"id\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><circle cx=\"8\" cy=\"10\" r=\"2\"/><path d=\"M5 15c0-3 6-3 6 0M14 9h5m-5 4h5\"/></svg>","🪟":"<svg class=\"qf-svg-icon\" data-qf-icon=\"window\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"4\" y=\"3\" width=\"16\" height=\"18\" rx=\"2\"/><path d=\"M12 3v18M4 12h16\"/></svg>","🏗":"<svg class=\"qf-svg-icon\" data-qf-icon=\"building\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"4\" y=\"3\" width=\"16\" height=\"18\" rx=\"2\"/><path d=\"M8 7h1m6 0h1M8 11h1m6 0h1M8 15h1m6 0h1M10 21v-3h4v3\"/></svg>","🏙":"<svg class=\"qf-svg-icon\" data-qf-icon=\"building\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"4\" y=\"3\" width=\"16\" height=\"18\" rx=\"2\"/><path d=\"M8 7h1m6 0h1M8 11h1m6 0h1M8 15h1m6 0h1M10 21v-3h4v3\"/></svg>","💪":"<svg class=\"qf-svg-icon\" data-qf-icon=\"strength\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 17c5 5 16 3 16-5 0-3-4-5-7-2l1-5-4-1-3 6-3 3Z\"/></svg>","🛣":"<svg class=\"qf-svg-icon\" data-qf-icon=\"road\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"3.5\" cy=\"21\" r=\"1.8\"/><path d=\"M5.3 21 H14 C21 21 21 14.5 14 14.5 H8 C2 14.5 2 8 8 8 H16\"/><path d=\"M17 10 S12 5.8 12 4 A5 5 0 0 1 22 4 C22 6 17 10 17 10Z\"/><circle cx=\"17\" cy=\"4\" r=\"1.4\"/></svg>","🛡":"<svg class=\"qf-svg-icon\" data-qf-icon=\"shield\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 3 3.5 6v6c0 5 8.5 9 8.5 9s8.5-4 8.5-9V6ZM8 12l3 3 5-6\"/></svg>","🔰":"<svg class=\"qf-svg-icon\" data-qf-icon=\"shield\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 3 3.5 6v6c0 5 8.5 9 8.5 9s8.5-4 8.5-9V6ZM8 12l3 3 5-6\"/></svg>","🔁":"<svg class=\"qf-svg-icon\" data-qf-icon=\"repeat\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 10V8a3 3 0 0 1 3-3h12l-3-3m3 3-3 3M21 14v2a3 3 0 0 1-3 3H6l3 3m-3-3 3-3\"/></svg>","🔄":"<svg class=\"qf-svg-icon\" data-qf-icon=\"repeat\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 10V8a3 3 0 0 1 3-3h12l-3-3m3 3-3 3M21 14v2a3 3 0 0 1-3 3H6l3 3m-3-3 3-3\"/></svg>","🚑":"<svg class=\"qf-svg-icon\" data-qf-icon=\"ambulance\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"2\" y=\"5\" width=\"14\" height=\"12\" rx=\"2\"/><path d=\"M16 10h3l3 4v3h-6M9 8v6M6 11h6\"/><circle cx=\"6\" cy=\"18\" r=\"2\"/><circle cx=\"18\" cy=\"18\" r=\"2\"/></svg>","🚦":"<svg class=\"qf-svg-icon\" data-qf-icon=\"traffic\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"7\" y=\"2\" width=\"10\" height=\"20\" rx=\"2\"/><circle cx=\"12\" cy=\"6\" r=\"1.7\"/><circle cx=\"12\" cy=\"12\" r=\"1.7\"/><circle cx=\"12\" cy=\"18\" r=\"1.7\"/></svg>","📖":"<svg class=\"qf-svg-icon\" data-qf-icon=\"book\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 5c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2zM12 7v14\"/></svg>","🧪":"<svg class=\"qf-svg-icon\" data-qf-icon=\"tube\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M8 3h8M9 3v9l-5 8h16l-5-8V3M7 16h10\"/></svg>","📷":"<svg class=\"qf-svg-icon\" data-qf-icon=\"camera\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"2\" y=\"6\" width=\"20\" height=\"15\" rx=\"2\"/><circle cx=\"12\" cy=\"13\" r=\"4\"/><path d=\"M8 6l2-3h4l2 3\"/></svg>","🚿":"<svg class=\"qf-svg-icon\" data-qf-icon=\"shower\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 11V6a4 4 0 0 1 8 0v2M7 12h12M9 9h8l2 3H7ZM9 16v1m3-1v1m3-1v1m3-1v1m-9 3v1m6-1v1\"/></svg>","♨":"<svg class=\"qf-svg-icon\" data-qf-icon=\"heat\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6 21h12M7 17c-4-4 4-5 0-9m5 9c-4-5 4-5 0-13m5 13c-4-4 4-5 0-9\"/></svg>","🚪":"<svg class=\"qf-svg-icon\" data-qf-icon=\"door\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"5\" y=\"2\" width=\"14\" height=\"20\" rx=\"1\"/><circle cx=\"15\" cy=\"12\" r=\"0.6\"/></svg>","🗄":"<svg class=\"qf-svg-icon\" data-qf-icon=\"cabinet\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"4\" y=\"3\" width=\"16\" height=\"18\" rx=\"2\"/><path d=\"M4 12h16M11 7h2m-2 9h2\"/></svg>","🛏":"<svg class=\"qf-svg-icon\" data-qf-icon=\"bed\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 19V6m18 13v-8M3 10h18v7H3M6 7h5v3\"/></svg>","💧":"<svg class=\"qf-svg-icon\" data-qf-icon=\"drop\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 3C10 7 5 11 5 15a7 7 0 0 0 14 0c0-4-5-8-7-12Z\"/></svg>","🛋":"<svg class=\"qf-svg-icon\" data-qf-icon=\"sofa\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 13V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v5M4 19v2m16-2v2M5 13a2.5 2.5 0 1 0-3 2v4h20v-4a2.5 2.5 0 1 0-3-2v2H5Z\"/></svg>","❄":"<svg class=\"qf-svg-icon\" data-qf-icon=\"snow\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3m-6 16 3-3 3 3\"/></svg>","🧊":"<svg class=\"qf-svg-icon\" data-qf-icon=\"snow\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3m-6 16 3-3 3 3\"/></svg>","🧺":"<svg class=\"qf-svg-icon\" data-qf-icon=\"basket\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 9h18l-2 11H5ZM7 9l5-6 5 6m-8 4v4m6-4v4\"/></svg>","😊":"<svg class=\"qf-svg-icon\" data-qf-icon=\"smile\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8 9h.01m8 0h.01M8 15q4 4 8 0\"/></svg>","🙂":"<svg class=\"qf-svg-icon\" data-qf-icon=\"smile\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8 9h.01m8 0h.01M8 15q4 4 8 0\"/></svg>","💆":"<svg class=\"qf-svg-icon\" data-qf-icon=\"smile\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8 9h.01m8 0h.01M8 15q4 4 8 0\"/></svg>","😠":"<svg class=\"qf-svg-icon\" data-qf-icon=\"angry\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m6 8 4 2m8-2-4 2M8 17q4-4 8 0\"/></svg>","💼":"<svg class=\"qf-svg-icon\" data-qf-icon=\"briefcase\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3\" y=\"7\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"M8 7V3h8v4M3 12h18M10 12v2h4v-2\"/></svg>","🤝":"<svg class=\"qf-svg-icon\" data-qf-icon=\"handshake\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 11 7 5l5 3 5-3 4 6-7 8-4-2-7-6ZM12 8l-4 4 2 2 3-3 6 5\"/></svg>","🔥":"<svg class=\"qf-svg-icon\" data-qf-icon=\"flame\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 2c1 7 7 8 7 14a7 7 0 0 1-14 0c0-4 4-6 7-14ZM12 12c0 4-3 4-3 6a3 3 0 0 0 6 0c0-2-2-3-3-6Z\"/></svg>","📊":"<svg class=\"qf-svg-icon\" data-qf-icon=\"chart\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 3v18h18M7 17v-5m5 5V7m5 10v-8\"/></svg>","💡":"<svg class=\"qf-svg-icon\" data-qf-icon=\"bulb\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M9 18h6m-5 3h4M8 15a7 7 0 1 1 8 0l-1 3H9Z\"/></svg>","🔋":"<svg class=\"qf-svg-icon\" data-qf-icon=\"battery\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3\" y=\"6\" width=\"17\" height=\"12\" rx=\"2\"/><path d=\"M20 10h2v4h-2M6 9h8v6H6Z\"/></svg>","🚰":"<svg class=\"qf-svg-icon\" data-qf-icon=\"tap\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 8h18v5h-5v-2H8v5H3ZM9 8V4m-3 0h6M16 17l2 3 2-3\"/></svg>","🚽":"<svg class=\"qf-svg-icon\" data-qf-icon=\"toilet\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 3h8v9H5ZM5 12h15c0 5-3 7-7 7H9l-2 3h10M13 12V7\"/></svg>","🪑":"<svg class=\"qf-svg-icon\" data-qf-icon=\"chair\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 3h10v10H7ZM5 13h14v4H5ZM7 17v5m10-5v5\"/></svg>","🔤":"<svg class=\"qf-svg-icon\" data-qf-icon=\"letter\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 20 9 4l6 16M5 15h8M17 9h4m-2-2v11\"/></svg>","🍽":"<svg class=\"qf-svg-icon\" data-qf-icon=\"utensils\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 3v7a3 3 0 0 0 6 0V3M8 3v19M19 3c-5 4-5 10 0 10v9Z\"/></svg>","🌿":"<svg class=\"qf-svg-icon\" data-qf-icon=\"leaf\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M20 3C5 3 3 9 5 15s14 6 15-12ZM4 21 16 8\"/></svg>","🪒":"<svg class=\"qf-svg-icon\" data-qf-icon=\"scissors\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m8 8 13 13M8 16 21 3\"/><circle cx=\"5\" cy=\"5\" r=\"3\"/><circle cx=\"5\" cy=\"19\" r=\"3\"/></svg>","💇":"<svg class=\"qf-svg-icon\" data-qf-icon=\"scissors\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m8 8 13 13M8 16 21 3\"/><circle cx=\"5\" cy=\"5\" r=\"3\"/><circle cx=\"5\" cy=\"19\" r=\"3\"/></svg>","🚚":"<svg class=\"qf-svg-icon\" data-qf-icon=\"truck\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"2\" y=\"5\" width=\"14\" height=\"12\" rx=\"2\"/><path d=\"M16 10h4l2 4v3h-6\"/><circle cx=\"6\" cy=\"18\" r=\"2\"/><circle cx=\"18\" cy=\"18\" r=\"2\"/></svg>","🚗":"<svg class=\"qf-svg-icon\" data-qf-icon=\"car\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 15V9l3-5h12l3 5v6H3ZM3 9h18M5 15v4h3v-4m8 0v4h3v-4\"/></svg>","🛒":"<svg class=\"qf-svg-icon\" data-qf-icon=\"cart\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M2 3h3l3 12h11l3-9H6\"/><circle cx=\"9\" cy=\"20\" r=\"1.5\"/><circle cx=\"18\" cy=\"20\" r=\"1.5\"/></svg>","🛁":"<svg class=\"qf-svg-icon\" data-qf-icon=\"bath\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 12h18v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5ZM5 12V5a2 2 0 0 1 4 0M7 20l-1 2m11-2 1 2\"/></svg>","🔔":"<svg class=\"qf-svg-icon\" data-qf-icon=\"bell\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 17h14l-2-3V9a5 5 0 0 0-10 0v5ZM10 21h4\"/></svg>","🏁":"<svg class=\"qf-svg-icon\" data-qf-icon=\"flag\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 22V3h14l-3 5 3 5H5\"/></svg>","🚧":"<svg class=\"qf-svg-icon\" data-qf-icon=\"barrier\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 7h18v7H3ZM6 14v7m12-7v7M5 7l5 7m5-7 5 7\"/></svg>","💎":"<svg class=\"qf-svg-icon\" data-qf-icon=\"gem\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 8 7 3h10l4 5-9 13ZM3 8h18M7 3l5 18 5-18\"/></svg>","⚪":"<svg class=\"qf-svg-icon qf-icon-muted\" data-qf-icon=\"dot\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"6\" fill=\"currentColor\" stroke=\"none\"/></svg>","🟡":"<svg class=\"qf-svg-icon qf-icon-warn\" data-qf-icon=\"dot\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"6\" fill=\"currentColor\" stroke=\"none\"/></svg>","🟢":"<svg class=\"qf-svg-icon qf-icon-good\" data-qf-icon=\"dot\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"6\" fill=\"currentColor\" stroke=\"none\"/></svg>","🔴":"<svg class=\"qf-svg-icon qf-icon-bad\" data-qf-icon=\"dot\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"6\" fill=\"currentColor\" stroke=\"none\"/></svg>","🪣":"<svg class=\"qf-svg-icon\" data-qf-icon=\"bucket\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 8h14l-2 13H7ZM8 8V6a4 4 0 0 1 8 0v2\"/></svg>","🍳":"<svg class=\"qf-svg-icon\" data-qf-icon=\"pan\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"10\" cy=\"10\" r=\"7\"/><path d=\"m15 15 6 6\"/></svg>","🍲":"<svg class=\"qf-svg-icon\" data-qf-icon=\"pan\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"10\" cy=\"10\" r=\"7\"/><path d=\"m15 15 6 6\"/></svg>","🌀":"<svg class=\"qf-svg-icon\" data-qf-icon=\"swirl\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 3a9 9 0 1 1-9 9 6 6 0 1 0 12 0 3 3 0 1 0-6 0\"/></svg>","👍":"<svg class=\"qf-svg-icon\" data-qf-icon=\"thumb\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7 10 11 3c3 0 3 3 1 7h6a2 2 0 0 1 2 2l-2 7H7ZM3 10h4v9H3Z\"/></svg>","🕳":"<svg class=\"qf-svg-icon\" data-qf-icon=\"hole\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><ellipse cx=\"12\" cy=\"13\" rx=\"9\" ry=\"5\"/></svg>","🧼":"<svg class=\"qf-svg-icon\" data-qf-icon=\"soap\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3\" y=\"9\" width=\"18\" height=\"12\" rx=\"4\"/><circle cx=\"8\" cy=\"5\" r=\"2\"/><circle cx=\"15\" cy=\"3\" r=\"1\"/></svg>","🪨":"<svg class=\"qf-svg-icon\" data-qf-icon=\"rock\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 17 5 8 11 3 18 6 21 15 16 21H7Z\"/></svg>","🦶":"<svg class=\"qf-svg-icon\" data-qf-icon=\"activity\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 3c-2 3-2 7-4 9-4 3-3 8 1 8 7 0 11-8 8-13-1-3-3-4-5-4Z\"/></svg>"};
  const pattern="[🏠🏡📅📋📄🎁🎉🎫👤👶👷💰💸❌⚠💬🗣🔒🔐📍📌✅🪙⚡🔧🛠🪚🔨🎨🧹🧱🐜🪲🦟🐀🪱🔌🔑📦💵💳📱⏰⏱🕒🕙⏳⭐🌟✨💫🥇🥈🥉🏅🏆🚨🚫🔍📞🖌💅✏📝🗑🪪🪟🏗🏙💪🛣🛡🔰🔁🔄🚑🚦📖🧪📷🚿♨🚪🗄🛏💧🛋❄🧊🧺😊🙂💆😠💼🤝🔥📊💡🔋🚰🚽🪑🔤🍽🌿🪒💇🚚🚗🛒🛁🔔🏁🚧💎⚪🟡🟢🔴🪣🍳🍲🌀👍🕳🧼🪨🦶][\\uFE0E\\uFE0F]?";
  const re=()=>new RegExp(pattern,'gu');

  const skip='svg,script,style,textarea,select,option,template,pre,code,[data-qf-raw-icon],[contenteditable]:not([contenteditable="false"]),#qfToastStatus,#qfToastAlert';

  window.QFIcons=Object.freeze({
    plain:value=>String(value??'').replace(re(),'').trim()
  });

  function convert(node){
    const parent=node.parentElement;

    if(!parent||parent.closest(skip))return;

    const value=node.nodeValue;

    if(!value||!re().test(value))return;

    const frag=document.createDocumentFragment();
    let last=0;

    for(const match of value.matchAll(re())){
      if(match.index>last){
        frag.append(
          document.createTextNode(
            value.slice(last,match.index)
          )
        );
      }

      const tpl=document.createElement('template');

      tpl.innerHTML=icons[Array.from(match[0])[0]];

      frag.append(tpl.content);

      const raw=document.createElement('span');
      raw.hidden=true;
      raw.setAttribute('data-qf-raw-icon','');
      raw.setAttribute('aria-hidden','true');
      raw.textContent=match[0];

      frag.append(raw);

      last=match.index+match[0].length;
    }

    if(last<value.length){
      frag.append(
        document.createTextNode(value.slice(last))
      );
    }

    node.replaceWith(frag);
  }

  function scan(root){
    if(root.nodeType===Node.TEXT_NODE){
      convert(root);
      return;
    }

    if(root.nodeType!==Node.ELEMENT_NODE||
       root.closest(skip))return;

    const walker=document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT
    );

    const nodes=[];

    while(walker.nextNode())
      nodes.push(walker.currentNode);

    for(const node of nodes)
      convert(node);
  }

  function start(){
    if(!document.body)return;

    scan(document.body);

    new MutationObserver(records=>{
      const roots=new Set();

      for(const record of records){
        if(record.type==='characterData'){
          roots.add(record.target);
        }else{
          for(const node of record.addedNodes)
            roots.add(node);
        }
      }

      for(const root of roots){
        if(root.isConnected)scan(root);
      }

    }).observe(document.body,{
      childList:true,
      characterData:true,
      subtree:true
    });
  }

  if(document.readyState==='loading'){
    document.addEventListener(
      'DOMContentLoaded',
      start,
      {once:true}
    );
  }else{
    start();
  }
})();
