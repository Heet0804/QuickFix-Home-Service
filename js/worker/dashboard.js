/* ===== QuickFix Worker Dashboard Script — extracted from worker-dashboard.html (Phase 5.2) ===== */

/* toggleMenu() and its nav-close listener moved to js/common/nav.js
   in Phase 5.3.7.1 — loaded before this file. */

/* sb now comes from js/common/supabase.js, loaded before this file. */
/* Phase 5.3.3: GEOAPIFY_API_KEY now comes from js/common/config.js
   (CONFIG.GEOAPIFY_API_KEY), loaded before this file. Previously
   duplicated identically in index.html. */

let W=null;            /* current worker record (merged users + workers row) */
let bookings=[];        /* raw bookings rows already assigned to this worker (any status) */
/* Phase 6.6: broadcast model. availableJobs = unassigned Pending jobs
   this worker is eligible for, from get_available_jobs(). Separate
   from `bookings` because these rows have worker_id IS NULL — this
   worker doesn't own them yet, RLS won't let a raw SELECT see them,
   only the RPC (SECURITY DEFINER) can. */
let availableJobs=[];

let quotationRequests=[];
let workerQuotes=[];
let _quotationLoading=false;
let _quotationSubmitting=false;

let _workerNegotiationSoundChannel=null;
const _workerHeardNegotiationEvents=new Set();

function workerQuoteSoundKey(workerId,quoteId,action,round){
  return 'worker:quote:'+workerId+':'+quoteId+':'+action+':'+Number(round||0);
}


let _workerRequestSoundSeen=null;
const qfRequestNoticeIds=new Set();

function qfClearRequestNotice(){
    qfRequestNoticeIds.clear();
    document.getElementById('qfRequestNotice')?.remove();
}

function qfRefreshRequestNotice(fresh=[]){
    const current=new Set(quotationRequests.map(r=>String(r.id)));

    for(const id of qfRequestNoticeIds)
        if(!current.has(id))qfRequestNoticeIds.delete(id);

    for(const id of fresh)
        if(current.has(String(id)))qfRequestNoticeIds.add(String(id));

    if(!qfRequestNoticeIds.size){
        qfClearRequestNotice();
        return;
    }

    let box=document.getElementById('qfRequestNotice');

    if(!box){
        box=document.createElement('section');
        box.id='qfRequestNotice';
        box.className='qf-request-notice';
        box.setAttribute('aria-label','Service request notification');

        box.innerHTML='<div class="qf-request-notice-head"><svg class="ic" aria-hidden="true"><use href="#i-bell"/></svg>New Quotation Activity</div><p role="status" aria-live="polite"></p><div class="qf-request-notice-actions"><button type="button" class="jbtn jbtn-arrive">View Requests</button><button type="button" class="jbtn qf-request-notice-dismiss">Dismiss</button></div>';

        box.querySelector('.jbtn-arrive').onclick=()=>{
            const section=document.getElementById('quotationRequestsSection');
            if(section)section.dataset.filter='all';

            document.getElementById('navRight')?.classList.remove('open');
            document.getElementById('navOverlay')?.classList.remove('on');

            qfShowRequests(true);
        };

        box.querySelector('.qf-request-notice-dismiss').onclick=qfClearRequestNotice;
        document.body.append(box);
    }

    const count=qfRequestNoticeIds.size;
    const message=count===1
        ?'A service request has new activity.'
        :count+' service requests have new activity.';

    const status=box.querySelector('p');

    if(status.textContent!==message)
        status.textContent=message;
}


function checkWorkerRequestSounds(requests,workerId){
  const ids=requests.map(r=>String(r.id));

  if(!_workerRequestSoundSeen){
    _workerRequestSoundSeen=new Set(ids);
    return;
  }

  const fresh=ids.filter(id=>!_workerRequestSoundSeen.has(id));
  ids.forEach(id=>_workerRequestSoundSeen.add(id));

  qfRefreshRequestNotice(fresh);
  if(fresh.length){
    playNotifySound(
      fresh.map(id=>'worker:request:'+workerId+':'+id)
    );
  }
}

function checkWorkerQuoteSounds(nextQuotes,workerId){
  const previous=new Map(workerQuotes.map(q=>[q.id,q]));
  const keys=[];

  for(const q of nextQuotes){
    const old=previous.get(q.id);

    if(!old) continue;

    let action=null;

    if(q.status==='countered' &&
       (old.status!=='countered' ||
        Number(old.round)!==Number(q.round))){
      action='counter_offer';

    }else if(q.status==='agreed' &&
             old.status==='quoted' &&
             !_workerNegotiationSubmitting){
      action='offer_accepted';

    }else if(q.status==='accepted' &&
             old.status!=='accepted'){
      action='booking_confirmed';
    }

    if(action==='counter_offer')qfRefreshRequestNotice([q.request_id]);

    if(action){
      keys.push(
        workerQuoteSoundKey(workerId,q.id,action,q.round)
      );
    }
  }

  if(keys.length){
    playNotifySound(keys);
  }
}

function startWorkerNegotiationSounds(){
  const workerId=W?.id;

  if(!workerId || _workerNegotiationSoundChannel) return;

  const channel=sb.channel(
    'worker-negotiation-sounds-'+workerId
  );

  _workerNegotiationSoundChannel=channel;

  channel.on(
    'postgres_changes',
    {
      event:'INSERT',
      schema:'public',
      table:'quote_negotiation_history'
    },
    payload=>{
      if(_workerNegotiationSoundChannel!==channel) return;
      if(W?.id!==workerId) return;

      const event=payload.new;

      if(!event?.quote_id) return;

      const incomingCustomer=event.sender_role==='customer' &&
        ['counter_offer','offer_accepted','offer_declined']
          .includes(event.action);

      const confirmedBooking=event.sender_role==='system' &&
        event.action==='booking_confirmed';

      if(!incomingCustomer && !confirmedBooking) return;

      if(event.id==null) return;

      const eventId=String(event.id);

      if(_workerHeardNegotiationEvents.has(eventId)) return;

      _workerHeardNegotiationEvents.add(eventId);

      try{
        playNotifySound(workerQuoteSoundKey(workerId,event.quote_id,event.action,event.round));
      }catch(err){
        console.warn(
          '[QuickFix] Negotiation sound:',err
        );
      }
    }
  ).subscribe();
}

function stopWorkerNegotiationSounds(){
  const channel=_workerNegotiationSoundChannel;
  _workerNegotiationSoundChannel=null;
  _workerHeardNegotiationEvents.clear();

  if(channel){
    sb.removeChannel(channel).catch(err=>{
      console.warn(
        '[QuickFix] Negotiation sound unsubscribe:',err
      );
    });
  }
}

let _workerQuotationChannel=null;
let _workerQuotationChannelUser=null;
let _workerQuotationRefreshTimer=null;

let _workerQuotationGeneration=0;
let _workerQuotationRefreshing=false;

function scheduleWorkerQuotationRefresh(){
  if(
    !_workerQuotationChannel ||
    !navigator.onLine
  ) return;
  clearTimeout(_workerQuotationRefreshTimer);
  const generation=_workerQuotationGeneration;
  const workerId=W?.id;

  const isCurrent=()=>
    generation===_workerQuotationGeneration &&
    Boolean(workerId) &&
    W?.id===workerId &&
    isWorkerEffectivelyAvailable() &&
    Boolean(_workerQuotationChannel);
  _workerQuotationRefreshTimer=setTimeout(async ()=>{
    _workerQuotationRefreshTimer=null;
    if(!isCurrent()) return;
    if(
      _workerQuotationRefreshing ||
      _quotationLoading ||
      _quotationSubmitting ||
      _workerNegotiationSubmitting
    ){
      scheduleWorkerQuotationRefresh();
      return;
    }

    _workerQuotationRefreshing=true;
    try{
      const modal=document.getElementById(
        'workerNegotiationModal'
      );

      const quoteId=modal?.classList.contains('on')
        ? activeWorkerQuoteId
        : null;
      await loadQuotationRequests();
      if(!isCurrent()) return;
      if(
        quoteId &&
        activeWorkerQuoteId===quoteId &&
        modal?.classList.contains('on')
      ){
        if(_workerNegotiationSubmitting){
          scheduleWorkerQuotationRefresh();
          return;
        }

        await openWorkerNegotiation(
          quoteId,
          null,
          true
        );
      }
    }catch(err){
      console.warn(
        '[QuickFix] Worker quotation refresh:',
        err
      );
    }finally{
      _workerQuotationRefreshing=false;
    }
  },300);
}

function stopWorkerQuotationRealtime(){
  qfClearRequestNotice();
  _workerQuotationGeneration++;
  _workerNegotiationLoadVersion++;
  activeWorkerQuoteId=null;
  document.getElementById(
    'workerNegotiationModal'
  )?.classList.remove('on');

  clearTimeout(_workerQuotationRefreshTimer);
  _workerQuotationRefreshTimer=null;
  const channel=_workerQuotationChannel;
  _workerQuotationChannel=null;
  _workerQuotationChannelUser=null;

  if(channel){
    sb.removeChannel(channel).catch(err=>{
      console.warn(
        '[QuickFix] Worker quotation unsubscribe:',
        err
      );
    });
  }
}

function startWorkerQuotationRealtime(){
  const workerId=W?.id;
  if(!workerId || !isWorkerEffectivelyAvailable()) return;
  if(
    _workerQuotationChannel &&
    _workerQuotationChannelUser===workerId
  ) return;

  stopWorkerQuotationRealtime();
  _workerQuotationChannelUser=workerId;
  const channel=sb.channel(
    'worker-quotations-'+workerId+
    '-'+_workerQuotationGeneration
  );

  _workerQuotationChannel=channel;
  const onQuotationChange=()=>{
    if(_workerQuotationChannel!==channel) return;
    if(W?.id!==workerId || !isWorkerEffectivelyAvailable()) return;
    scheduleWorkerQuotationRefresh();
  };

  channel
    .on(
      'postgres_changes',
      {
        event:'INSERT',
        schema:'public',
        table:'quotes',
        filter:`worker_id=eq.${workerId}`
      },
      onQuotationChange
    )
    .on(
      'postgres_changes',
      {
        event:'UPDATE',
        schema:'public',
        table:'quotes',
        filter:`worker_id=eq.${workerId}`
      },
      onQuotationChange
    )
    .subscribe(status=>{
      if(status==='CLOSED'){
        if(_workerQuotationChannel!==channel) return;
        _workerQuotationChannel=null;
        _workerQuotationChannelUser=null;
        const generation=++_workerQuotationGeneration;
        setTimeout(()=>{
          if(generation!==_workerQuotationGeneration) return;
          if(W?.id!==workerId || !isWorkerEffectivelyAvailable()) return;
          if(_workerQuotationChannel) return;
          startWorkerQuotationRealtime();
        },2000);

        return;
      }

      if(_workerQuotationChannel!==channel) return;
      if(status==='SUBSCRIBED'){
        scheduleWorkerQuotationRefresh();
      }else if(
        status==='CHANNEL_ERROR' ||
        status==='TIMED_OUT'
      ){
        console.warn(
          '[QuickFix] Worker quotation realtime:',
          status
        );

        scheduleWorkerQuotationRefresh();
      }
    });
}

let requestTranslations=new Map();

const _translationAttempts=new Map();
const _translationPending=new Set();

let _translationLoading=false;
let _translationContext='';
let _translationPausedUntil=0;
let _translationSessionBlocked=false;

const _translationRetryDelays=[
  60000,
  120000,
  300000,
  600000
];

function getWorkerTranslationLanguage(){
  return String(
    W?.preferred_language || 'en'
  ).toLowerCase();
}

function syncWorkerTranslationContext(){
  const context=`${W?.id||''}:${getWorkerTranslationLanguage()}`;

  if(context!==_translationContext){
    _translationContext=context;
    requestTranslations.clear();
    _translationAttempts.clear();
    _translationPending.clear();
    _translationPausedUntil=0;
    _translationSessionBlocked=false;
  }

  const activeIds=new Set(
    quotationRequests.map(r=>r.id)
  );

  for(const id of requestTranslations.keys()){
    if(!activeIds.has(id)){
      requestTranslations.delete(id);
    }
  }

  for(const id of _translationAttempts.keys()){
    if(!activeIds.has(id)){
      _translationAttempts.delete(id);
    }
  }

  for(const id of _translationPending){
    if(!activeIds.has(id)){
      _translationPending.delete(id);
    }
  }
}

function scheduleTranslationRetry(requestId,providerDelay=0){
  const previous=_translationAttempts.get(requestId);
  const failures=(previous?.failures||0)+1;

  const delay=_translationRetryDelays[
    Math.min(
      failures-1,
      _translationRetryDelays.length-1
    )
  ];

  _translationAttempts.set(requestId,{
    failures,
    nextAttempt:Date.now()+Math.max(
      delay,
      providerDelay
    )
  });
}

async function loadRequestTranslations(){
  if(
    _translationLoading ||
    !W?.id ||
    !isWorkerEffectivelyAvailable() ||
    !quotationRequests.length ||
    navigator.onLine===false
  ) return;

  syncWorkerTranslationContext();

  const lang=getWorkerTranslationLanguage();

  if(!['en','hinglish'].includes(lang)) return;

  const context=_translationContext;
  const requestIds=quotationRequests.map(r=>r.id);

  const isCurrent=()=>(
    W?.id &&
    isWorkerEffectivelyAvailable() &&
    context===_translationContext &&
    context===`${W.id}:${getWorkerTranslationLanguage()}`
  );

  const isActive=id=>(
    isCurrent() &&
    quotationRequests.some(r=>
      r.id===id &&
      r.status==='open' &&
      new Date(r.expires_at).getTime()>Date.now()
    )
  );

  async function fetchCachedTranslations(){
    const missingIds=requestIds.filter(id=>
      isActive(id) &&
      !requestTranslations.has(id)
    );

    if(!missingIds.length) return;

    const {data,error}=await sb
      .from('request_translations')
      .select('request_id,translated_text')
      .in('request_id',missingIds)
      .eq('lang',lang)
      .eq('translation_version',3)
      .abortSignal(AbortSignal.timeout(10000));

    if(error) throw error;
    if(!isCurrent()) return;

    for(const row of data||[]){
      if(!isActive(row.request_id)) continue;

      requestTranslations.set(
        row.request_id,
        row.translated_text
      );

      _translationAttempts.delete(row.request_id);
      _translationPending.delete(row.request_id);

      updateWorkerTranslationDisplay(row.request_id);
    }
  }

  _translationLoading=true;

  try{
    await fetchCachedTranslations();

    if(
      !isCurrent() ||
      _translationSessionBlocked ||
      Date.now()<_translationPausedUntil
    ) return;

    const pending=requestIds.filter(id=>{
      if(
        !isActive(id) ||
        requestTranslations.has(id) ||
        _translationPending.has(id)
      ) return false;

      const attempt=_translationAttempts.get(id);

      return !attempt ||
        Date.now()>=attempt.nextAttempt;
    });

    // Process at most three missing translations
    // sequentially to avoid bursts of API calls.
    for(const requestId of pending.slice(0,3)){
      if(
        !isCurrent() ||
        _translationSessionBlocked ||
        Date.now()<_translationPausedUntil ||
        navigator.onLine===false
      ) break;

      if(!isActive(requestId)) continue;

      _translationPending.add(requestId);
      updateWorkerTranslationDisplay(requestId);

      try{
        const {data,error}=await sb.functions.invoke(
          'translate-request',{
            body:{
              request_id:requestId
            },
            signal:AbortSignal.timeout(35000)
          }
        );

        if(!isCurrent()) break;
        if(error) throw error;

        if(
          !data?.success ||
          data.failed?.includes(lang)
        ){
          const reason=data?.reason||'transient';

          const retrySeconds=Math.max(
            0,
            Number(data?.retry_after_s)||0
          );

          const retryDelay=retrySeconds*1000;

          if(
            reason==='credits' ||
            reason==='auth'
          ){
            _translationSessionBlocked=true;
          }else if(reason==='rate_limit'){
            _translationPausedUntil=
              Date.now()+Math.max(
                60000,
                retryDelay
              );
          }

          scheduleTranslationRetry(
            requestId,
            retryDelay
          );

          console.warn(
            '[QuickFix] Translation unavailable:',
            reason
          );

          continue;
        }

        await fetchCachedTranslations();

        if(
          isActive(requestId) &&
          !requestTranslations.has(requestId)
        ){
          scheduleTranslationRetry(requestId);
        }
      }catch(err){
        if(isActive(requestId)){
          scheduleTranslationRetry(requestId);
        }

        console.warn(
          '[QuickFix] Worker translation unavailable'
        );
      }finally{
        _translationPending.delete(requestId);

        if(isCurrent()){
          updateWorkerTranslationDisplay(requestId);
        }
      }
    }
  }catch(err){
    console.warn(
      '[QuickFix] Translation cache unavailable'
    );
  }finally{
    _translationLoading=false;

    if(isCurrent()){
      for(const requestId of requestIds){
        updateWorkerTranslationDisplay(requestId);
      }
    }
  }
}

let quotationPricing=null;
let _quotationPricingLoadedAt=0;
const _quotationPricingCacheMs=60000;

async function loadQuotationPricing(){
  if(
    quotationPricing &&
    Date.now()-_quotationPricingLoadedAt<
      _quotationPricingCacheMs
  ) return;

  try{
    const {data,error}=await sb
      .from('app_settings')
      .select('key,value')
      .in('key',[
        'worker_share_normal',
        'worker_share_emergency',
        'worker_share',
        'emergency_multiplier',
        'visit_fee'
      ]);

    if(error) throw error;

    const settings=Object.fromEntries(
      (data||[]).map(row=>[row.key,Number(row.value)])
    );

    const normalShare=settings.worker_share_normal ?? 0.85;
    const emergencyShare=settings.worker_share_emergency ?? 0.80;
    const visitFee=0;
    const legacyShare=settings.worker_share ?? 0.80;
    const emergency=settings.emergency_multiplier;

    if(
      ![normalShare,emergencyShare,legacyShare].every(n=>Number.isFinite(n)&&n>=0&&n<=1) ||
      !Number.isFinite(emergency) ||
      emergency<=0
    ){
      throw new Error('Invalid quotation pricing settings');
    }

    quotationPricing={normalShare,emergencyShare,legacyShare,emergency,visitFee};
    _quotationPricingLoadedAt=Date.now();
  }catch(err){
    quotationPricing=null;
    _quotationPricingLoadedAt=0;
    console.warn('[QuickFix] Quotation pricing:',err);
  }
}

function calculateQuotationEarnings(amount,isEmergency,preferenceFee=0){
  const q=Number(amount);
  return Number.isSafeInteger(q)&&q>=1&&q<=100000?q:null;
}

function qfShortTime(t){
  return String(t||'').replace(/^(\d{1,2}:\d{2}):\d{2}$/,'$1');
}

function quotationEarningsNote(){return '';}

function formatQuotationEarnings(amount,isEmergency,preferenceFee=0){
  const earning=calculateQuotationEarnings(
    amount,isEmergency,preferenceFee
  );

  return earning===null
    ? '—'
    : '₹'+earning.toLocaleString('en-IN');
}

function updateQuotationEarnings(input){
  const request=quotationRequests.find(
    r=>r.id===input.dataset.quoteRequest
  );

  if(!request) return;

  const output=document.getElementById(
    'quote-earnings-'+request.id
  );

  if(output){
    output.textContent=formatQuotationEarnings(
      input.value,request.is_emergency,request.preference_fee
    );
  }
}

async function loadQuotationRequests(){
  if(!W?.id || _quotationLoading) return;

  const grid=document.getElementById('quotationRequestGrid');
  const count=document.getElementById('cntQuotationRequests');
  if(!grid || !count) return;
  if(!isWorkerEffectivelyAvailable()){
    quotationRequests=[];
    qfClearRequestNotice();
    count.textContent='0';
    grid.innerHTML=`
      <div class="empty">
        <div class="empty-ico"><svg class="ic" aria-hidden="true"><use href="#i-moon"/></svg></div>
        <h3>You are offline</h3>
        <p>${isWorkerEmergencyHours()
          ? 'Enable emergency availability to receive emergency requests.'
          : 'Go online to receive quotation requests.'
        }</p>
      </div>`;
    return;
  }

  _quotationLoading=true;
  try{
    const {data:requests,error:requestError}=await sb
      .rpc('get_worker_requests_with_preference');
    if(requestError) throw requestError;
    const now=Date.now();
    quotationRequests=(requests||[]).filter(r=>
      r.status==='open' &&
      new Date(r.expires_at).getTime()>now &&
      Boolean(r.is_emergency)===isWorkerEmergencyHours()
    );

    const {data:quotes,error:quoteError}=await sb
      .from('quotes')
      .select('*')
      .eq('worker_id',W.id);
    if(quoteError) throw quoteError;
    checkWorkerRequestSounds(quotationRequests,W.id);
    checkWorkerQuoteSounds(quotes||[],W.id);
    workerQuotes=quotes||[];
    count.textContent=String(quotationRequests.length);

    syncWorkerTranslationContext();

    await loadQuotationPricing();

    renderQuotationRequests();

    // Translation must never block quotation rendering.
    void loadRequestTranslations();
  }catch(err){
    console.error('[QuickFix] Quotation requests:',err);

    grid.innerHTML=`
      <div class="empty">
        <h3>Unable to load requests</h3>
        <p>${escHtml(err.message||'Please try again.')}</p>
      </div>`;
  }finally{
    _quotationLoading=false;
  }
}

function renderWorkerTranslationContent(
  request,
  originalExpanded=false
){
  const original=request.description_original||'';

  if(requestTranslations.has(request.id)){
    const translated=requestTranslations.get(request.id);
    const isOriginal=translated===original;

    const utensilHeader=request.category==='Househelp'
      ? original.match(/^Utensil washing \| People: ([1-9][0-9]{0,3}) \| Workload: (Light|Regular|Heavy)\n\n/)
      : null;

    const cleaningHeader=request.category==='Cleaner'
      ? original.match(/^Cleaning \| Areas: ([1-9][0-9]{0,3}) \| Workload: (Light|Regular|Deep)\n\n/)
      : null;
    const showCleaningHeader=!isOriginal&&cleaningHeader&&Number(cleaningHeader[1])<=1000;
    const showUtensilHeader=
      !isOriginal&&utensilHeader&&Number(utensilHeader[1])<=1000;

    const translatedBody=
      showUtensilHeader&&translated.startsWith(utensilHeader[0])
        ? translated.slice(utensilHeader[0].length)
        : showCleaningHeader&&translated.startsWith(cleaningHeader[0])
          ? translated.slice(cleaningHeader[0].length) : translated;

    const language=
      getWorkerTranslationLanguage()==='hinglish'
        ? 'Hinglish'
        : 'English';

    return `
      <div class="qreq-trans-note">
        ${isOriginal
          ? '✓ Original description'
          : '✓ Translated to '+language
        }
      </div>

      ${showUtensilHeader?'<p class="qreq-desc"><strong>Utensil washing: '+escHtml(utensilHeader[1])+' people · '+escHtml(utensilHeader[2])+' workload</strong></p>':''}
      ${showCleaningHeader?'<p class="qreq-desc"><strong>Cleaning: '+escHtml(cleaningHeader[1])+' areas · '+escHtml(cleaningHeader[2])+' workload</strong></p>':''}
      <p class="qreq-desc">${escHtml(translatedBody)}</p>

      ${!isOriginal
        ? `
          <details class="qreq-orig"
            ${originalExpanded?'open':''}>
            <summary>View Original</summary>

            <p class="qreq-desc qreq-desc-muted">${escHtml(original)}</p>
          </details>
        `
        : ''
      }
    `;
  }

  const attempt=_translationAttempts.get(request.id);

  const canTranslate=
    !_translationSessionBlocked &&
    Date.now()>=_translationPausedUntil &&
    navigator.onLine!==false &&
    ['en','hinglish'].includes(
      getWorkerTranslationLanguage()
    );

  const isPending=
    canTranslate &&
    (
      _translationPending.has(request.id) ||
      !attempt ||
      Date.now()>=attempt.nextAttempt
    );

  return `
    <div class="qreq-trans-note ${
      isPending?'':'is-unavailable'
    }">
      ${isPending
        ? 'Translating… · Showing original'
        : 'Translation unavailable · Showing original'
      }
    </div>

    <p class="qreq-desc">${escHtml(original)}</p>
  `;
}

function updateWorkerTranslationDisplay(requestId){
  const grid=document.getElementById(
    'quotationRequestGrid'
  );

  if(!grid) return;

  const request=quotationRequests.find(
    r=>r.id===requestId
  );

  if(!request) return;

  const card=Array.from(
    grid.querySelectorAll('.qreq-card')
  ).find(
    el=>el.dataset.requestId===requestId
  );

  const content=card?.querySelector(
    '.qreq-translation-content'
  );

  if(!content) return;

  const expanded=Boolean(
    content.querySelector('.qreq-orig[open]')
  );

  const html=renderWorkerTranslationContent(
    request,
    expanded
  );

  if(content._translationMarkup!==html){
    content.innerHTML=html;
    content._translationMarkup=html;
  }
}

/* Presentation-only: which incoming request cards are expanded (survives auto-refresh). */
const _expandedQuotationRequests=new Set();

/* QF_DIRECT_UI_V4 */
let qfEditorRequest=null;

function qfOpenEditor(id){
    qfEditorRequest=String(id);
    renderQuotationRequests();
    window.scrollTo(0,0);
}

function qfBackEditor(){
    qfEditorRequest=null;
    renderQuotationRequests();
    window.scrollTo(0,0);
}

function qfRequestNotice(r,quote){
  const rs=v=>'\u20B9'+Number(v);
  if(!quote) return ['alert','New',Number(r.preference_fee)>0
    ?'A returning customer requested you'
    :'New request: send your quote'];
  if(quote.status==='countered') return ['alert','Counter',
    'Customer offered '+rs(quote.customer_offer)+': reply now'];
  if(quote.status==='agreed') return ['good','Agreed',
    'Price agreed at '+rs(quote.agreed_amount)+': awaiting checkout'];
  if(quote.status==='quoted') return ['wait','Quoted',
    'You quoted '+rs(quote.amount)+': waiting for customer'];
  if(quote.status==='withdrawn') return ['alert','Withdrawn',
    'Quote withdrawn: you can send a new one'];
  return ['wait','Update','Quotation '+quote.status];
}

function renderQuotationRequests(){
  const grid=document.getElementById('quotationRequestGrid');
  if(!grid) return;
  if(!quotationRequests.length){
    grid.innerHTML=`
      <div class="empty">
        <div class="empty-ico"><svg class="ic" aria-hidden="true"><use href="#i-inbox"/></svg></div>
        <h3>No incoming requests</h3>
        <p>Eligible customer requests will appear here.</p>
      </div>`;
    return;
  }

  // Preserve quotation drafts and UI state during refreshes.
  const drafts=new Map();
  const expandedDescriptions=new Set();

  const activeInput=document.activeElement;
  const focusedRequest=grid.contains(activeInput)
    ? activeInput?.dataset?.quoteRequest
    : null;

  grid.querySelectorAll('input[data-quote-request]')
    .forEach(input=>{
      drafts.set(input.dataset.quoteRequest,input.value);
    });

  grid.querySelectorAll('.qreq-orig[open]')
    .forEach(details=>{
      const requestId=details.closest('.qreq-card')
        ?.dataset.requestId;

      if(requestId){
        expandedDescriptions.add(requestId);
      }
    });

  // Compact expandable cards are used only when several requests are present.
  if(qfEditorRequest&&!quotationRequests.some(r=>String(r.id)===qfEditorRequest))
    qfEditorRequest=null;
  const collapsible=false;

  grid.querySelectorAll('.qreq-collapse')
    .forEach(details=>{
      if(details.open){
        _expandedQuotationRequests.add(details.dataset.requestId);
      }else{
        _expandedQuotationRequests.delete(details.dataset.requestId);
      }
    });

  if(!collapsible){
    quotationRequests.forEach(r=>_expandedQuotationRequests.add(r.id));
  }

  grid.innerHTML=quotationRequests.filter(r=>!qfEditorRequest||String(r.id)===qfEditorRequest).map(r=>{
    const quote=workerQuotes.find(q=>q.request_id===r.id);

    const canQuote=!quote || (
      ['quoted','withdrawn'].includes(quote.status) &&
      Number(quote.round)===0
    );

    const amount=drafts.get(r.id) ??
      (canQuote ? quote?.amount ?? '' : '');

    const earningsAmount=canQuote
      ? amount
      : quote?.status==='agreed'
        ? quote.agreed_amount
        : quote?.status==='countered'
          ? quote.customer_offer
          : quote?.amount;

    if(!qfEditorRequest){
      return `<div class="job-card qreq-card qf-compact-quote" data-request-id="${escHtml(r.id)}">
<div class="qf-rq-sum">
              <span class="qf-rq-ico"><svg class="ic" aria-hidden="true"><use href="#i-wrench"/></svg></span>
              <span class="qf-rq-info">
                <span class="qf-rq-title">${escHtml(r.category)}${r.is_emergency?' <span class="badge bdg-emerg">Emergency</span>':''}</span>
                <span class="qf-rq-desc">${escHtml(r.description_original||'')}</span>
                <span class="qf-rq-meta"><span>${r.distance_km!=null&&Number.isFinite(Number(r.distance_km))?Number(r.distance_km).toFixed(1)+' km':'Distance unavailable'}</span><span>${escHtml(r.scheduled_date||'-')}</span><span>${escHtml(qfShortTime(r.scheduled_time)||'-')}</span>${quote?'<span class="price">\u20B9'+Number(quote.status==='agreed'?quote.agreed_amount:quote.amount)+'</span>':''}</span>
              </span>
              <span class="qf-rq-status">${escHtml(qfRequestNotice(r,quote)[1])}</span>
              <span class="qf-rq-note ${qfRequestNotice(r,quote)[0]}"><span class="qf-rq-dot"></span>${escHtml(qfRequestNotice(r,quote)[2])}</span>

            </div>
        <div class="qf-quote-actions">
          ${canQuote?`<button type="button" class="jbtn jbtn-accept" data-request="${escHtml(r.id)}" onclick="qfOpenEditor(this.dataset.request)">${quote?"Edit Quotation":"Send Quotation"}</button>`:""}
          ${quote?`<button type="button" class="jbtn" data-quote="${escHtml(quote.id)}" onclick="openWorkerNegotiation(this.dataset.quote,this)">View Negotiation</button>`:""}
          ${!canQuote?`<button type="button" class="jbtn" data-request="${escHtml(r.id)}" onclick="qfOpenEditor(this.dataset.request)">View Details</button>`:""}
        </div></div>`;
    }
    return `
      <div class="job-card qreq-card qf-quote-editor" data-request-id="${escHtml(r.id)}">
        <button type="button" class="qf-requests-back" onclick="qfBackEditor()">&#8592; Back to Incoming Requests</button>
        <h2 class="qf-editor-heading">Prepare Quotation</h2>
        ${collapsible?`
          <details class="qreq-collapse"
            data-request-id="${escHtml(r.id)}"
            ${_expandedQuotationRequests.has(r.id)?'open':''}>
            <summary class="qf-rq-sum">
              <span class="qf-rq-ico"><svg class="ic" aria-hidden="true"><use href="#i-wrench"/></svg></span>
              <span class="qf-rq-info">
                <span class="qf-rq-title">${escHtml(r.category)}${r.is_emergency?' <span class="badge bdg-emerg">Emergency</span>':''}</span>
                <span class="qf-rq-desc">${escHtml(r.description_original||'')}</span>
                <span class="qf-rq-meta"><span>${r.distance_km!=null&&Number.isFinite(Number(r.distance_km))?Number(r.distance_km).toFixed(1)+' km':'Distance unavailable'}</span><span>${escHtml(r.scheduled_date||'-')}</span><span>${escHtml(qfShortTime(r.scheduled_time)||'-')}</span>${quote?'<span class="price">\u20B9'+Number(quote.status==='agreed'?quote.agreed_amount:quote.amount)+'</span>':''}</span>
              </span>
              <span class="qf-rq-status">${escHtml(qfRequestNotice(r,quote)[1])}</span>
              <span class="qf-rq-note ${qfRequestNotice(r,quote)[0]}"><span class="qf-rq-dot"></span>${escHtml(qfRequestNotice(r,quote)[2])}</span>
              <span class="qf-rq-more"></span>
            </summary>
        `:''}
        <div class="qreq-body">

          <div class="job-name">
            ${escHtml(r.category)}
            ${r.is_emergency
              ? '<span class="badge bdg-emerg">🚨 Emergency</span>'
              : ''}
          </div>

          ${Number(r.preference_fee||0)>0?`<p class="qreq-emerg"><strong>Returning customer · Requested you</strong></p>`: ''}
          ${Number(r.preference_fee||0)>0 && !quote ? `
            <button type="button" class="jbtn negotiation-withdraw-btn" onclick="qfDeclinePreferred(${escHtml(JSON.stringify(r.id))},this)">Decline preferred request</button>
          `:''}
          <div class="qreq-meta">

            <div class="quotation-distance">
              📍 ${
                r.distance_km!=null &&
                Number.isFinite(Number(r.distance_km))
                  ? Number(r.distance_km).toFixed(1)+
                    ' km away (approx.)'
                  : 'Distance unavailable'
              }
            </div>

            <div class="qreq-sched">
              📅 ${escHtml(r.scheduled_date||'—')}
              · 🕒 ${escHtml(qfShortTime(r.scheduled_time)||'—')}
            </div>

          </div>

          <div class="qreq-block">
            <strong>Customer's problem</strong>

            <div class="qreq-translation-content">
              ${renderWorkerTranslationContent(
                r,
                expandedDescriptions.has(r.id)
              )}
            </div>
            <button type="button" class="qfp-btn" data-photos="${escHtml(r.id)}" onclick="qfShowRequestPhotos(this.dataset.photos)">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h3l2-2h6l2 2h3v12H4z"/><circle cx="12" cy="13" r="3.5"/></svg>
              View photos &amp; video
            </button>
          </div>

          ${r.is_emergency ? `
            <p class="qreq-emerg">
              ${quotationPricing
                ? 'Emergency booking'
                : 'Emergency pricing applies.'}
            </p>
          ` : ''}

          ${quote ? `
            <div class="worker-quotation-summary">

              <strong class="worker-quote-heading">
                ${quote.status==='agreed'
                  ? 'Original quotation'
                  : 'Your quotation'}:
                ₹${Number(quote.amount)}
              </strong>

              ${qfQbView(quote)}

              ${quote.status==='countered' ? `

                <div class="negotiation-counter-received">

                  <strong>
                    💬 Customer's counter offer:
                    ₹${Number(quote.customer_offer)}
                  </strong>

                  <p>
                    Round ${Number(quote.round)} / 3
                  </p>

                  <p>
                    ${Number(quote.round)>=3
                      ? 'Final round — Accept or decline the offer.'
                      : 'Customer is waiting for your response.'}
                  </p>

                </div>

              ` : ''}

              ${quote.status==='agreed' ? `

                <div class="negotiation-agreed">

                  <strong>
                    ✓ Agreed price:
                    ₹${Number(quote.agreed_amount)}
                  </strong>

                  <p>
                    Awaiting customer checkout.
                  </p>

                </div>

              ` : ''}

              <button
                type="button"
                class="jbtn jbtn-accept negotiation-view-btn"
                onclick="openWorkerNegotiation(
                  ${escHtml(JSON.stringify(quote.id))},
                  this
                )">
                💬 View Negotiation
              </button>

              ${
                ['quoted','countered','agreed'].includes(quote.status) &&
                !(
                  quote.status==='countered' &&
                  Number(quote.round)>=3
                )
                ? `
                  <button
                    type="button"
                    class="jbtn negotiation-withdraw-btn"
                    onclick="withdrawWorkerQuotation(
                      ${escHtml(JSON.stringify(quote.id))},
                      this
                    )">
                    ✕ Withdraw Quotation
                  </button>
                `
                : ''}

            </div>
          ` : ''}

          ${canQuote ? `
            <div class="qreq-quote-form">

              ${qfQbFields(r.id,quote).replace(/^<details[^>]*><summary>.*?<\/summary>/,"<div class=\"qf-cost-fields\">").replace(/<\/details>$/,"</div>")}
              <div class="qreq-price-field">
                <label for="quote-${escHtml(r.id)}">
                  Total quote (₹)
                </label>

                <input
                  type="number"
                  id="quote-${escHtml(r.id)}"
                  data-quote-request="${escHtml(r.id)}"
                  readonly
                  min="1"
                  max="100000"
                  step="1"
                  value="${escHtml(String(qfQbTotal(r.id,amount)))}"
                  placeholder="Enter amount"
                  class="qreq-input"
                  oninput="updateQuotationEarnings(this)"
                />
              </div>

              <div class="qreq-earnings-field">
                <span class="qreq-field-label">
                  Your earnings
                </span>

                <div class="qreq-earnings">
                  <strong
                    id="quote-earnings-${escHtml(r.id)}"
                    aria-live="polite">
                    ${formatQuotationEarnings(
                      earningsAmount,r.is_emergency,r.preference_fee
                    )}
                  </strong>
                </div>
              </div>


              <button
                type="button"
                class="jbtn jbtn-accept"
                onclick="submitWorkerQuotation(${escHtml(JSON.stringify(r.id))},this)">
                ${quote?.status==='quoted'
                  ? 'Update Quotation'
                  : 'Submit Quotation'}
              </button>
            </div>
          ` : `
            <div class="qreq-earnings">
              <span>
                ${quote?.status==='countered'
                  ? 'Earnings if accepted'
                  : 'Your earnings'}
              </span>
              <strong>
                ${formatQuotationEarnings(
                  earningsAmount,r.is_emergency,r.preference_fee
                )}
              </strong>

            </div>
          `}

        </div>
        ${collapsible?'</details>':''}
      </div>`;
  }).join('');

  if(focusedRequest && !document.hidden){
    const input=document.getElementById(
      'quote-'+focusedRequest
    );

    if(input && !input.disabled){
      input.focus({preventScroll:true});
    }
  }
}
/* Jobs this worker dismissed ("Reject") without ever being assigned —
   purely a local, this-session-only hide. No DB write: the job stays
   fully visible/acceptable to every OTHER eligible worker. */
async function submitWorkerQuotation(requestId,btn){
  if(
    _quotationSubmitting ||
    _workerNegotiationSubmitting
  ) return;

  if(!isWorkerEffectivelyAvailable()){
    showToast('⚠️ Please enable availability for the current shift.');
    return;
  }

  const request=quotationRequests.find(r=>r.id===requestId);

  if(!request){
    showToast('⚠️ This request is no longer available.');
    return;
  }

  if(Boolean(request.is_emergency)!==isWorkerEmergencyHours()){
    showToast('⚠️ This request is outside your current service shift.');
    return;
  }

  if(request.is_emergency && !W.emergency_online){
    showToast('⚠️ Enable emergency availability first.');
    return;
  }

  const input=document.getElementById('quote-'+requestId);
  const parts=qfQbRead(requestId);
  const amount=qfQbSum(parts);

  if(!Number.isInteger(amount) || amount<1 || amount>100000){
    showToast('⚠️ Enter a valid amount between ₹1 and ₹100000.');
    return;
  }

  const existingQuote=workerQuotes.find(
    q=>q.request_id===requestId
  );

  if(
    existingQuote &&
    amount>Number(existingQuote.amount)
  ){
    showToast(
      '⚠️ Your quotation cannot exceed your previous price of ₹'+
      Number(existingQuote.amount)+'.'
    );
    return;
  }

  _quotationSubmitting=true;
  if(btn) btn.disabled=true;
  try{
    const {data:result,error}=await sb.rpc('submit_quote_itemized',{
      p_request_id:requestId,
      p_breakdown:parts
    });

    if(error) throw error;
    if(!result?.success){
      throw new Error(
        result?.error || 'Unable to submit quotation.'
      );
    }

    qfEditorRequest=null;
    qfQbDrafts.delete(requestId);
    showToast('✅ Quotation submitted successfully!');
    await loadQuotationRequests();
  }catch(err){
    window.QFSound?.feedback('error');
    console.error('[QuickFix] Submit quotation:',err);
    showToast('⚠️ '+(err.message||'Quotation failed.'));
  }finally{
    _quotationSubmitting=false;

    if(btn) btn.disabled=false;
  }
}

let activeWorkerQuoteId=null;
let _workerNegotiationLoadVersion=0;

async function openWorkerNegotiation(
  quoteId,
  btn,
  liveRefresh=false
){
  if(!W?.id) return;
  const modal=document.getElementById(
    'workerNegotiationModal'
  );

  const history=document.getElementById(
    'workerNegotiationHistory'
  );

  const actions=document.getElementById(
    'workerNegotiationActions'
  );

  if(!modal || !history || !actions){
    showToast('⚠️ Negotiation window unavailable.');
    return;
  }

  if(
    liveRefresh &&
    (
      activeWorkerQuoteId!==quoteId ||
      !modal.classList.contains('on')
    )
  ) return;

  activeWorkerQuoteId=quoteId;
  const loadVersion=++_workerNegotiationLoadVersion;
  if(!liveRefresh){
    history.innerHTML=`
      <p class="negotiation-loading">
        Loading negotiation history...
      </p>
    `;

    actions.innerHTML='';

    document.getElementById(
      'workerNegotiationRound'
    ).textContent='Loading...';

    document.getElementById(
      'workerNegotiationStatus'
    ).textContent='';

    document.getElementById(
      'workerNegotiationCategory'
    ).textContent='Service Request';

    modal.classList.add('on');
  }

  if(btn) btn.disabled=true;
  try{
    const {data:quote,error:quoteError}=await sb
      .from('quotes')
      .select('*')
      .eq('id',quoteId)
      .eq('worker_id',W.id)
      .single();
    if(quoteError) throw quoteError;
    const {data:events,error:historyError}=await sb
      .from('quote_negotiation_history')
      .select(
        'id,sender_role,action,amount,round,created_at'
      )
      .eq('quote_id',quoteId)
      .order('id',{ascending:true});
    if(historyError) throw historyError;
    if(
      loadVersion!==_workerNegotiationLoadVersion ||
      activeWorkerQuoteId!==quoteId ||
      !modal.classList.contains('on')
    ) return;

    checkWorkerQuoteSounds([quote],W.id);
    workerQuotes=workerQuotes.map(
      q=>q.id===quoteId ? quote : q
    );

    const request=quotationRequests.find(
      r=>r.id===quote.request_id
    );

    const statusLabels={
      quoted:'Awaiting customer response',
      countered:'Awaiting your response',
      agreed:'Price agreed — Awaiting checkout',
      accepted:'Booking confirmed',
      declined:'Negotiation declined',
      withdrawn:'Quotation withdrawn'
    };

    document.getElementById(
      'workerNegotiationCategory'
    ).textContent=
      (request?.category || W.skill || 'Service Request')+
      (request?.is_emergency
        ? ' · Emergency request'
        : '');

    document.getElementById(
      'workerNegotiationRound'
    ).textContent=
      'Round '+Number(quote.round||0)+' / 3';

    document.getElementById(
      'workerNegotiationStatus'
    ).textContent=
      statusLabels[quote.status] || quote.status;

    if(liveRefresh && _workerNegotiationSubmitting){
      scheduleWorkerQuotationRefresh();
      return;
    }

    const previousInput=liveRefresh
      ? document.getElementById('workerRevisedAmount')
      : null;

    if(previousInput)previousInput.dataset.qfWasFocused=previousInput===document.activeElement?'1':'0';
    const previousDraft=previousInput?.value ?? null;
    const previousMinimum=previousInput?.min ?? null;
    const previousMaximum=previousInput?.max ?? null;
    renderWorkerNegotiationHistory(
      events||[],
      !liveRefresh
    );

    if(liveRefresh && previousInput===document.activeElement &&
       quote.status==='countered' &&
       previousInput?.dataset.qfRevision===quote.id+':'+quote.round+':'+quote.amount+':'+quote.customer_offer){
      return;
    }
    renderWorkerNegotiationActions(quote);

    if(liveRefresh && previousDraft!==null){
      const input=document.getElementById(
        'workerRevisedAmount'
      );

      if(
        input &&
        quote.status==='countered' &&
        input.min===previousMinimum &&
        input.max===previousMaximum &&
        input.dataset.qfRevision===previousInput?.dataset.qfRevision
      ){
        input.value=previousDraft;
        input.dispatchEvent(new Event('input'));
        if(previousInput===document.activeElement || previousInput?.dataset.qfWasFocused==='1')
          input.focus({preventScroll:true});
      }
    }
  }catch(err){
    console.error(
      '[QuickFix] Worker negotiation:',
      err
    );

    if(
      loadVersion!==_workerNegotiationLoadVersion ||
      activeWorkerQuoteId!==quoteId ||
      !modal.classList.contains('on')
    ) return;

    history.innerHTML=`
      <p class="negotiation-error">
        ${escHtml(
          err.message ||
          'Unable to load negotiation history.'
        )}
      </p>
    `;
  }finally{
    if(btn) btn.disabled=false;
  }
}

let _workerNegotiationSubmitting=false;

async function withdrawWorkerQuotation(quoteId,btn){
  if(
    _workerNegotiationSubmitting ||
    _quotationSubmitting
  ) return;

  if(!W?.id) return;
  const quote=workerQuotes.find(
    q=>q.id===quoteId
  );

  if(
    !quote ||
    !['quoted','countered','agreed'].includes(quote.status)
  ){
    showToast('⚠️ This quotation is no longer active.');
    return;
  }

  if(
    quote.status==='countered' &&
    Number(quote.round)>=3
  ){
    showToast(
      '⚠️ Final round. Please accept or decline the customer offer.'
    );

    return;
  }

  _workerNegotiationSubmitting=true;
  if(btn) btn.disabled=true;
  try{
    const confirmed=await showConfirm(
      'Withdraw your quotation? The customer will no longer be able to confirm a booking using this quotation.',
      {
        title:'Withdraw Quotation',
        okText:'Withdraw'
      }
    );

    if(!confirmed) return;
    const {data:result,error}=await sb.rpc(
      'withdraw_quote',
      {
        p_quote_id:quoteId
      }
    );

    if(error) throw error;
    if(!result?.success){
      throw new Error(
        result?.error ||
        'Unable to withdraw quotation.'
      );
    }

    ++_workerNegotiationLoadVersion;
    workerQuotes=workerQuotes.map(q=>
      q.id===quoteId
        ? {...q,status:'withdrawn'}
        : q
    );

    showToast('✅ Quotation withdrawn successfully.');
    renderQuotationRequests();
    await loadQuotationRequests();
    const modal=document.getElementById(
      'workerNegotiationModal'
    );

    if(
      activeWorkerQuoteId===quoteId &&
      modal?.classList.contains('on')
    ){
      await openWorkerNegotiation(
        quoteId,
        null
      );
    }
  }catch(err){
    window.QFSound?.feedback('error');
    console.error(
      '[QuickFix] Withdraw quotation:',
      err
    );

    showToast(
      '⚠️ '+(
        err.message ||
        'Unable to withdraw quotation.'
      )
    );
  }finally{
    _workerNegotiationSubmitting=false;
    if(btn) btn.disabled=false;
    scheduleWorkerQuotationRefresh();
  }
}

function renderWorkerNegotiationActions(quote){
  const actions=document.getElementById(
    'workerNegotiationActions'
  );

  if(!actions) return;
  const withdrawButton=`
    <button
      type="button"
      class="mbtn-secondary negotiation-withdraw-btn"
      onclick="withdrawWorkerQuotation(
        ${escHtml(JSON.stringify(quote.id))},
        this
      )">
      ✕ Withdraw Quotation
    </button>`;

  if(quote.status==='quoted'){
    actions.innerHTML=`

      <div class="negotiation-waiting">

        <strong>
          ⏳ Waiting for customer's response
        </strong>

        <p>
          Your current quotation:
          ₹${Number(quote.amount)}
        </p>

      </div>

      ${withdrawButton}

    `;

    return;
  }

  if(quote.status==='agreed'){
    actions.innerHTML=`

      <div class="negotiation-agreed">

        <strong>
          ✓ Price Agreed
        </strong>

        <p>
          Agreed base price:
          ₹${Number(quote.agreed_amount)}
        </p>

        <p>
          Waiting for customer checkout.
        </p>

      </div>

      ${withdrawButton}

    `;

    return;
  }

  if(quote.status!=='countered'){
    actions.innerHTML=`

      <p class="negotiation-closed">
        This negotiation is no longer active.
      </p>

    `;

    return;
  }

  const quoteId=escHtml(
    JSON.stringify(quote.id)
  );

  const customerOffer=Number(
    quote.customer_offer
  );

  const currentAmount=Number(
    quote.amount
  );

  const round=Number(
    quote.round||0
  );

  const saved=qfQbSaved(quote);
  const fixed=saved?Number(saved.labour)+Number(saved.other):0;
  const minAmount=Math.max(customerOffer+1,fixed);
  const maxAmount=saved?100000:currentAmount;
  const canRevise=
    round<3 &&
    minAmount<=maxAmount;
  actions.innerHTML=`

    <div class="worker-negotiation-response">

      ${round>=3 ? `

        <div class="negotiation-limit">

          <strong>
            Final Round — Decision Required
          </strong>

          <p>
            All three negotiation rounds are complete.
            Accept or decline the customer's final offer.
          </p>

        </div>

      ` : ''}

      ${canRevise ? `

        <form
          class="negotiation-counter-form"
          onsubmit="submitWorkerNegotiationResponse(
            ${quoteId},
            'requote',
            ${customerOffer},
            this
          );return false;">

          <div class="negotiation-input-heading">

            <label for="workerRevisedAmount">
              Your revised quotation
            </label>

            <span
              id="workerRevisedRange"
              class="negotiation-amount-hint">
              ₹${minAmount}–₹${maxAmount}
            </span>

          </div>

          <input
            type="number"
            id="workerRevisedAmount"
            class="negotiation-counter-input"
            min="${minAmount}"
            max="${maxAmount}"
            step="1"
            placeholder="Enter revised price"
            aria-describedby="workerRevisedRange"
            required
          />

          <button
            type="submit"
            class="mbtn-primary negotiation-send-btn"
            aria-label="Send revised quotation"
            title="Send revised quotation">

            <span aria-hidden="true">➤</span>

          </button>

        </form>

      ` : ''}

      <div class="negotiation-decision-row">

        <button
          type="button"
          class="mbtn-primary negotiation-accept-btn"
          ${customerOffer<fixed?'disabled title="Offer is below fixed labour and other costs"':''}
          onclick="submitWorkerNegotiationResponse(
            ${quoteId},
            'accept',
            ${customerOffer},
            this
          )">

          ✓ Accept ₹${customerOffer}

        </button>

        <button
          type="button"
          class="mbtn-secondary negotiation-decline-btn"
          onclick="submitWorkerNegotiationResponse(
            ${quoteId},
            'decline',
            ${customerOffer},
            this
          )">

          ✕ Decline Offer

        </button>

      </div>

      ${round<3 ? withdrawButton : ''}

    </div>

  `;
}

async function submitWorkerNegotiationResponse(
  quoteId,
  action,
  expectedOffer,
  source
){
  if(
    _workerNegotiationSubmitting ||
    _quotationSubmitting
  ) return;

  if(activeWorkerQuoteId!==quoteId) return;
  if(!W?.id) return;
  if(!['accept','decline','requote'].includes(action)){
    return;
  }

  const quote=workerQuotes.find(
    q=>q.id===quoteId
  );

  if(!quote || quote.status!=='countered'){
    showToast(
      '⚠️ This negotiation is no longer awaiting your response.'
    );

    return;
  }

  if(
    Number(quote.customer_offer)!==expectedOffer
  ){
    showToast(
      '⚠️ Customer offer has changed. Please review the latest offer.'
    );

    await openWorkerNegotiation(
      quoteId,
      null
    );

    return;
  }

  let newAmount=null;
  if(action==='accept' && expectedOffer<qfQbFixed(quote)){
    showToast('This offer is below your fixed labour and other costs.');
    return;
  }
  if(action==='requote'){
    if(Number(quote.round)>=3){
      showToast(
        '⚠️ Final round. Please accept or decline.'
      );

      return;
    }

    const input=source.querySelector(
      '#workerRevisedAmount'
    );

    newAmount=Number(input?.value);
    if(
      !Number.isInteger(newAmount) ||
      newAmount<=expectedOffer ||
      newAmount<Math.max(expectedOffer+1,qfQbFixed(quote)) ||
      newAmount>(qfQbSaved(quote)?100000:Number(quote.amount))
    ){
      showToast(
        '⚠️ Enter an amount between ₹'+
        Math.max(expectedOffer+1,qfQbFixed(quote))+
        ' and ₹'+
        (qfQbSaved(quote)?100000:Number(quote.amount))+'.'
      );

      return;
    }
  }

  _workerNegotiationSubmitting=true;
  const actions=document.getElementById(
    'workerNegotiationActions'
  );

  const controls=actions
    ? Array.from(
        actions.querySelectorAll('button,input')
      )
    : [];

  controls.forEach(
    control=>control.disabled=true
  );

  try{
    const {data:result,error}=await sb.rpc('worker_respond_quote',{
          p_quote_id:quoteId,
          p_action:action,
          p_expected_offer:expectedOffer,
          p_new_amount:newAmount
        });

    if(error) throw error;
    if(!result?.success){
      throw new Error(
        result?.error ||
        'Unable to submit negotiation response.'
      );
    }

    workerQuotes=workerQuotes.map(
      q=>q.id===quoteId
        ? {
            ...q,
            amount:result.amount,
            breakdown:result.breakdown,
            customer_offer:result.customer_offer,
            agreed_amount:result.agreed_amount,
            status:result.status,
            round:result.round,
            updated_at:result.updated_at
          }
        : q
    );

    if(action==='accept'){
      window.QFSound?.feedback('success');
      showToast(
        '✅ Offer accepted! Awaiting customer checkout.'
      );
    }else if(action==='decline'){
      showToast(
        '✅ Negotiation declined.'
      );
    }else{
      showToast(
        '✅ Revised quotation sent successfully!'
      );
    }

    const modal=document.getElementById(
      'workerNegotiationModal'
    );

    if(
      activeWorkerQuoteId===quoteId &&
      modal?.classList.contains('on')
    ){
      await openWorkerNegotiation(
        quoteId,
        null
      );
    }

    await loadQuotationRequests();
  }catch(err){
    window.QFSound?.feedback('error');
    console.error(
      '[QuickFix] Worker negotiation response:',
      err
    );

    showToast(
      '⚠️ '+(
        err.message ||
        'Unable to submit response.'
      )
    );
  }finally{
    _workerNegotiationSubmitting=false;
    controls.forEach(
      control=>control.disabled=false
    );
  }
}

function renderWorkerNegotiationHistory(events,forceScroll=false){
  const history=document.getElementById(
    'workerNegotiationHistory'
  );

  if(!history) return;

  const version=_workerNegotiationLoadVersion;
  const quoteId=activeWorkerQuoteId;

  const current=()=>version===_workerNegotiationLoadVersion &&
    quoteId===activeWorkerQuoteId &&
    document.getElementById('workerNegotiationModal')?.classList.contains('on');

  if(!events.length){
    qfRenderScrollableHistory(history,`
      <p class="negotiation-empty">
        No negotiation history available.
      </p>
    `,false,current);

    return;
  }

  const actionLabels={
    initial_quote:'Initial quotation',
    updated_quote:'Updated quotation',
    counter_offer:'Counter offer',
    revised_quote:'Revised quotation',
    offer_accepted:'Offer accepted',
    offer_declined:'Offer declined',
    quote_withdrawn:'Quotation withdrawn',
    request_cancelled:'Request cancelled',
    booking_confirmed:'Booking confirmed'
  };

  const markup=`

    <div class="negotiation-start">
      Negotiation started
    </div>

    ${events.map((event,index)=>{
      const role=
        event.sender_role==='worker'
          ? 'worker'
          : event.sender_role==='customer'
            ? 'customer'
            : 'system';

      const sender=
        role==='worker'
          ? 'You'
          : role==='customer'
            ? 'Customer'
            : 'QuickFix';

      const action=
        actionLabels[event.action] ||
        event.action;

      const timestamp=qfNegotiationDate(event.created_at);

      const isLatest=index===events.length-1;

      const isAccepted=
        event.action==='offer_accepted' ||
        event.action==='booking_confirmed';

      return `

        <div class="negotiation-message negotiation-message-${role}">

          <div class="negotiation-bubble${isLatest?' negotiation-latest':''}${isAccepted?' negotiation-success':''}">

            <div class="negotiation-message-heading">
              <strong class="negotiation-sender">
                ${escHtml(sender)}
              </strong>

              <span class="negotiation-message-action">
                · ${escHtml(action)}
              </span>
            </div>

            <div class="negotiation-message-detail">

              ${event.amount!=null ? `
                <strong class="negotiation-message-amount">
                  ₹${Number(event.amount)}
                </strong>
              ` : ''}

              <span class="negotiation-message-time">
                ${escHtml(timestamp)}
              </span>

            </div>

          </div>

        </div>

      `;
    }).join('')}

  `;

  qfRenderScrollableHistory(history,markup,forceScroll,current);
}

let _dismissedJobIds=new Set();
let curTab='pending';
let pendAcceptId=null;
let pendRejectId=null;
let pendOtpId=null;
let pendCancelAcceptedId=null;

/* ════════════════════════════════════════════════════════════
   CANONICAL STATS — the ONLY stats source on this page. Same RPC
   index.html and worker-profile.html call. Nothing below computes
   completion/reliability/activity/worker score locally.
   ════════════════════════════════════════════════════════════ */
let Stats=null;
/* Phase 5.3.3: RELIABILITY_MIN_ACCEPTED_JOBS now comes from
   js/common/config.js (CONFIG.RELIABILITY_MIN_ACCEPTED_JOBS), loaded
   before this file. Previously duplicated identically in
   worker-profile.html. Below this threshold, reliability_score/
   worker_score reflect an unqualified default, not earned
   performance — display 0, not the raw RPC value. */
async function loadStats(){
  const {data,error}=await sb.rpc('get_worker_stats',{p_worker_id:W.id});
  if(error){ console.error('get_worker_stats:',error.message); return; }
  const s=Array.isArray(data)?data[0]:data;
  if(!s) return;
  Stats={...s, has5Star: bookings.some(b=>b.status===CONSTANTS.BOOKING_STATUS.COMPLETED&&Number(b.review_rating)===5)};
}

/* ════════════════════════════════════════════════════════════
   ACHIEVEMENT ENGINE — the ONLY place achievements are decided.
   Every achievement requires completed_jobs >= gate AND its own
   condition. A brand-new worker (completed_jobs=0) satisfies none
   of these — including the reliability ones, even though reliability
   starts at 100 with zero jobs, because the gate blocks it.
   ════════════════════════════════════════════════════════════ */
const ACHIEVEMENTS = [
  {id:'job-1',    category:'Jobs',         icon:'🥇', name:'First Job',           desc:'Complete your very first job.',    gate:1,   test:s=>s.completed_jobs>=1,     progress:s=>[s.completed_jobs,1]},
  {id:'job-10',   category:'Jobs',         icon:'🏅', name:'10 Jobs Completed',   desc:'A seasoned professional.',         gate:10,  test:s=>s.completed_jobs>=10,    progress:s=>[s.completed_jobs,10]},
  {id:'job-25',   category:'Jobs',         icon:'🥈', name:'25 Jobs Completed',   desc:'Making your mark.',                gate:25,  test:s=>s.completed_jobs>=25,    progress:s=>[s.completed_jobs,25]},
  {id:'job-50',   category:'Jobs',         icon:'🥇', name:'50 Jobs Completed',   desc:'Half a century of service!',       gate:50,  test:s=>s.completed_jobs>=50,    progress:s=>[s.completed_jobs,50]},
  {id:'job-100',  category:'Jobs',         icon:'🏆', name:'100 Jobs Completed',  desc:'A true QuickFix veteran.',         gate:100, test:s=>s.completed_jobs>=100,   progress:s=>[s.completed_jobs,100]},

  {id:'rate-5first',category:'Rating',     icon:'⭐', name:'First 5★ Review',     desc:'Earn your first perfect rating.',  gate:1,   test:s=>s.has5Star,              progress:s=>[s.has5Star?1:0,1]},
  {id:'rate-45',  category:'Rating',       icon:'🌟', name:'4.5+ Rated',          desc:'Consistently excellent service.',  gate:5,   test:s=>s.rating>=4.5,           progress:s=>[s.rating,4.5]},
  {id:'rate-48',  category:'Rating',       icon:'💫', name:'4.8+ Rated',          desc:'Near-perfect performance.',        gate:5,   test:s=>s.rating>=4.8,           progress:s=>[s.rating,4.8]},
  {id:'rate-50',  category:'Rating',       icon:'✨', name:'Perfect 5.0 Rating',  desc:'The gold standard.',               gate:5,   test:s=>s.rating>=5.0,           progress:s=>[s.rating,5.0]},

  {id:'rel-90',   category:'Reliability',  icon:'🛡', name:'Reliable Professional',     desc:'Reliability score ≥ 90.',          gate:5,   test:s=>s.reliability_score>=90, progress:s=>[s.reliability_score,90]},
  {id:'rel-95',   category:'Reliability',  icon:'🔰', name:'Trusted Professional',      desc:'Reliability score ≥ 95.',          gate:5,   test:s=>s.reliability_score>=95, progress:s=>[s.reliability_score,95]},
  {id:'rel-100',  category:'Reliability',  icon:'💎', name:'Perfect Reliability', desc:'Reliability score of 100.',        gate:5,   test:s=>s.reliability_score>=100,progress:s=>[s.reliability_score,100]},

  {id:'act-25',   category:'Activity',     icon:'⚡', name:'Active Professional',       desc:'Activity score ≥ 25.',             gate:5,   test:s=>s.activity_score>=25,    progress:s=>[s.activity_score,25]},
  {id:'act-50',   category:'Activity',     icon:'🔥', name:'Super Active',        desc:'Activity score ≥ 50.',             gate:5,   test:s=>s.activity_score>=50,    progress:s=>[s.activity_score,50]},
  {id:'act-75',   category:'Activity',     icon:'💪', name:'Workaholic',          desc:'Activity score ≥ 75.',             gate:5,   test:s=>s.activity_score>=75,    progress:s=>[s.activity_score,75]},

  {id:'wsc-40',   category:'Professional Score', icon:'🥉', name:'Bronze Professional',       desc:'Professional score ≥ 40.',               gate:5,   test:s=>s.worker_score>=40,      progress:s=>[s.worker_score,40]},
  {id:'wsc-60',   category:'Professional Score', icon:'🥈', name:'Silver Professional',       desc:'Professional score ≥ 60.',               gate:5,   test:s=>s.worker_score>=60,      progress:s=>[s.worker_score,60]},
  {id:'wsc-80',   category:'Professional Score', icon:'🥇', name:'Gold Professional',         desc:'Professional score ≥ 80.',               gate:15,  test:s=>s.worker_score>=80,      progress:s=>[s.worker_score,80]},
  {id:'wsc-95',   category:'Professional Score', icon:'💎', name:'Platinum Professional',     desc:'Professional score ≥ 95.',               gate:30,  test:s=>s.worker_score>=95,      progress:s=>[s.worker_score,95]},
];
function achievementUnlocked(a,stats){ return stats.completed_jobs>=a.gate && a.test(stats); }
let UnlockedAchievements=[]; /* rows from worker_achievements — the persisted source of truth for "unlocked" */
const ACHIEVEMENT_POPUP_DELAY_MS=3000; /* worker sees the OTP-verified confirmation first, then the unlock popup a few seconds later — not both at once */

async function checkAndUnlockAchievements(){
  if(!Stats||!W?.id) return;
  const {data:rows,error}=await sb.from('worker_achievements').select('*').eq('worker_id',W.id);
  if(error){ console.error('worker_achievements fetch:',error.message); return; }
  UnlockedAchievements=rows||[];
  const unlockedIds=new Set(UnlockedAchievements.map(r=>r.achievement_id));

  const newlyUnlocked=[];
  for(const a of ACHIEVEMENTS){
    if(unlockedIds.has(a.id)) continue;
    if(!achievementUnlocked(a,Stats)) continue;
    const {data:inserted,error:ie}=await sb.from('worker_achievements')
      .insert({worker_id:W.id, achievement_id:a.id, category:a.category, name:a.name, description:a.desc})
      .select().single();
    if(ie){
      if(ie.code!=='23505') console.error('worker_achievements insert:',ie.message);
      continue; /* 23505 = unique violation, e.g. two realtime events racing — safe to skip */
    }
    UnlockedAchievements.push(inserted);
    newlyUnlocked.push(inserted);
  }
  newlyUnlocked.forEach(a=>setTimeout(()=>showAchievementUnlockPopup(a), ACHIEVEMENT_POPUP_DELAY_MS));
}

function showAchievementUnlockPopup(row){
  const def=ACHIEVEMENTS.find(a=>a.id===row.achievement_id);
  document.getElementById('unlockIco').textContent=def?.icon||'🏆';
  document.getElementById('unlockTitle').textContent=row.name;
  document.getElementById('unlockDesc').textContent=row.description;
  document.getElementById('unlockDate').textContent='Unlocked '+new Date(row.unlocked_at).toLocaleString();
  document.getElementById('achievementUnlockModal').classList.add('on');
}

/* ════════════════════════════════════════════════════════════
   BOOT — persistent Supabase authentication
   Restore the authenticated session and fetch the live worker
   profile using the authenticated user's ID. Temporary profile
   storage is rebuilt after successful profile verification.
   ════════════════════════════════════════════════════════════ */
(async()=>{
  const {data:{session},error:sessionError}=await sb.auth.getSession();

  if(sessionError){
    console.error(
      'Failed to restore session:',
      sessionError.message
    );

    qfWorkerAccessError(
      'Could not restore your session. Please retry.'
    );

    return;
  }

  if(!session?.user){
    window.location.replace('/auth.html?role=worker');
    return;
  }

  const role=await qfResolveRole(session.user);

  if(role!=='worker'){
    window.location.replace(
      role
        ? qfDashboardPath(role)
        : '/auth.html?role=worker'
    );

    return;
  }

  const cached={
    id:session.user.id,
    email:session.user.email,
    role:'worker'
  };

  const {data:wp,error:we}=await sb.from('workers')
    .select('*')
    .eq('id',session.user.id)
    .single();

  if(we||!wp){
    console.error(
      'Failed to load worker record:',
      we?.message
    );

    qfWorkerAccessError(
      'Could not load your professional profile. Please retry.'
    );

    return;
  }

  qfRevealWorkerPage();

  sessionStorage.setItem('qf_role','worker');

  /* Already-banned worker landing here with a still-valid old session
     (e.g. reopening a bfcache'd tab) — same block as auth.js's login
     gate, applied here too since this page is reached without going
     through doLogin() every time. */
  if(wp.banned_until && new Date(wp.banned_until) > new Date()){
    await _forceBanLogout(wp.banned_until);
    return;
  }

  W={...cached,...wp};
  sessionStorage.setItem('qf_user',JSON.stringify(W));

  renderProfile();

  /* Start GPS right away from the freshly fetched worker row. Location
     publishing must not wait for (or depend on) the bookings load below. */
  syncGPS();

  /* Phase 6.5: skip loadBookings()'s own worker-row refresh here —
     the fetch two lines above already got this exact row. */
  await loadBookings(true);

  switchTab(
    'pending',
    document.querySelector('.tab[data-tab="pending"]')
  );
  qfSyncRequestsView();

  tickClock();
  setInterval(tickClock,CONSTANTS.CLOCK_TICK_INTERVAL_MS);

  /* One-active-session rule: if this account signed in on another device,
     the server revokes THIS session. Check every 60 s so the old device
     finds out quickly instead of waiting for its token to expire. */
  setInterval(async ()=>{
    try{
      const {error}=await sb.auth.getUser();
      if(error && (error.status===401 || error.status===403 || /session/i.test(error.message||''))){
        try{ await sb.auth.signOut({scope:'local'}); }catch(e){}
        sessionStorage.removeItem('qf_user');
        sessionStorage.removeItem('qf_role');
        sessionStorage.removeItem('qf_bookings_cache');
        await showAlert('You were signed out because this account signed in on another device.',{title:'Signed out',okText:'Sign in again'});
        window.location.replace('/auth.html?role=worker&form=login');
      }
    }catch(e){ /* network blip: ignore, retry next tick */ }
  },60000);

  /* ---------- REALTIME BOOKING SYNC ---------- */

  const queueWorkerBookingRefresh=qfCoalesceRefresh(async()=>{

    if(!W?.id || !navigator.onLine) return;

    await loadBookings();

  },120,error=>
    console.warn('[QuickFix] Worker dashboard sync:',error)
  );

  sb.channel('worker-bookings-' + W.id)
  .on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'bookings',
      filter: `worker_id=eq.${W.id}`
    },
    queueWorkerBookingRefresh
  )
  .subscribe();

  /* ---------- BAN ENFORCEMENT (real-time) ----------
     If admin bans this worker while they're actively logged in, this
     fires the moment the admin's update lands, and forces an immediate
     logout — the worker is never left able to keep using an active
     session after being banned. */
  sb.channel('worker-selfrow-' + W.id)
  .on(
    'postgres_changes',
    {
      event: 'UPDATE',
      schema: 'public',
      table: 'workers',
      filter: `id=eq.${W.id}`
    },
    (payload) => {
      const newRow = payload.new;

      if(!newRow || newRow.id!==W?.id) return;

      if(
        newRow.banned_until &&
        new Date(newRow.banned_until)>new Date()
      ){
        _forceBanLogout(newRow.banned_until);
        return;
      }

      if(_availabilityUpdating) return;

      const availabilityChanged =
        newRow.is_available !== W.is_available ||
        newRow.emergency_online !== W.emergency_online ||
        newRow.emergency_available !== W.emergency_available ||
        newRow.emergency_revoked !== W.emergency_revoked ||
        newRow.emergency_disciplinary_banned_until !==
          W.emergency_disciplinary_banned_until ||
        newRow.availability_shift_start !==
          W.availability_shift_start ||
        newRow.verification_status !== W.verification_status;

      if(!availabilityChanged) return;

      _availabilityRevision++;

      W = {...W,...newRow};

      sessionStorage.setItem(
        'qf_user',
        JSON.stringify(W)
      );

      renderProfile();
      syncGPS();

      if(isWorkerEffectivelyAvailable()){
        startWorkerQuotationRealtime();
        scheduleWorkerQuotationRefresh();
      }else{
        stopWorkerQuotationRealtime();
      }

      void loadQuotationRequests();
      void loadBookings(true);
    }
  )
  .subscribe();

  /* ---------- FALLBACK SYNC (same strategy as index.html) ----------
     postgres_changes only fires on row-level INSERT/UPDATE/DELETE.
     It does NOT fire on TRUNCATE or certain bulk/dashboard resets, so
     during dev testing the realtime event can simply never arrive.
     index.html never has this problem because it re-fetches on a
     timer regardless of whether an event fired. Mirroring that here
     as a safety net — does not replace or alter the realtime channel
     above, which still remains the primary way updates travel. */
  clearInterval(window._workerBookingPoll);

  let automaticSyncLastRun=0;

  function syncWorkerDashboard(force=false){
    if(!W?.id || !navigator.onLine) return;

    const interval=document.hidden
      ? 30000
      : CONSTANTS.WORKER_BOOKING_POLL_INTERVAL_MS;

    if(
      !force &&
      Date.now()-automaticSyncLastRun<interval
    ) return;

    automaticSyncLastRun=Date.now();

    queueWorkerBookingRefresh();
  }

  window._workerBookingPoll=setInterval(
    syncWorkerDashboard,
    CONSTANTS.WORKER_BOOKING_POLL_INTERVAL_MS
  );

  /* Lightweight incoming quotation request refresh */
  clearInterval(window._workerRequestPoll);

  window._workerRequestPoll=setInterval(()=>{
    if(
      !W?.id ||
      !isWorkerEffectivelyAvailable() ||
      !navigator.onLine ||
      document.hidden ||
      _quotationLoading ||
      _workerQuotationRefreshing ||
      _quotationSubmitting ||
      _workerNegotiationSubmitting
    ) return;

    scheduleWorkerQuotationRefresh();
  },3000);

  function recoverWorkerDashboardSync(){
    if(document.hidden || !navigator.onLine) return;
    syncWorkerDashboard(true);
  }

  window.addEventListener(
    'focus',
    recoverWorkerDashboardSync
  );

  window.addEventListener(
    'online',
    recoverWorkerDashboardSync
  );

  document.addEventListener(
    'visibilitychange',
    recoverWorkerDashboardSync
  );
})();

/* ════════════════════════════════════════════════════════════
   PROFILE + STATS RENDER
   All fields come straight from the workers table row (W).
   ════════════════════════════════════════════════════════════ */
function renderProfile(){
  refreshEmergencyStanding();
  document.getElementById('navName').textContent=W.name||'—';
  document.getElementById('pcName').textContent=W.name||'—';
  document.getElementById('pcSkill').textContent=W.skill||'—';
  const _ico = id => `<svg class="ic" aria-hidden="true"><use href="#${id}"/></svg>`;
  document.getElementById('pcPhone').innerHTML = _ico('i-call') + escHtml(W.phone || 'N/A');
  document.getElementById('pcRadius').innerHTML = W.radius!=null ? _ico('i-pin') + escHtml(String(W.radius)) + ' km radius' : '';
  document.getElementById('pcArea').innerHTML = W.area ? _ico('i-building') + escHtml(W.area) : '';
  const dashboardRating = Stats?.rating != null ? Number(Stats.rating).toFixed(1) : "0.0";
  const dashboardTotalJobs =
    bookings.filter(b =>
        ["Accepted","Arrived","Completed","Cancelled"]
        .includes(b.status)
    ).length;

  document.getElementById("statRating").textContent =
    dashboardRating;

  document.getElementById("statTotalJobs").textContent =
    dashboardTotalJobs;

  document.getElementById('statEarnings').textContent='₹'+Number(Stats?.total_earnings??0).toLocaleString('en-IN');
  document.getElementById('statStreak').textContent=(W.positive_streak??0);
  document.getElementById('statBonus').textContent='₹'+Number(W.bonus_balance??0).toLocaleString('en-IN');

  /* === STATS — ALL come from Stats (get_worker_stats RPC result).
     Same function index.html and worker-profile.html call. Nothing is
     computed on this page anymore. === */
  const acceptedJobs  = Stats?.accepted_jobs  ?? 0;
  const completedJobs = Stats?.completed_jobs ?? 0;
  const cancelledJobs = Stats?.cancelled_jobs ?? 0;
  const noShows       = Stats?.no_show_count  ?? 0;
  const rel  = Stats?.reliability_score ?? null;
  const comp = Stats?.completion_rate != null ? Math.round(Stats.completion_rate * 100) : 0;
  const act  = Stats?.activity_score ?? 0;
  const wsc  = Stats?.worker_score ?? 0;

  document.getElementById('pAccepted').textContent = acceptedJobs;
  document.getElementById('pCompleted').textContent = completedJobs;
  document.getElementById('pCancelled').textContent = cancelledJobs;
  document.getElementById('pNoShow').textContent = noShows;
  renderCancellationWarning(cancelledJobs);
  const qualified = acceptedJobs >= CONFIG.RELIABILITY_MIN_ACCEPTED_JOBS;
  const relShown = rel == null ? null : (qualified ? rel : 0);
  const wscShown = qualified ? wsc : 0;

  document.getElementById('pReliability').textContent = relShown == null ? '—' : Number(relShown).toFixed(0);
  document.getElementById('pCompletion').textContent  = comp + '%';
  document.getElementById('pActivity').textContent    = act;
  document.getElementById('pWorkerScore').textContent = wscShown;

  tagScoreCard('pReliabilityCard',relShown);
  tagScoreCard('pCompletionCard',comp!=null?comp:null);
  tagScoreCard('pActivityCard',act);
  tagScoreCard('pWorkerScoreCard',wscShown);

  const emergencyHours = isWorkerEmergencyHours();

const emergencyEligible =
  W.emergency_revoked !== true &&
  W.emergency_available === true &&
  CONSTANTS.isEmergencyServiceCategory(W.skill);

const accountEligible =
  W.verification_status === 'approved' &&
  !(W.banned_until && new Date(W.banned_until) > new Date());

const isAvailable =
  !emergencyHours &&
  accountEligible &&
  W.is_available === true;

const isEmergencyOnline =
  emergencyHours &&
  emergencyEligible &&
  accountEligible &&
  W.emergency_online === true;

const availToggle = document.getElementById('availToggle');
const emergToggle = document.getElementById('emergToggle');

if(!_availabilityUpdating){
  availToggle.checked = isAvailable;
  emergToggle.checked = isEmergencyOnline;
}

availToggle.disabled =
  _availabilityUpdating ||
  emergencyHours ||
  !accountEligible;

emergToggle.disabled =
  _availabilityUpdating ||
  !emergencyHours ||
  !emergencyEligible ||
  !accountEligible;

availToggle.title = emergencyHours
  ? 'Normal availability is locked during emergency hours'
  : 'Normal service availability';

emergToggle.title = W.emergency_revoked === true
  ? 'Emergency eligibility has been revoked'
  : !emergencyHours
    ? 'Emergency services operate from 8:30 PM to 8:30 AM'
    : !emergencyEligible
      ? 'Not registered for emergency services'
      : 'Emergency service availability';

const statusTxt = document.getElementById('availStatusTxt');

statusTxt.textContent = isAvailable ? 'Online' : 'Offline';
statusTxt.classList.toggle('on', isAvailable);
statusTxt.classList.toggle('off', !isAvailable);

document.getElementById('offlineBanner')
  .classList.toggle('show', !isWorkerEffectivelyAvailable());
}
function tagScoreCard(id,val){
  const el=document.getElementById(id);
  el.classList.remove('good','warn','bad');
  if(val==null)return;
  if(val>=75)el.classList.add('good');
  else if(val>=50)el.classList.add('warn');
  else el.classList.add('bad');
}

/* ════════════════════════════════════════════════════════════
   LOAD BOOKINGS — only this worker's rows, ordered newest first.
   ════════════════════════════════════════════════════════════ */
let qfInitialJobsState='loading';
async function loadBookings(skipWorkerRefresh=false){
  if(W?.id){
    qfMountWarranty('worker',W.id,document.getElementById('cancelWarnBanner'),'after');
  }
  if(W?.id) void qfPhase5WorkerNotices();
  if(!W||!W.id)return;

  startWorkerNegotiationSounds();

  if(isWorkerEffectivelyAvailable()){
    startWorkerQuotationRealtime();
    scheduleWorkerQuotationRefresh();
  }else{
    stopWorkerQuotationRealtime();
    loadQuotationRequests();
  }
  const {data,error}=await sb.from('bookings')
    .select('*')
    .eq('worker_id',W.id)
    .order('created_at',{ascending:false});

  if(error){
    if(qfInitialJobsState==='loading'){
      qfInitialJobsState='error';
      renderJobs();
    }
    console.error('loadBookings:',error.message);
    showToast('⚠️ Could not load bookings: '+error.message);
    return;
  }

  const previousActiveIds = new Set(
    _getActiveBookingIds().map(String)
  );

  bookings=data||[];

  const newActiveIds = _getActiveBookingIds()
    .filter(id=>!previousActiveIds.has(String(id)));

  if(newActiveIds.length){
    syncGPS();

    if(_isValidGPSFix(_gpsLastFix)){
      void _publishGPS(_gpsLastFix);
    }else{
      _requestGPSFix(true, newActiveIds[0]);
    }
  }

  /* Resolve customer phone numbers for the Call Customer button —
     bookings has no customer_phone column, so pull it from users. */
  const custIds=[...new Set(bookings.map(b=>b.user_id).filter(Boolean))];
  if(custIds.length){
    const {data:custRows,error:contactError}=await sb.rpc(
      'get_worker_booking_customer_contacts',
      {p_customer_ids:custIds}
    );

    if(contactError){
      console.error('Customer contact lookup failed:',contactError.message);
    }
    const phoneById={};
    (custRows||[]).forEach(u=>{ phoneById[u.id]=u.phone; });
    bookings.forEach(b=>{ b.customer_phone=phoneById[b.user_id]||null; });
  }

  /* Phase 6.6: unassigned jobs this worker is eligible for. RLS has
     no policy granting SELECT on worker_id IS NULL rows, so this
     MUST go through the RPC (SECURITY DEFINER), which applies the
     same skill/radius/emergency eligibility check as accept_booking().
     This was the actual bug: no code path previously ever queried
     unassigned jobs at all — a broadcast job was invisible to every
     worker, forever, regardless of how it was created. */
  await loadQuotationPricing();
  const {data:avail,error:availErr}=await sb.rpc('get_available_jobs');
  if(availErr){
    console.error('get_available_jobs:',availErr.message);
    availableJobs=[];
  } else {
    availableJobs=(avail||[]).filter(b=>!_dismissedJobIds.has(String(b.id)));
  }

  /* Notification sound: ring when an eligible job appears that this
     session has not seen before. The first load only records what is
     already there, so opening the dashboard never rings for old jobs.
     Skipped when the fetch failed, so an error cannot make every job
     look new on the next successful load. */
  if(!availErr){
    try{
      const _ids=new Set((availableJobs||[]).map(b=>String(b.id)));
      if(!window._qfSeenJobIds){
        window._qfSeenJobIds=_ids;
      }else{
        const seen=window._qfSeenJobIds;
        const fresh=[..._ids].filter(id=>!seen.has(id));

        _ids.forEach(id=>seen.add(id));

        if(fresh.length){
          playNotifySound(
            fresh.map(id=>'worker:job:'+W.id+':'+id)
          );
        }
      }
    }catch(e){
      console.warn('New-job sound check failed:',e);
    }
  }

/* Phase 6.5: refresh latest worker row — skipped when the caller
   (boot) already fetched this exact row moments ago. Boot's own
   fetch still runs first and still handles the "worker record
   missing -> redirect to auth" case that this refresh does not. */
  if(!skipWorkerRefresh){
    const availabilityRevision = _availabilityRevision;
    const {data:workerLive}=await sb
      .from('workers')
      .select('*')
      .eq('id',W.id)
      .single();

    if(workerLive){
      /* Fallback ban check — the realtime channel above is the primary
         path, this poll-driven refresh (already running every interval
         for other reasons) catches it too in case a realtime event was
         ever missed. */
      if(workerLive.banned_until && new Date(workerLive.banned_until) > new Date()){
        await _forceBanLogout(workerLive.banned_until);
        return;
      }

      if(
        _availabilityUpdating ||
        availabilityRevision !== _availabilityRevision
      ){
        workerLive.is_available = W.is_available;
        workerLive.emergency_online = W.emergency_online;
        workerLive.emergency_available = W.emergency_available;
        workerLive.availability_shift_start =
          W.availability_shift_start;
      }

      W = {...W,...workerLive};

      sessionStorage.setItem(
        'qf_user',
        JSON.stringify(W)
      );

      syncGPS();

      if(isWorkerEffectivelyAvailable()){
        startWorkerQuotationRealtime();
        scheduleWorkerQuotationRefresh();
      }else{
        stopWorkerQuotationRealtime();
      }
    }
  }

  await loadStats();
  await checkAndUnlockAchievements();
  updateTabCounts();
  qfInitialJobsState='ready';
  renderJobs();
  renderProfile();
  renderWorkerRank();
  renderReliabilityPill();
  renderEarnings();
  renderAcceptanceRate();
  renderTimeline();
}

function bookingsByTab(tab){
  if(tab==='pending'){
    /* Phase 6.6: Pending = broadcast jobs not yet claimed by anyone,
       sourced from availableJobs (get_available_jobs RPC). An
       unassigned row (worker_id IS NULL) never appears in `bookings`
       at all, since loadBookings() filters worker_id=W.id — reading
       from `bookings` here would always be empty. */
    return availableJobs;
  }

  if(tab==='accepted'){
    return bookings.filter(b=>
      b.status===CONSTANTS.BOOKING_STATUS.ACCEPTED
    );
  }

  if(tab==='arrived'){
    return bookings.filter(b=>
      b.status===CONSTANTS.BOOKING_STATUS.ARRIVED
    );
  }

  if(tab==='completed'){
    return bookings.filter(b=>
      b.status===CONSTANTS.BOOKING_STATUS.COMPLETED
    );
  }

  if(tab==='cancelled'){
    return bookings.filter(b=>
      b.status===CONSTANTS.BOOKING_STATUS.REJECTED ||
      b.status===CONSTANTS.BOOKING_STATUS.CANCELLED
    );
  }

  return [];
}

function updateTabCounts(){
  document.getElementById('cntPending').textContent=bookingsByTab('pending').length;
  document.getElementById('cntAccepted').textContent=bookingsByTab('accepted').length;
  document.getElementById('cntArrived').textContent=bookingsByTab('arrived').length;
  document.getElementById('cntCompleted').textContent=bookingsByTab('completed').length;
  document.getElementById('cntCancelled').textContent=bookingsByTab('cancelled').length;
}

/* ════════════════════════════════════════════════════════════
   TABS
   ════════════════════════════════════════════════════════════ */
const TAB_META={
  pending:  {title:'Pending Requests',   sub:'New job requests waiting for your response'},
  accepted: {title:'Accepted Jobs',       sub:'Jobs you have accepted — head to the customer location'},
  arrived:  {title:'Arrived',             sub:'Verify the Arrival OTP, complete the job, then verify Completion OTP'},
  completed:{title:'Completed Jobs',      sub:'Jobs you have finished'},
  cancelled:{title:'Cancelled / Rejected',sub:'Jobs that did not go ahead'}
};
function switchTab(tab,btn){
  curTab=tab;
  document.querySelectorAll('.tab').forEach(b=>b.classList.remove('on'));
  if(btn)btn.classList.add('on');
  document.getElementById('secTitle').textContent=TAB_META[tab].title;
  document.getElementById('secSub').textContent=TAB_META[tab].sub;
  renderJobs();
}

/* ════════════════════════════════════════════════════════════
   RENDER JOB CARDS
   ════════════════════════════════════════════════════════════ */
function renderJobs(){
  if(curTab==='requests') return;
  const list=bookingsByTab(curTab);
  const grid=document.getElementById('jobGrid');

  if(qfInitialJobsState==='loading') return;

  if(qfInitialJobsState==='error'){
    grid.innerHTML='<div class="empty" role="status">'
      +'<h3>Unable to load jobs</h3>'
      +'<p>Check your connection and try again.</p></div>';
    return;
  }


  /* Phase 4.1: remember which Track Customer panels were open — the
     innerHTML rebuild below destroys the DOM node any live Leaflet
     map is mounted in, same reason index.html tracks openTrks. */
  const openTrkC=new Set(
    [...document.querySelectorAll('.trk-wrap.open[id^="trkc-wrap-"]')]
      .map(el=>el.id.replace('trkc-wrap-',''))
  );

  if(!list.length){
    const emptyMsgs={
      pending:  ['bell','No pending requests','New job requests will show up here as soon as they come in.'],
      accepted: ['car','No accepted jobs','Accept a pending request to see it here.'],
      arrived:  ['pin','No active arrivals','Jobs you have marked as arrived will show up here.'],
      completed:['check-c','No completed jobs yet','Finished jobs will appear here.'],
      cancelled:['x-c','No cancelled or rejected jobs','Rejected or cancelled bookings will show up here.']
    };
    const [ico,h,p]=emptyMsgs[curTab];
    grid.innerHTML=`<div class="empty"><div class="empty-ico"><svg class="ic" aria-hidden="true"><use href="#i-${ico}"/></svg></div><h3>${h}</h3><p>${p}</p></div>`;
    return;
  }

  grid.innerHTML=list.map(b=>renderJobCard(b)).join('');

  /* Restore open Track Customer panels on the freshly-rendered cards. */
  openTrkC.forEach(id=>{
    const wrap=document.getElementById('trkc-wrap-'+id);
    const btn=document.getElementById('trkc-btn-'+id);
    if(!wrap || !btn) return;
    wrap.classList.add('open');
    btn.classList.add('open');
    btn.innerHTML='📍 Track Customer <span class="trk-arr">▲</span>';
    const booking = bookings.find(x=>String(x.id)===String(id));
    if(!booking) return;
    if(_trkStateW[id]?.map){
      _reattachTrackCustomerDom(id);
    } else {
      void _buildCustomerTrackMap(booking);
    }
  });
}

function statusBadge(status){
  const map={
    Pending:  ['bdg-pending','🔔 Pending'],
    Accepted: ['bdg-accepted','🚗 Accepted'],
    Arrived:  ['bdg-arrived','📍 Arrived'],
    Completed:['bdg-completed','✅ Completed'],
    Rejected: ['bdg-rejected','❌ Rejected'],
    Cancelled:['bdg-cancelled','❌ Cancelled']
  };
  const [cls,label]=map[status]||['bdg-status',status||'—'];
  return `<span class="badge ${cls}">${escHtml(label)}</span>`;
}

function bookingEarningLabel(b){
  if(b.status==='Cancelled'||b.status==='Rejected'){
    const r=b.workload_revision;
    if(r?.compensation_status==='pending_review') return 'Under review';
    return '\u20b9'+Number(r?.visit_charge||0);
  }
  if(b.status==='Pending' && b.worker_share_snapshot==null){
    if(!quotationPricing || b.base_price==null) return 'Not available';
    return '₹'+Math.round(Number(b.base_price)*quotationPricing.legacyShare);
  }
  return b.worker_earning==null
    ? 'Not available'
    : '₹'+Number(b.worker_earning).toLocaleString('en-IN');
}

let qfWorkloadBooking=null,qfWorkloadBusy=false;
function qfPayPending(b){
  return b.status==='Arrived'&&b.payment_method==='gpay'&&!b.pass_used&&b.pass_id==null&&b.workload_revision?.state!=='pending'&&Number(b.price)>0&&!b.qf_paid_at;
}
function qfCanAdjustPrice(b){
  return b.status==='Arrived'&&!b.pass_used&&b.pass_id==null&&['cash','gpay'].includes(b.payment_method)&&b.worker_share_snapshot!=null&&b.workload_multiplier_snapshot!=null&&!b.qf_paid_at&&!['pending','approved'].includes(b.workload_revision?.state);
}
function qfWorkerWorkloadPanel(b){
  const r=b.workload_revision;
  const key=escHtml(JSON.stringify(String(b.id)));
  let html='';
  if(r){
    const pending=r.state==='pending'&&b.status==='Arrived';
    const cancelled=b.status==='Cancelled';
    const validPrices=Number.isFinite(Number(r.old_price))&&Number.isFinite(Number(r.new_price))&&r.old_price!=null&&r.new_price!=null;
    const cancel=pending?'<button class="jbtn jbtn-reject" onclick="qfWithdrawWorkload('+key+','+escHtml(JSON.stringify(r.id))+')">Withdraw revision</button>':'';
    let compensation='';
    if(cancelled){
      if(r.compensation_status==='pending_review'){
        compensation='<p><strong>Cancellation case under admin review.</strong></p>';
      }else if(r.compensation_status==='fraud'||r.compensation_status==='not_applicable'){
        compensation='<p><strong>Compensation: &#8377;0</strong></p>';
      }else if(Number(r.visit_charge)===50){
        compensation='<p><strong>'+(r.visit_paid_at?'Compensation acknowledged: &#8377;50':'Visit compensation due: &#8377;50')+'</strong></p>';
        if(b.payment_method==='cash'&&!r.visit_paid_at&&r.compensation_status==='eligible'){
          compensation+='<button class="jbtn jbtn-accept" onclick="qfAcknowledgeVisitCharge('+key+')">Confirm cash received</button>';
        }
      }
    }
    html='<div class="job-notes"><strong>Price adjustment: '+escHtml(r.state||'')+'</strong><p>'+escHtml(r.reason||'')+'</p>'+
      (r.breakdown?'<details class="qf-fp-drop" data-key="fp:'+escHtml(String(b.id))+'" ontoggle="qfQbToggle(this)"'+(qfQbOpen.has('fp:'+b.id)?' open':'')+'><summary>Price breakdown</summary><div class="qb-view qb-block">'+qfFpRows(r,'qb-row')+'</div></details>':'')+
      (validPrices?'<p class="qf-fp-totals"><span>Earlier quotation: &#8377;'+Number(Number(r.pricing_version)===2?r.old_earning:r.old_price)+'</span><span>Revised quotation: &#8377;'+Number(Number(r.pricing_version)===2?r.new_earning:r.new_price)+'</span></p>':'')+
      compensation+
      (r.state==='approved'&&b.payment_method==='gpay'&&!cancelled?'<p><strong>Payment: '+(b.qf_paid_at?'Paid':'Pending')+'</strong></p>':'')+
      cancel+'</div>';
  }
  if(b.status==='Cancelled'&&r?.compensation_status){
    html+='<div class="job-acts"><button class="jbtn jbtn-accept" onclick="qfWorkerJobFollowup('+key+')">Confirm service outcome</button></div>';
  }
  if(qfCanAdjustPrice(b)) html+='<div class="job-acts"><button class="jbtn jbtn-accept" onclick="qfOpenWorkload('+key+')">Adjust Price</button></div>';
  return html;
}

const qfWorkerFollowupBusy=new Set();

async function qfWorkerJobFollowup(id){
  id=String(id);
  if(!W?.id||qfWorkerFollowupBusy.has(id)) return;

  qfWorkerFollowupBusy.add(id);
  const uid=W.id;

  try{
    const {data:current,error}=await sb.rpc(
      'qf_my_job_watch_followup',
      {p_booking_id:id}
    );

    if(error) throw error;

    if(!current?.available){
      showToast('No follow-up required for this booking.');
      qfWorkerFollowupBusy.delete(id);
      return;
    }

    if(current.submitted){
      showToast('Your response has already been submitted.');
      qfWorkerFollowupBusy.delete(id);
      return;
    }

    const d=document.createElement('dialog');
    d.className='modal';

    d.innerHTML=`
      <form>
        <h3>Service Follow-up</h3>
        <p>Was the service completed despite the cancellation?</p>

        <label for="qfWorkerOutcome">Service outcome</label>
        <select id="qfWorkerOutcome" class="negotiation-input" required>
          <option value="">Select an answer</option>
          <option value="yes">Yes, service was completed</option>
          <option value="no">No, service was not completed</option>
        </select>

        <label for="qfWorkerFollowupReason">Explain what happened</label>
        <textarea id="qfWorkerFollowupReason"
          class="negotiation-input"
          minlength="5"
          maxlength="500"
          rows="3"
          required></textarea>

        <p>Your response is private and will only be reviewed by authorized admins.</p>
        <p data-error role="alert"></p>

        <div class="modal-acts">
          <button type="button" class="mbtn-secondary" data-close>Close</button>
          <button type="submit" class="mbtn-primary">Submit Response</button>
        </div>
      </form>`;

    const form=d.querySelector('form');
    const submit=d.querySelector('[type="submit"]');
    const close=d.querySelector('[data-close]');

    close.onclick=()=>d.close();

    d.addEventListener('close',()=>{
      d.remove();
      qfWorkerFollowupBusy.delete(id);
    });

    form.onsubmit=async e=>{
      e.preventDefault();

      const outcome=d.querySelector('select').value;
      const reason=d.querySelector('textarea').value.trim();

      if(!['yes','no'].includes(outcome)||reason.length<5||reason.length>500){
        d.querySelector('[data-error]').textContent='Select an outcome and enter a valid explanation.';
        return;
      }

      if(W?.id!==uid){d.close();return;}

      submit.disabled=true;
      close.disabled=true;

      try{
        const result=await sb.rpc(
          'qf_submit_job_watch_followup',
          {
            p_booking_id:id,
            p_service_completed:outcome==='yes',
            p_reason:reason
          }
        );

        if(result.error||!result.data?.success)
          throw result.error||Error('Unable to submit response.');

        d.close();
        showToast('Your private response has been submitted.');
        await loadBookings();

      }catch(e){
        d.querySelector('[data-error]').textContent=e.message||'Unable to submit response.';
      }finally{
        submit.disabled=false;
        close.disabled=false;
      }
    };

    document.body.appendChild(d);
    d.showModal();

  }catch(e){
    qfWorkerFollowupBusy.delete(id);
    showToast(e.message||'Unable to open follow-up.');
  }
}

async function qfAcknowledgeVisitCharge(id){
  if(qfWorkloadBusy) return;
  if(!await showConfirm('Confirm that you have received Rs 50 in cash?',{title:'Confirm compensation',okText:'Confirm'})) return;
  qfWorkloadBusy=true;
  try{
    const {error}=await sb.rpc('qf_confirm_visit_charge',{p_booking_id:String(id)});
    if(error) throw error;
    showToast('Cash compensation acknowledged.');
    await loadBookings();
  }catch(e){showToast(e.message||'Unable to confirm compensation.');}
  finally{qfWorkloadBusy=false;}
}
let qfEvidenceFile=null,qfEvidenceUrl='';
function qfResetEvidence(){
  qfEvidenceFile=null;
  if(qfEvidenceUrl)URL.revokeObjectURL(qfEvidenceUrl);
  qfEvidenceUrl='';
  const preview=document.getElementById('qfWorkloadPreview');
  preview.hidden=true;preview.removeAttribute('src');
  document.getElementById('qfWorkloadEvidenceLabel').textContent='No photo selected';
  document.getElementById('qfWorkloadRemove').hidden=true;
  for(const id of ['qfWorkloadEvidence','qfWorkloadCamera'])document.getElementById(id).value='';
}
function qfOpenWorkload(id){
  if(qfWorkloadBusy) return;
  const b=bookings.find(x=>String(x.id)===String(id));
  if(!b||!qfCanAdjustPrice(b)) return;
  qfWorkloadBooking=String(id);
  document.getElementById('qfWorkloadForm').reset();
  qfResetEvidence();
  const dlg=document.getElementById('qfWorkloadDialog');
  dlg.onclose=qfResetEvidence;
  dlg.oncancel=e=>{if(qfWorkloadBusy)e.preventDefault();};
  for(const id of ['qfWorkloadEvidence','qfWorkloadCamera']){
    const input=document.getElementById(id);
    input.onchange=()=>{
      const file=input.files?.[0];if(!file)return;
      qfResetEvidence();
      if(!['image/jpeg','image/png'].includes(file.type)||file.size>5242880){
        document.getElementById('qfWorkloadEvidenceLabel').textContent='Select a JPG or PNG photo of maximum 5 MB.';return;
      }
      qfEvidenceFile=file;qfEvidenceUrl=URL.createObjectURL(file);
      const preview=document.getElementById('qfWorkloadPreview');
      preview.src=qfEvidenceUrl;preview.hidden=false;
      document.getElementById('qfWorkloadEvidenceLabel').textContent=file.name;
      document.getElementById('qfWorkloadRemove').hidden=false;
    };
  }
  document.getElementById('qfWorkloadRemove').onclick=qfResetEvidence;
  document.getElementById('qfWorkloadError').textContent='';
  document.getElementById('qfWorkloadDialog').showModal();
}
async function qfSubmitWorkload(event){
  event.preventDefault();
  if(qfWorkloadBusy||!qfWorkloadBooking||!W?.id) return;
  const form=document.getElementById('qfWorkloadForm');

  const id=qfWorkloadBooking, uid=W.id;
  const extra=Number(document.getElementById('qfWorkloadExtra').value);
  const reason=document.getElementById('qfWorkloadReason').value.trim();
  if(!Number.isSafeInteger(extra)||extra<1||extra>100000||reason.length<10||reason.length>500){document.getElementById('qfWorkloadError').textContent='Enter a valid price and at least 10 characters of details.';return;}
  qfWorkloadBusy=true;
  const btn=document.getElementById('qfWorkloadSend');btn.disabled=true;btn.textContent='Please wait...';
  const controls=Array.from(form.querySelectorAll('button,input,textarea')).filter(el=>el!==btn&&!el.disabled);controls.forEach(el=>el.disabled=true);
  try{
    let evidencePath=null;
    const evidence=qfEvidenceFile;
    if(evidence){
      if(!['image/jpeg','image/png'].includes(evidence.type)||evidence.size>5242880){
        throw Error('Select a JPG or PNG photo of maximum 5 MB.');
      }
      const ext=evidence.type==='image/png'?'png':'jpg';
      evidencePath=uid+'/'+id+'/'+crypto.randomUUID()+'.'+ext;
      const uploaded=await sb.storage.from('qf-price-evidence').upload(evidencePath,evidence,{contentType:evidence.type,upsert:false});
      if(uploaded.error) throw uploaded.error;
    }
    const {data:revision,error}=await sb.rpc('qf_propose_price_adjustment',{p_booking_id:id,p_breakdown:qfQbRead('fp'),p_reason:reason,p_evidence_path:evidencePath});
    if(error) throw error;
    if(W?.id===uid){document.getElementById('qfWorkloadDialog').close();showToast(revision?.state==='approved'?'Price updated successfully. No customer approval required.':'Price increase sent for customer approval.');await loadBookings();}
  }catch(e){document.getElementById('qfWorkloadError').textContent=e.message||'Could not submit revision.';}
  finally{qfWorkloadBusy=false;btn.disabled=false;btn.textContent='Submit Adjustment';controls.forEach(el=>el.disabled=false);}
}
async function qfWithdrawWorkload(id,revision){
  if(qfWorkloadBusy||!W?.id) return;
  qfWorkloadBusy=true;const uid=W.id;
  try{
    if(!await showConfirm('Withdraw the proposed revision? The original price remains unchanged.',{title:'Withdraw revision',okText:'Withdraw'})) return;
    if(W?.id!==uid) return;
    const {error}=await sb.rpc('qf_workload_revision',{p_booking_id:id,p_action:'withdraw',p_revision_id:revision});
    if(error) throw error;
    if(W?.id===uid) await loadBookings();
  }catch(e){showToast(e.message||'Unable to withdraw revision.');}
  finally{qfWorkloadBusy=false;}
}

function renderJobCard(b){
  const cardCls = b.status===CONSTANTS.BOOKING_STATUS.ACCEPTED ? 'accepted'
                : b.status===CONSTANTS.BOOKING_STATUS.COMPLETED ? 'completed-card'
                : (b.status===CONSTANTS.BOOKING_STATUS.REJECTED||b.status===CONSTANTS.BOOKING_STATUS.CANCELLED) ? 'cancelled-card'
                : (b.is_emergency ? 'urgent' : '');

  const customerCallBtn = (b.status===CONSTANTS.BOOKING_STATUS.ACCEPTED && b.customer_phone)
    ? `<a href="tel:${escHtml(b.customer_phone)}" class="jbtn jbtn-call">📞 Call Customer</a>`
    : '';

  let actions='';
  if([CONSTANTS.BOOKING_STATUS.PENDING,CONSTANTS.BOOKING_STATUS.CONFIRMED,CONSTANTS.BOOKING_STATUS.SCHEDULED].includes(b.status)){
    actions=`
      <div class="job-acts">
        <button class="jbtn jbtn-accept" onclick="promptAccept(${escHtml(JSON.stringify(b.id))})">✅ Accept</button>
        <button class="jbtn jbtn-reject" onclick="promptReject(${escHtml(JSON.stringify(b.id))})">✖ Reject</button>
      </div>`;
  } else if(b.status===CONSTANTS.BOOKING_STATUS.ACCEPTED){
    actions=`
      <div class="job-acts">
        <button class="jbtn jbtn-arrive" onclick="markArrived(${escHtml(JSON.stringify(b.id))})">📍 Mark Arrived</button>
        ${customerCallBtn}
        <button class="jbtn jbtn-reject" onclick="promptCancelAccepted(${escHtml(JSON.stringify(b.id))})">✖ Cancel Booking</button>
      </div>`;
  } else if(b.status===CONSTANTS.BOOKING_STATUS.ARRIVED){
    /* Arrival OTP already verified (arrival_otp is null in DB at this point).
       Only Completion OTP remains. */
    actions=`
      <div class="job-acts">
        ${b.workload_revision?.state==='pending'?'<span>Waiting for customer approval.</span>':qfPayPending(b)?'<span>Waiting for customer payment.</span>':`<button class="jbtn jbtn-complete" onclick="openOtpModal('completion',${escHtml(JSON.stringify(b.id))})">✅ Verify Completion OTP</button>`}
        ${!b.qf_paid_at?`<button class="jbtn jbtn-reject" onclick="promptCancelAccepted(${escHtml(JSON.stringify(b.id))})">Cancel Booking</button>`:''}
      </div>`;
  }

  const otpRow = '';

  /* Phase 4.1: Track Customer — only for Accepted jobs, placed below
     the action buttons. Uses the same trk-* markup/classes as
     index.html's Track Worker panel; content is built lazily by
     toggleTrackCustomer() the first time it's opened. */
  const trackCustomerHtml = b.status===CONSTANTS.BOOKING_STATUS.ACCEPTED ? `

         <button class="trk-toggle" id="trkc-btn-${escHtml(b.id)}" onclick="toggleTrackCustomer(${escHtml(JSON.stringify(b.id))})">📍 Track Customer <span class="trk-arr">▼</span></button>
        <div class="trk-wrap" id="trkc-wrap-${escHtml(b.id)}">
          <div class="trk-body">
            <div class="trk-map" id="trkc-slot-${escHtml(b.id)}"></div>
            <div class="trk-meta" id="trkc-meta-${escHtml(b.id)}"><span class="trk-dot"></span><span id="trkc-eta-${escHtml(b.id)}">Waiting for your location...</span></div>
            <div id="trkc-building-${escHtml(b.id)}" class="trk-building"></div>
            <div class="trk-dir" id="trkc-dir-${escHtml(b.id)}"></div>
            <div class="trk-eta-panel" id="trkc-etapanel-${escHtml(b.id)}">
              <span>🚗 Distance to Customer<br><b id="trkc-dist-${escHtml(b.id)}">--</b></span>
              <span>⏱ ETA<br><b id="trkc-time-${escHtml(b.id)}">--</b></span>
            </div>
          </div>
        </div>` : '';

  return `<div class="job-card ${cardCls}" id="jcard-${escHtml(b.id)}">
    <div class="job-top">
      <div class="job-left">
        <div class="job-ico ${b.is_emergency?'urg':''}">${b.is_emergency?'🚨':'🔧'}</div>
        <div class="job-info">
          <div class="job-name">${escHtml(b.service||'Service')}${b.quantity>1?' × '+Number(b.quantity):''} ${b.job_size==='small'?'<span class="badge bdg-size">Small job</span>':b.job_size==='large'?'<span class="badge bdg-size">Large job</span>':''} ${b.is_emergency?'<span class="badge bdg-emerg">🚨 Emergency</span>':''}</div>
          <div class="job-meta">${statusBadge(b.status)}</div>
          ${b.address?`<div class="job-addr">📍 ${escHtml(b.address)}</div>`:''}
          ${b.notes?`<div class="job-notes">"${escHtml(b.notes)}"</div>`:''}
          ${otpRow}
        </div>
      </div>
      <div>
        <div class="job-price">₹${escHtml(Number(b.qf_pricing_version)===2?(["Cancelled","Rejected"].includes(b.status)?0:b.worker_earning??0):b.price??0)}</div>

      </div>
    </div>
    ${qfWorkerWorkloadPanel(b)}${actions}${trackCustomerHtml}
  </div>`;
}

/* ════════════════════════════════════════════════════════════
   ACCEPT
   ════════════════════════════════════════════════════════════ */
function promptAccept(id){
  pendAcceptId=id;
  const b=availableJobs.find(x=>String(x.id)===String(id));
  if(!b)return;
  document.getElementById('acceptModalDesc').innerHTML=
    `<strong>${escHtml(b.service_name||'Service')}</strong>${b.address?`<br/>📍 ${escHtml(b.address)}`:''}`;
  document.getElementById('acceptModal').classList.add('on');
}
async function confirmAccept(){
  closeModal('acceptModal');
  if(!pendAcceptId)return;
  const id=pendAcceptId; pendAcceptId=null;

  /* Phase 6.6: no client-side pre-check is possible or needed anymore.
     A raw SELECT on an unassigned booking is blocked by RLS for this
     worker (no policy grants read on worker_id IS NULL rows), so the
     old "fetch latest status first" step could never actually run.
     accept_booking()'s own atomic
     "WHERE worker_id IS NULL AND status='Pending'" UPDATE IS the
     concurrency check — if another worker claimed it a moment
     earlier, this call itself returns success:false below. This is
     the FCFS enforcement point, at the database level, not here. */
  const {data:result,error}=await sb.rpc('accept_booking',{
    p_booking_id:String(id)
  });

  if(error){
    window.QFSound?.feedback('error');
    console.error('confirmAccept:',error);
    showToast('⚠️ Could not accept job: '+error.message);
    return;
  }

  if(!result?.success){
    const message=result?.error || 'Unable to accept this booking.';
    window.QFSound?.feedback('error');
    console.error('confirmAccept:',message);
    showToast('⚠️ '+message);
    await loadBookings();
    return;
  }

  /* Normal workers go offline while handling a booking.
     Emergency commitment remains unchanged. */
  await setWorkerAvailability(false);

  window.QFSound?.feedback('success');
  showToast('✅ Job accepted successfully!');
  await loadBookings();
  syncGPS(id); /* push current coords to this booking immediately */
  switchTab('accepted',document.querySelector('.tab[data-tab="accepted"]'));
}

/* ════════════════════════════════════════════════════════════
   REJECT
   ════════════════════════════════════════════════════════════ */
function promptReject(id){
  pendRejectId=id;
  document.getElementById('rejectModal').classList.add('on');
}
async function confirmReject(){
  closeModal('rejectModal');
  if(!pendRejectId)return;
  const id=pendRejectId; pendRejectId=null;

  /* Phase 6.6: this job was never assigned to this worker — it is a
     broadcast job every eligible worker can still see and accept.
     "Reject" here can only mean "stop showing this to me locally";
     it must NEVER write Rejected to the shared row, or every other
     worker would lose the job too. A raw UPDATE on a worker_id
     IS NULL row is blocked by RLS regardless. */
  _dismissedJobIds.add(String(id));
  availableJobs=availableJobs.filter(b=>String(b.id)!==String(id));
  updateTabCounts();
  renderJobs();
  showToast('Job hidden from your list.');
}

/* ════════════════════════════════════════════════════════════
   CANCEL (Accepted bookings only). Pending jobs use Reject
   above; this path is strictly for a booking the worker has
   already accepted. Penalty accounting (cancelled_jobs count,
   reliability score reduction) is assumed to happen in SQL when
   status becomes 'Cancelled', same as it does for customer-side
   cancellation — verify this string matches what that path writes.
   ════════════════════════════════════════════════════════════ */
function promptCancelAccepted(id){
  pendCancelAcceptedId=id;
  document.getElementById('cancelAcceptedModal').classList.add('on');
}
async function confirmCancelAccepted(){
  closeModal('cancelAcceptedModal');

  if(!pendCancelAcceptedId)return;

  const id=pendCancelAcceptedId;
  pendCancelAcceptedId=null;

  try {
    const {data,error}=await sb.rpc('cancel_accepted_booking',{
      p_booking_id:String(id)
    });

    if(error || !data?.success){
      showToast('⚠️ '+(data?.error || 'Could not cancel job.'));
      await loadBookings();
      return;
    }

    showToast('Booking cancelled.');
    _destroyCustomerTrackMap(id);
    await loadBookings();

  } catch(error){
    console.error('confirmCancelAccepted:',error);
    showToast('⚠️ Could not cancel job. Please try again.');
  }
}

/* ════════════════════════════════════════════════════════════
   MARK ARRIVED (worker physically reaches location —
   precedes Arrival OTP verification)
   ════════════════════════════════════════════════════════════ */
async function markArrived(id){
  /* Per the booking lifecycle, "Arrived" status is only confirmed once the
     Arrival OTP is verified — see openOtpModal/submitArrivalOtp. This
     button simply opens that verification step. */
  openOtpModal('arrival',id);
}

/* ════════════════════════════════════════════════════════════
   OTP VERIFICATION
   ════════════════════════════════════════════════════════════ */
function openOtpModal(mode,id){
  pendOtpId=id;
  if(mode==='arrival'){
    document.getElementById('arrivalOtpInput').value='';
    document.getElementById('arrivalPhotoInput').value='';
    qfResetWorkerVideo('arrival');
    _photoCardRender('arrival');
    document.getElementById('arrivalOtpModal').classList.add('on');
  }else{
    document.getElementById('completionOtpInput').value='';
    document.getElementById('completionPhotoInput').value='';
    qfResetWorkerVideo('completion');
    _photoCardRender('completion');
    document.getElementById('completionOtpModal').classList.add('on');
  }
}

/* Before / after photo card: show a preview and a clear "added" state once
   a file is chosen, and go back to the empty state each time a modal opens.
   kind is 'arrival' (before photo) or 'completion' (after photo). */
function _photoCardRender(kind){
  const input=document.getElementById(kind+'PhotoInput');
  const drop=document.getElementById(kind+'PhotoDrop');
  const thumb=document.getElementById(kind+'PhotoThumb');
  const main=document.getElementById(kind+'PhotoMain');
  const sub=document.getElementById(kind+'PhotoSub');
  if(!input||!drop||!thumb||!main||!sub) return;

  if(thumb.dataset.url){
    URL.revokeObjectURL(thumb.dataset.url);
    thumb.dataset.url='';
  }

  const file=input.files&&input.files[0];
  if(file){
    const url=URL.createObjectURL(file);
    thumb.dataset.url=url;
    thumb.src=url;
    thumb.hidden=false;
    drop.classList.add('has-file');
    main.textContent='✓ Photo added';
    sub.textContent='Tap to change';
  }else{
    thumb.removeAttribute('src');
    thumb.hidden=true;
    drop.classList.remove('has-file');
    main.textContent=main.dataset.default;
    sub.textContent=sub.dataset.default;
  }
}

['arrival','completion'].forEach(kind=>{
  const input=document.getElementById(kind+'PhotoInput');
  if(input){
    input.addEventListener('change',()=>{
      const file=input.files[0];

      if(file){
        const validationError=validateWorkerImage(file);

        if(validationError){
          input.value='';
          _photoCardRender(kind);
          showToast('⚠️ '+validationError);
          return;
        }
      }

      _photoCardRender(kind);
    });
  }
});

async function submitArrivalOtp() {
  const entered = document.getElementById('arrivalOtpInput').value.trim();

  if (!entered) {
    showToast('⚠️ Please enter OTP');
    return;
  }

  const b = bookings.find(x => String(x.id) === String(pendOtpId));
  if (!b) {
    showToast('⚠️ Booking not found');
    return;
  }

  /* Phase 6.4 — OTP verification now happens entirely server-side via
     RPC. The RPC performs the compare AND the status/OTP update itself
     (SECURITY DEFINER) — the client never writes to bookings directly
     for this step anymore. The old unconditional .update() block that
     used to run regardless of RPC outcome has been removed; it was
     re-applying the write even when the RPC correctly rejected a bad
     OTP, defeating the fix. */
  qfTick('wait');
  const { data: result, error: rpcErr } = await sb.rpc('verify_arrival_otp', {
    p_booking_id: b.id,
    p_entered_otp: entered
  });

  if (rpcErr || !result?.success) {
    showToast('❌ ' + (result?.error || rpcErr?.message || 'Incorrect Arrival OTP'));
    if(rpcErr) window.QFSound?.feedback('error');
    qfTick('fail');
    return;
  }

  closeModal('arrivalOtpModal');
  const arrivalVideo=document.getElementById('arrivalVideoInput')?.files[0];
  qfTick('','Arrival confirmed');
  showToast('✅ Arrival confirmed!');

  /* Optional arrival photo — uploaded after OTP success so a failed
     upload never blocks the actual status transition. */
  const arrivalPhotoInput = document.getElementById('arrivalPhotoInput');
  const arrivalFile = arrivalPhotoInput?.files[0];

  if(arrivalFile){
    const validationError=validateWorkerImage(arrivalFile);

    if(validationError){
      showToast('⚠️ '+validationError);
    }else{
      try{
        const compressedArrival = await compressImageFile(arrivalFile);
        const ext = compressedArrival.name.split('.').pop().toLowerCase();
        const fileName = `arrival_${b.id}_${Date.now()}.${ext}`;

        const {error: upErr} = await sb.storage
          .from('booking-photos')
          .upload(fileName, compressedArrival);

        if(upErr) throw upErr;

        const {data: pub} = sb.storage
          .from('booking-photos')
          .getPublicUrl(fileName);

        const {error: updateErr}=await sb.from('bookings')
          .update({arrival_photo_url: pub.publicUrl})
          .eq('id', b.id);

        if(updateErr) throw updateErr;

      }catch(e){
        console.error('arrival photo upload:', e);
        showToast('⚠️ Arrival confirmed, but photo upload failed.');
      }
    }

    arrivalPhotoInput.value = '';
  }

  /* Phase 4.1, requirement 5: worker has reached the customer —
     tear down the Track Customer map for this booking now. */
  _destroyCustomerTrackMap(b.id);

  await qfUploadWorkerVideo(b.id,'arrival',arrivalVideo);

  await loadBookings();
  switchTab('arrived', document.querySelector('.tab[data-tab="arrived"]'));
}

async function submitCompletionOtp(){
  const input = document.getElementById('completionOtpInput');
  const entered = input.value.trim();

  if (!entered) {
    showToast('⚠️ Enter OTP');
    return;
  }

  if (!pendOtpId) {
    showToast('⚠️ No booking selected');
    return;
  }

  const b = bookings.find(x => String(x.id) === String(pendOtpId));
  if (!b) {
    showToast('⚠️ Booking not found');
    return;
  }

  /* Phase 6.4 — verified and written entirely server-side via RPC,
     same pattern as arrival. No more client-side compare or direct
     .update() call. */
  qfTick('wait');
  const { data: result, error: rpcErr } = await sb.rpc('verify_completion_otp', {
    p_booking_id: b.id,
    p_entered_otp: entered
  });

  if (rpcErr || !result?.success) {
    if(rpcErr) window.QFSound?.feedback('error');
    qfTick('fail');
    showToast('❌ ' + (result?.error || rpcErr?.message || 'Incorrect Completion OTP'));
    return;
  }

  if (false) {
    console.error('submitCompletionOtp:', error.message);
    showToast('⚠️ Could not verify completion: ' + error.message);
    return;
  }

  closeModal('completionOtpModal');
  const completionVideo=document.getElementById('completionVideoInput')?.files[0];
  input.value = '';
  qfTick();

  /* Optional completion photo — same pattern as arrival, uploaded
     after the status transition already succeeded. */
  const completionPhotoInput = document.getElementById('completionPhotoInput');
  const completionFile = completionPhotoInput?.files[0];

  if(completionFile){
    const validationError=validateWorkerImage(completionFile);

    if(validationError){
      showToast('⚠️ '+validationError);
    }else{
      try{
        const compressedCompletion = await compressImageFile(completionFile);
        const ext = compressedCompletion.name.split('.').pop().toLowerCase();
        const fileName = `completion_${b.id}_${Date.now()}.${ext}`;

        const {error: upErr} = await sb.storage
          .from('booking-photos')
          .upload(fileName, compressedCompletion);

        if(upErr) throw upErr;

        const {data: pub} = sb.storage
          .from('booking-photos')
          .getPublicUrl(fileName);

        const {error: updateErr}=await sb.from('bookings')
          .update({completion_photo_url: pub.publicUrl})
          .eq('id', b.id);

        if(updateErr) throw updateErr;

      }catch(e){
        console.error('completion photo upload:', e);
        showToast('⚠️ Job completed, but photo upload failed.');
      }
    }

    completionPhotoInput.value = '';
  }

  /* Restore normal availability without overriding
     emergency shift preferences. */
  await setWorkerAvailability(true);

  await qfUploadWorkerVideo(b.id,'completion',completionVideo);

  window.QFSound?.feedback('success');
  showToast('🏁 Job completed successfully!');
  await loadBookings();
  switchTab('completed', document.querySelector('.tab[data-tab="completed"]'));
}

/* ════════════════════════════════════════════════════════════
   AVAILABILITY / EMERGENCY TOGGLES
   ════════════════════════════════════════════════════════════ */
let _availabilityUpdating = false;
let _availabilityRevision = 0;

async function updateWorkerShiftAvailability(
  emergency,
  online,
  notify = true
){
  if(!W?.id || _availabilityUpdating) return false;

  const workerId = W.id;

  _availabilityUpdating = true;
  _availabilityRevision++;

  document.getElementById('availToggle').disabled = true;
  document.getElementById('emergToggle').disabled = true;

  try{
    if(emergency !== isWorkerEmergencyHours()){
      throw new Error('This toggle is locked during the current shift.');
    }

    if(online){
      const locationReady = await _prepareOnlineGPS();

      if(!locationReady) return false;
    }

    if(W?.id !== workerId) return false;

    const {data,error} = await sb.rpc(
      'set_worker_availability',
      {
        p_emergency: emergency,
        p_online: online
      }
    );

    if(error) throw error;

    if(!data?.success){
      throw new Error(data?.error || 'Availability update failed');
    }

    if(W?.id !== workerId) return false;

    W.is_available = Boolean(data.is_available);
    W.emergency_online = Boolean(data.emergency_online);
    W.emergency_available = Boolean(data.emergency_available);
    W.availability_shift_start = data.availability_shift_start;

    sessionStorage.setItem('qf_user',JSON.stringify(W));

    syncGPS();

    if(isWorkerEffectivelyAvailable()){
      startWorkerQuotationRealtime();
    }else{
      stopWorkerQuotationRealtime();
    }

    if(notify){
      window.QFSound?.availability(emergency ? W.emergency_online : W.is_available);
      showToast(emergency
        ? (online
          ? 'Emergency availability ON'
          : 'Emergency availability OFF')
        : (online
          ? '🟢 You are now Online'
          : '⚪ You are now Offline')
      );
    }

    await loadQuotationRequests();

    return true;

  }catch(error){
    console.error('updateWorkerShiftAvailability:',error);

    showToast(
      '⚠️ '+(error.message || 'Could not update availability.')
    );

    return false;

  }finally{
    _availabilityRevision++;
    _availabilityUpdating = false;

    if(W?.id === workerId){
      renderProfile();
      syncGPS();
    }
  }
}

async function toggleAvailability(){
  const toggle = document.getElementById('availToggle');

  if(!toggle || !W?.id || _availabilityUpdating) return;

  await updateWorkerShiftAvailability(
    false,
    toggle.checked
  );
}

/* Shared helper — sets availability programmatically (accept→offline, complete→online).
   Reuses the exact same Supabase write + local state + UI path as toggleAvailability,
   so the toggle, status badge, offline banner and sessionStorage all update identically. */
async function setWorkerAvailability(online){
  if(!W?.id) return false;

  const emergencyHours = isWorkerEmergencyHours();

  if(emergencyHours){
    syncGPS();
    return true;
  }

  return await updateWorkerShiftAvailability(
    false,
    online,
    false
  );
}

async function toggleEmergency(){
  const toggle = document.getElementById('emergToggle');

  if(!toggle || !W?.id || _availabilityUpdating) return;

  if(W.emergency_revoked === true){
    toggle.checked = false;
    toggle.disabled = true;

    showToast('Emergency eligibility has been revoked');
    return;
  }

  await updateWorkerShiftAvailability(
    true,
    toggle.checked
  );
}

/* ════════════════════════════════════════════════════════════
   MISC
   ════════════════════════════════════════════════════════════ */

/* ── ACHIEVEMENTS ──────────────────────────────────────────── */
function renderAchievements(){
  if(!Stats) return;
  const unlockedIds=new Set(UnlockedAchievements.map(r=>r.achievement_id));

  function card(a){
    const unlocked=unlockedIds.has(a.id);
    const [current,target]=a.progress(Stats);
    const fill=Math.max(0,Math.min(100,Math.round((Number(current)/Number(target))*100)));
    const gateOk=Stats.completed_jobs>=a.gate;
    return `<div class="ach-card${unlocked?' unlocked':''}">
      <div class="ach-ico">${a.icon}</div>
      <div class="ach-body">
        <div class="ach-title">${a.name}</div>
        <div class="ach-desc">${a.desc}</div>
        <div class="ach-prog-row">
          <span class="ach-prog-label">Progress</span>
          <span class="ach-prog-val">${Math.min(current,target)} / ${target}</span>
        </div>
        <div class="ach-bar-track"><div class="ach-bar-fill" data-fill="${unlocked?100:fill}"></div></div>
        <div class="ach-badge">${unlocked?'✅ Unlocked':(gateOk?'🔒 Locked':`🔒 Needs ${a.gate}+ completed jobs`)}</div>
      </div>
    </div>`;
  }

  function section(title,items){
    return `<div class="ach-section">
      <div class="ach-section-title">${title}</div>
      ${items.map(card).join('')}
    </div>`;
  }

  const catTitles={Jobs:'🔨 Jobs',Rating:'⭐ Rating',Reliability:'🛡 Reliability',Activity:'⚡ Activity','Professional Score':'🏅 Professional Score'};
  const html = Object.keys(catTitles).map(c=>section(catTitles[c], ACHIEVEMENTS.filter(a=>a.category===c))).join('')
    + `<div class="ach-section"><div class="ach-section-title">🚨 Emergency</div><div class="ach-coming">🚧 Emergency achievements — Coming Soon</div></div>`;

  const body=document.getElementById('achievementsBody');
  body.innerHTML=html;

  requestAnimationFrame(()=>{
    body.querySelectorAll('.ach-bar-fill').forEach(el=>{
      el.style.width=(el.dataset.fill||0)+'%';
    });
  });
}

function openAchievements(){
  renderAchievements();
  document.getElementById('achievementsModal').classList.add('on');
}

/* closeModal and getIST now come from js/common/utils.js, loaded before this file. */
let _lastWorkerEmergencyHours = null;

function tickClock(){
  const d=getIST(), h=d.getHours(), m=d.getMinutes(), s=d.getSeconds();
  const str=`${String(h%12||12).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')} ${h<12?'AM':'PM'}`;
  document.getElementById('istTime').textContent=str;

  const emergencyHours = isWorkerEmergencyHours();

  if(_lastWorkerEmergencyHours===null){
    _lastWorkerEmergencyHours = emergencyHours;
    return;
  }

  if(_lastWorkerEmergencyHours!==emergencyHours){
    _lastWorkerEmergencyHours = emergencyHours;

    if(W?.id){
      renderProfile();
      syncGPS();

      void loadBookings();
    }
  }
}
/* showToast now comes from js/common/toast.js, loaded before this file. */

let qfLogoutInProgress=false;

async function logout(){
  if(qfLogoutInProgress) return;
  qfLogoutInProgress=true;

  try{
    const confirmed=await showConfirm(
      'Are you sure you want to log out?',
      {
        title:'Confirm Logout',
        okText:'Logout',
        cancelText:'Cancel',
        icon:'help'
      }
    );

    if(!confirmed) return;

    await qfPerformConfirmedLogout();
  }finally{
    qfLogoutInProgress=false;
  }
}

async function qfPerformConfirmedLogout(){
  try{
    const {error} = await sb.rpc(
      'record_worker_session_activity',
      {p_event_type:'logout'}
    );

    if(error) throw error;

  }catch(e){
    console.warn('Worker logout activity recording failed:',e);
  }

  _gpsShuttingDown = true;
  _stopGPS();

  stopWorkerNegotiationSounds();
  stopWorkerQuotationRealtime();

  await sb.auth.signOut();
  sessionStorage.removeItem('qf_user');
  sessionStorage.removeItem('qf_role');
  sessionStorage.removeItem('qf_bookings_cache');
  window.location.replace('/auth.html?role=worker&form=login');
}

/* Forces a banned worker out of an active session — used by both the
   realtime channel above and the poll fallback in loadBookings(). */
async function _forceBanLogout(bannedUntil){
  _gpsShuttingDown = true;
  _stopGPS();

  const until=new Date(bannedUntil).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'});
  try{ await sb.auth.signOut(); }catch(e){ console.error('_forceBanLogout signOut:',e); }
  sessionStorage.removeItem('qf_user');
  sessionStorage.removeItem('qf_role');
  sessionStorage.removeItem('qf_bookings_cache');

  document.getElementById('banLogoutMsg').textContent =
    `Your account has been suspended until ${until}. You have been logged out.`;
  _replayBanCrossAnimation();
  document.getElementById('banLogoutModal').classList.add('on');
  /* Redirect happens only when the worker acknowledges the modal via
     _confirmBanLogoutRedirect() below — not immediately, so they can
     actually read the message before being sent to the login page. */
}

/* Re-triggers the cross-draw CSS animation each time this modal is
   shown, same technique as the admin side's tick animation — cloning
   the SVG forces the browser to treat it as a fresh element. */
function _replayBanCrossAnimation(){
  const wrap = document.querySelector('.ban-cross-wrap');
  if(!wrap) return;
  const oldSvg = wrap.querySelector('.ban-cross-svg');
  if(!oldSvg) return;
  const newSvg = oldSvg.cloneNode(true);
  wrap.replaceChild(newSvg, oldSvg);
}

function _confirmBanLogoutRedirect(){
  window.location.href='/auth.html?role=worker';
}

/* ════════════════════════════════════════════════════════════
   EARNINGS DASHBOARD
   Calculates today / this-week / this-month from completed bookings.
   Uses booking.completed_at (ISO string) and booking.worker_earning.
   ════════════════════════════════════════════════════════════ */
function renderEarnings(){
  const ist=getIST();
  const todayStr=ist.toISOString().split('T')[0];

  /* Week start = most recent Monday in IST */
  const dow=ist.getDay()===0?6:ist.getDay()-1; /* 0=Mon…6=Sun */
  const weekStart=new Date(ist);
  weekStart.setDate(ist.getDate()-dow);
  weekStart.setHours(0,0,0,0);

  /* Month start */
  const monthStart=new Date(ist.getFullYear(),ist.getMonth(),1);

  let eToday=0,eWeek=0,eMonth=0;
  bookings.forEach(b=>{
    const visit=Number(b.workload_revision?.visit_charge)||0;
    if(b.status!==CONSTANTS.BOOKING_STATUS.COMPLETED&&!visit)return;
    const earn=visit||Number(b.worker_earning)||0;
    const ts=(visit&&b.workload_revision.resolved_at)||b.completed_at||b.created_at;
    if(!ts)return;
    const d=new Date(ts);
    if(d>=monthStart)eMonth+=earn;
    if(d>=weekStart)eWeek+=earn;
    if(d.toISOString().split('T')[0]===todayStr)eToday+=earn;
  });

  document.getElementById('earnToday').textContent ='₹'+eToday.toLocaleString('en-IN');
  document.getElementById('earnWeek').textContent  ='₹'+eWeek.toLocaleString('en-IN');
  document.getElementById('earnMonth').textContent ='₹'+eMonth.toLocaleString('en-IN');
}

/* ════════════════════════════════════════════════════════════
   ACCEPTANCE RATE
   accepted_jobs and cancelled_jobs come from workers table.
   Rejected bookings also counted from live bookings array.
   acceptance_rate = accepted / (accepted + rejected_total)
   ════════════════════════════════════════════════════════════ */
function renderAcceptanceRate(){
  const accepted = bookings.filter(b =>
    [CONSTANTS.BOOKING_STATUS.ACCEPTED,CONSTANTS.BOOKING_STATUS.ARRIVED,CONSTANTS.BOOKING_STATUS.COMPLETED].includes(b.status)
  ).length;

  const rejected = bookings.filter(b =>
    b.status === CONSTANTS.BOOKING_STATUS.REJECTED || b.w_status === CONSTANTS.BOOKING_STATUS.REJECTED
  ).length;

  const total = accepted + rejected;
  const rate =
    total > 0
      ? Math.round((accepted / total) * 100)
      : 0;

  document.getElementById('arAccepted').textContent = accepted;
  document.getElementById('arRejected').textContent = rejected;
  document.getElementById('arRate').textContent =
    total > 0 ? rate + '%' : 'N/A';
}

/* ════════════════════════════════════════════════════════════
   WORKER RANK
   Derived from worker_score (existing column):
   ≥ 80 → Gold, ≥ 50 → Silver, > 0 → Bronze, null/0 → Unranked
   ════════════════════════════════════════════════════════════ */
function renderWorkerRank(){
  const el=document.getElementById('workerRankBadge');
  const qualified = (Stats?.accepted_jobs ?? 0) >= CONFIG.RELIABILITY_MIN_ACCEPTED_JOBS;
  const score = qualified ? (Stats?.worker_score ?? 0) : 0;

  el.className='rank-badge';
  if(score===0){
    el.classList.add('rank-new');
    el.textContent='— Unranked';
  } else if(score>=80){
    el.classList.add('rank-gold');
    el.textContent='🥇 Gold Professional';
  } else if(score>=50){
    el.classList.add('rank-silver');
    el.textContent='🥈 Silver Professional';
  } else {
    el.classList.add('rank-bronze');
    el.textContent='🥉 Bronze Professional';
  }
}

/* ════════════════════════════════════════════════════════════
   RELIABILITY STATUS PILL
   90–100 → Excellent, 70–89 → Good, <70 → Needs Improvement
   ════════════════════════════════════════════════════════════ */
function renderCancellationWarning(cancelledJobs){
  const el=document.getElementById('cancelWarnBanner');
  if(!el) return;
  if(!cancelledJobs || cancelledJobs<=0){
    el.style.display='none';
    el.textContent='';
    return;
  }
  el.style.display='flex';
  if(cancelledJobs>3){
    el.className='cancel-warn-banner cancel-warn-severe';
    el.textContent='🚫 Too many cancellations may affect future bookings.';
  } else {
    el.className='cancel-warn-banner cancel-warn-mild';
    el.textContent='⚠ Frequent cancellations reduce your reliability score.';
  }
}

function renderReliabilityPill(){
  const el=document.getElementById('reliabilityPill');
  const rel=Stats?.reliability_score!=null?Number(Stats.reliability_score):null;
  const qualified=(Stats?.accepted_jobs??0)>=CONFIG.RELIABILITY_MIN_ACCEPTED_JOBS;
  el.className='rel-pill';
  if(rel===null){el.textContent='Reliability: —';el.classList.add('rel-needs');return;}
  if(!qualified){el.textContent='✦ New Professional';el.classList.add('rel-new');return;}
  if(rel>=90){el.classList.add('rel-excellent');el.textContent='🟢 Excellent Reliability';}
  else if(rel>=70){el.classList.add('rel-good');el.textContent='🟡 Good Reliability';}
  else{el.classList.add('rel-needs');el.textContent='🔴 Needs Improvement';}
}

/* ════════════════════════════════════════════════════════════
   BOOKING TIMELINE
   Shows upcoming bookings (Pending, Accepted, Arrived) grouped
   by IST date. Uses booking.created_at as the date reference
   since bookings don't have a separate scheduled_date column in
   the current schema — only created_at, accepted_at, completed_at.
   Orders ascending so next jobs appear at top.
   ════════════════════════════════════════════════════════════ */
function renderTimeline(){
  const wrap=document.getElementById('bookingTimeline');
  const activeStatuses=[CONSTANTS.BOOKING_STATUS.PENDING,CONSTANTS.BOOKING_STATUS.CONFIRMED,CONSTANTS.BOOKING_STATUS.SCHEDULED,CONSTANTS.BOOKING_STATUS.ACCEPTED,CONSTANTS.BOOKING_STATUS.ARRIVED];
  const upcoming=bookings
    .filter(b=>activeStatuses.includes(b.status))
    .slice() /* don't mutate global */
    .sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));

  if(!upcoming.length){
    wrap.innerHTML='<div class="tl-empty">No upcoming bookings</div>';
    return;
  }

  const ist=getIST();
  const todayStr=ist.toISOString().split('T')[0];
  const tomorrowStr=(()=>{const t=new Date(ist);t.setDate(t.getDate()+1);return t.toISOString().split('T')[0];})();

  /* Group by date string */
  const groups={};
  upcoming.forEach(b=>{
    const ds=(b.created_at||'').split('T')[0]||'Unknown';
    if(!groups[ds])groups[ds]=[];
    groups[ds].push(b);
  });

  let html='';
  Object.keys(groups).sort().forEach(ds=>{
    const lbl=ds===todayStr?'📅 Today':ds===tomorrowStr?'📅 Tomorrow':`📅 ${ds}`;
    html+=`<div class="tl-day-lbl">${escHtml(lbl)}</div>`;
    groups[ds].forEach(b=>{
      const name=escHtml(b.service_name||b.service||'Service');
      html+=`<div class="tl-item">
        <div class="tl-dot"></div>
        <div>
          <div class="tl-name">${name}</div>
          <div class="tl-meta">${escHtml(b.address||'No address')} · <span class="tl-status">${escHtml(b.status)}</span></div>
        </div>
      </div>`;
    });
  });

  wrap.innerHTML=html;
}

/* ── Patch renderProfile to also call the new renderers ── */
const _origRenderProfile=renderProfile;
renderProfile=function(){
  _origRenderProfile();
  renderWorkerRank();
  renderReliabilityPill();
};

/* ── LIVE GPS PUBLISHING ──────────────────────────────────────
   Track current worker location while online or assigned to
   an active booking. Registered location remains unchanged.
   Use one watcher and throttled current-location publishing. */

let _gpsWatchId = null;
let _gpsActive = false;
let _gpsRetryTimer = null;
let _gpsHeartbeatTimer = null;
let _gpsGeneration = 0;
let _gpsPublishing = false;
let _gpsLastPublishedAt = 0;
let _gpsLastBookingPublishedAt = 0;
let _gpsLastFix = null;
let _gpsLastWarningAt = 0;
let _gpsPermissionDenied = false;
let _gpsShuttingDown = false;
let _gpsFixPending = false;
let _gpsFixPendingSince = 0;
let _gpsFixSeq = 0;
let _gpsPublishSeq = 0;
let _gpsPublishingSince = 0;
let _gpsQueuedPublish = null;
let _gpsPublishFailures = 0;
let _gpsNextAttemptAt = 0;

const GPS_PUBLISH_INTERVAL_MS = 15000;
const GPS_HEARTBEAT_INTERVAL_MS = 2000;
const GPS_BOOKING_PUBLISH_INTERVAL_MS = 3500;
/* The server stamps the location row with the publish time, so a fix older
   than this is never published (it would otherwise look fresh). */
const GPS_MAX_FIX_AGE_MS = 30000;
const GPS_HIGH_ACCURACY_TIMEOUT_MS = 7000;
const GPS_NETWORK_TIMEOUT_MS = 8000;
const GPS_FIX_PENDING_MAX_MS = 20000;
const GPS_PUBLISH_STUCK_MS = 25000;
const GPS_PUBLISH_BACKOFF_MAX_MS = 30000;

const GPS_ACTIVE_STATUSES = [
  CONSTANTS.BOOKING_STATUS.ACCEPTED,
  CONSTANTS.BOOKING_STATUS.WORKER_ON_WAY,
  CONSTANTS.BOOKING_STATUS.ARRIVED
];

function _getActiveBookingIds(){
  return (bookings || [])
    .filter(b => GPS_ACTIVE_STATUSES.includes(b.status))
    .map(b => b.id);
}

function _shouldTrackGPS(){
  return Boolean(
    !_gpsShuttingDown &&
    W?.id &&
    (
      isWorkerEffectivelyAvailable() ||
      _getActiveBookingIds().length > 0
    )
  );
}

function _warnGPS(message){
  const now = Date.now();

  if(
    _gpsLastWarningAt &&
    now - _gpsLastWarningAt < 60000
  ) return;

  _gpsLastWarningAt = now;
  showToast(message);
}

function _clearGPSRetry(){
  if(_gpsRetryTimer !== null){
    clearTimeout(_gpsRetryTimer);
    _gpsRetryTimer = null;
  }
}

function _clearGPSWatch(){
  if(_gpsWatchId !== null){
    navigator.geolocation.clearWatch(_gpsWatchId);
    _gpsWatchId = null;
  }
}

function _clearGPSHeartbeat(){
  if(_gpsHeartbeatTimer !== null){
    clearInterval(_gpsHeartbeatTimer);
    _gpsHeartbeatTimer = null;
  }
}

function _scheduleGPSRetry(
  delay = CONSTANTS.GPS_RETRY_DELAY_MS
){
  _clearGPSRetry();

  if(!_shouldTrackGPS() || _gpsPermissionDenied) return;

  _gpsRetryTimer = setTimeout(()=>{
    _gpsRetryTimer = null;

    if(_shouldTrackGPS()){
      _startGPS();
    }
  }, delay);
}

function _stopGPS(){
  _gpsGeneration++;
  _gpsActive = false;
  _gpsFixPending = false;
  _gpsFixPendingSince = 0;
  _gpsFixSeq++;
  _gpsPublishSeq++;
  _gpsPublishing = false;
  _gpsPublishingSince = 0;
  _gpsQueuedPublish = null;
  _gpsPublishFailures = 0;
  _gpsNextAttemptAt = 0;

  _clearGPSRetry();
  _clearGPSWatch();
  _clearGPSHeartbeat();

  _gpsLastFix = null;
  _gpsLastPublishedAt = 0;
  _gpsLastBookingPublishedAt = 0;
}

function _isValidGPSFix(pos){
  const lat = pos?.coords?.latitude;
  const lng = pos?.coords?.longitude;
  const timestamp = pos?.timestamp;
  const age = Date.now() - timestamp;

  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Number.isFinite(timestamp) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    age >= -5000 &&
    age <= GPS_MAX_FIX_AGE_MS
  );
}

/* True when a fresh fix should be requested and published now. */
function _gpsNeedsPublish(){
  const now = Date.now();

  if(now < _gpsNextAttemptAt) return false;

  return (
    !_gpsLastPublishedAt ||
    now - _gpsLastPublishedAt >= GPS_PUBLISH_INTERVAL_MS ||
    (_getActiveBookingIds().length > 0 &&
      now - _gpsLastBookingPublishedAt >= GPS_BOOKING_PUBLISH_INTERVAL_MS)
  );
}

/* A browser can leave a geolocation request unanswered (dismissed prompt,
   frozen tab) and a network call can hang. Never let either flag block
   GPS forever: release it and let a late callback be ignored. */
function _gpsReleaseStuckLocks(){
  const now = Date.now();

  if(
    _gpsFixPending &&
    now - _gpsFixPendingSince >= GPS_FIX_PENDING_MAX_MS
  ){
    _gpsFixSeq++;
    _gpsFixPending = false;
    _gpsFixPendingSince = 0;
  }

  if(
    _gpsPublishing &&
    now - _gpsPublishingSince >= GPS_PUBLISH_STUCK_MS
  ){
    _gpsPublishSeq++;
    _gpsPublishing = false;
    _gpsPublishingSince = 0;
  }
}

/* Exponential backoff (5s, 10s, 20s, 30s max) after a failed publish so a
   bad connection never causes a burst of Supabase calls. */
function _gpsRegisterPublishFailure(){
  _gpsPublishFailures = Math.min(_gpsPublishFailures + 1, 6);

  const delay = Math.min(
    5000 * 2 ** (_gpsPublishFailures - 1),
    GPS_PUBLISH_BACKOFF_MAX_MS
  );

  _gpsNextAttemptAt = Date.now() + delay;
}

function _getFreshPosition(highAccuracy, timeout){
  return new Promise((resolve, reject)=>{
    navigator.geolocation.getCurrentPosition(
      resolve,
      reject,
      {
        enableHighAccuracy: highAccuracy,
        maximumAge: 0,
        timeout
      }
    );
  });
}

/* Always a NEW fix (maximumAge: 0, never cached). Try high accuracy first;
   if the device cannot deliver it in time (indoors, weak GPS, desktop),
   fall back to a fresh network-based fix instead of publishing nothing.
   Permission denial is never retried. */
async function _getFreshFixWithFallback(){
  try{
    return await _getFreshPosition(
      true,
      GPS_HIGH_ACCURACY_TIMEOUT_MS
    );
  }catch(err){
    if(err?.code === 1) throw err;

    return await _getFreshPosition(
      false,
      GPS_NETWORK_TIMEOUT_MS
    );
  }
}

async function _publishGPS(
  pos,
  force = false,
  immediateBookingId = null
){
  if(!_shouldTrackGPS() || !_isValidGPSFix(pos)){
    return false;
  }

  // Update this worker's map directly from the freshest device GPS fix.
  if (_gpsLastFix && pos.timestamp < _gpsLastFix.timestamp) {
    pos = _gpsLastFix;
  }

  if (!_gpsLastFix || pos.timestamp > _gpsLastFix.timestamp) {
    _gpsLastFix = pos;
    updateCustomerTrackMaps(bookings);
  }

  _gpsReleaseStuckLocks();

  /* A publish is already in flight: queue this fix instead of dropping it. */
  if(_gpsPublishing){
    _gpsQueuedPublish = {
      pos,
      force: force || Boolean(_gpsQueuedPublish?.force),
      immediateBookingId:
        immediateBookingId ||
        _gpsQueuedPublish?.immediateBookingId ||
        null
    };

    return false;
  }

  const generation = _gpsGeneration;
  const workerId = W.id;
  const now = Date.now();

  const {latitude, longitude} = pos.coords;

  const publishCurrentLocation =
    force ||
    !_gpsLastPublishedAt ||
    now - _gpsLastPublishedAt >= GPS_PUBLISH_INTERVAL_MS;

  let activeIds = _getActiveBookingIds();

  if(immediateBookingId){
    activeIds = [...new Set([
      ...activeIds,
      immediateBookingId
    ])];
  }

  if (!force && !immediateBookingId && _gpsLastBookingPublishedAt &&
      now - _gpsLastBookingPublishedAt < GPS_BOOKING_PUBLISH_INTERVAL_MS) {
    activeIds = [];
  }

  if(!publishCurrentLocation && !activeIds.length){
    return true;
  }

  const token = ++_gpsPublishSeq;

  _gpsPublishing = true;
  _gpsPublishingSince = Date.now();

  try{
    let locationSaved = true;

    if(publishCurrentLocation){
      const {error} = await sb.rpc(
        'update_worker_location',
        {
          p_lat: latitude,
          p_lng: longitude
        }
      ).abortSignal(AbortSignal.timeout(10000));

      if(error){
        locationSaved = false;
        _gpsRegisterPublishFailure();

        console.warn(
          'Current GPS publish error:',
          error.message
        );

        _warnGPS(
          '⚠️ Could not update current location. Please check your connection.'
        );
      }else if(
        generation === _gpsGeneration &&
        W?.id === workerId
      ){
        _gpsLastPublishedAt = Date.now();
        _gpsPublishFailures = 0;
        _gpsNextAttemptAt = 0;
      }
    }

    if(
      generation !== _gpsGeneration ||
      W?.id !== workerId ||
      !_shouldTrackGPS()
    ){
      return false;
    }

    /* Preserve existing active-booking live tracking. */
    if(activeIds.length){
      const {error} = await sb
        .from('bookings')
        .update({
          worker_live_lat: latitude,
          worker_live_lng: longitude,
          worker_last_seen: new Date(
            pos.timestamp
          ).toISOString()
        })
        .in('id', activeIds)
        .eq('worker_id', workerId)
        .in('status', GPS_ACTIVE_STATUSES)
        .abortSignal(AbortSignal.timeout(10000));

      if(error){
        console.error(
          'Booking GPS publish error:',
          error.message
        );
      } else if (generation === _gpsGeneration && W?.id === workerId) {
        _gpsLastBookingPublishedAt = Date.now();
      }
    }

    return locationSaved;

  }catch(err){
    console.warn('GPS publishing failed:', err);

    _gpsRegisterPublishFailure();

    _warnGPS(
      '⚠️ Location update failed. Retrying automatically.'
    );

    return false;

  }finally{
    if(token === _gpsPublishSeq){
      _gpsPublishing = false;
      _gpsPublishingSince = 0;

      const queued = _gpsQueuedPublish;
      _gpsQueuedPublish = null;

      /* Run the fix that arrived mid-publish (booking updates always;
         routine fixes only once any failure backoff has elapsed). */
      if(
        queued &&
        generation === _gpsGeneration &&
        (
          queued.immediateBookingId ||
          Date.now() >= _gpsNextAttemptAt
        )
      ){
        void _publishGPS(
          queued.pos,
          queued.force,
          queued.immediateBookingId
        );
      }
    }
  }
}

function _handleGPSError(err){
  console.warn(
    'GPS error:',
    err.message,
    '(code', err.code, ')'
  );

  if(err.code === 1){
    _gpsPermissionDenied = true;
    _stopGPS();

    _warnGPS(
      '⚠️ Enable location permission to receive nearby jobs.'
    );

    return;
  }

  _warnGPS(
    '⚠️ Current location unavailable. Retrying automatically.'
  );

  _clearGPSWatch();
  _scheduleGPSRetry();

  /* Do not wait for the retry timer: get a fresh fix (with network
     fallback) straight away. */
  _requestGPSFix();
}

function _requestGPSFix(
  force = false,
  immediateBookingId = null
){
  if(
    !_shouldTrackGPS() ||
    !navigator.geolocation ||
    _gpsPermissionDenied ||
    !navigator.onLine
  ) return;

  _gpsReleaseStuckLocks();

  /* Forced and booking-specific requests always run. Routine requests are
     skipped only while another routine request is genuinely pending. */
  const routine = !force && !immediateBookingId;

  if(routine && _gpsFixPending) return;

  const generation = _gpsGeneration;
  const seq = routine ? ++_gpsFixSeq : 0;

  if(routine){
    _gpsFixPending = true;
    _gpsFixPendingSince = Date.now();
  }

  const release = ()=>{
    if(routine && seq === _gpsFixSeq){
      _gpsFixPending = false;
      _gpsFixPendingSince = 0;
    }
  };

  _getFreshFixWithFallback().then(
    (pos)=>{
      release();

      if(generation !== _gpsGeneration) return;

      void _publishGPS(
        pos,
        force,
        immediateBookingId
      );
    },
    (err)=>{
      release();

      if(generation !== _gpsGeneration) return;

      if(err?.code === 1){
        _handleGPSError(err);
        return;
      }

      console.warn(
        'GPS immediate fix failed:',
        err?.message || err
      );

      _warnGPS(
        '⚠️ Current location unavailable. Retrying automatically.'
      );
    }
  );
}

function _startGPS(){
  if(
    !_shouldTrackGPS() ||
    _gpsPermissionDenied
  ) return;

  if(!navigator.geolocation){
    _warnGPS(
      '⚠️ This browser does not support location tracking.'
    );
    return;
  }

  _gpsReleaseStuckLocks();

  if(_gpsWatchId !== null){
    if(
      !_gpsFixPending &&
      !_gpsPublishing &&
      _gpsNeedsPublish()
    ){
      _requestGPSFix();
    }

    return;
  }

  _gpsActive = true;
  _clearGPSRetry();

  const generation = _gpsGeneration;

  _gpsWatchId = navigator.geolocation.watchPosition(
    (pos)=>{
      if(generation !== _gpsGeneration) return;

      void _publishGPS(pos);
    },
    (err)=>{
      if(generation !== _gpsGeneration) return;

      _handleGPSError(err);
    },
    {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 30000
    }
  );

  /* Obtain an independent fresh fix immediately when
     tracking starts or restarts. */
  _requestGPSFix();

  /* Refresh stationary workers as well as moving workers.
     Never renew the server timestamp using an old cached fix. */
  if(_gpsHeartbeatTimer === null){
    _gpsHeartbeatTimer = setInterval(()=>{
      if(!_shouldTrackGPS()){
        _stopGPS();
        return;
      }

      if(
        !navigator.onLine ||
        _gpsPermissionDenied
      ) return;

      _gpsReleaseStuckLocks();

      if(
        _gpsFixPending ||
        _gpsPublishing
      ) return;

      if(
        _gpsWatchId === null &&
        _gpsRetryTimer === null
      ){
        _startGPS();
        return;
      }

      if(_gpsNeedsPublish()){
        _requestGPSFix();
      }
    }, GPS_HEARTBEAT_INTERVAL_MS);
  }
}

function syncGPS(immediateBookingId){
  if(!_shouldTrackGPS()){
    if(_availabilityUpdating && !_gpsShuttingDown){
      return;
    }

    _stopGPS();
    return;
  }

  _startGPS();

  if(immediateBookingId){
    _requestGPSFix(true, immediateBookingId);
  }
}

/* Capture and publish a fresh location before going online. */
async function _prepareOnlineGPS(){
  if(
    _gpsShuttingDown ||
    !W?.id ||
    !navigator.geolocation
  ){
    showToast('⚠️ Location tracking is unavailable.');
    return false;
  }

  _gpsPermissionDenied = false;

  const workerId = W.id;
  const generation = _gpsGeneration;

  try{
    const pos = await _getFreshFixWithFallback();

    if(
      _gpsShuttingDown ||
      W?.id !== workerId ||
      generation !== _gpsGeneration
    ){
      return false;
    }

    if(!_isValidGPSFix(pos)){
      showToast('⚠️ Could not obtain a valid current location.');
      return false;
    }

    const {latitude, longitude} = pos.coords;

    const {error} = await sb.rpc(
      'update_worker_location',
      {
        p_lat: latitude,
        p_lng: longitude
      }
    ).abortSignal(AbortSignal.timeout(10000));

    if(error){
      console.warn(
        'Online GPS preparation failed:',
        error.message
      );

      showToast(
        '⚠️ Could not save your current location. Please try again.'
      );

      return false;
    }

    if(
      _gpsShuttingDown ||
      W?.id !== workerId ||
      generation !== _gpsGeneration
    ){
      return false;
    }

    _gpsLastFix = pos;
    _gpsLastPublishedAt = Date.now();
    _gpsPublishFailures = 0;
    _gpsNextAttemptAt = 0;

    return true;

  }catch(err){
    console.warn('Online GPS fix failed:', err);

    if(err.code === 1){
      _gpsPermissionDenied = true;

      showToast(
        '⚠️ Allow location permission before going Online.'
      );
    }else{
      showToast(
        '⚠️ Could not detect your current location. Please try again.'
      );
    }

    return false;
  }
}

/* Recover tracking after returning to the dashboard. */
function _recoverWorkerGPS(){
  if(
    document.hidden ||
    !navigator.onLine ||
    !_shouldTrackGPS()
  ) return;

  _gpsPermissionDenied = false;

  /* Returning to the tab / regaining the network is a reason to retry now,
     not after any publish-failure backoff. */
  _gpsNextAttemptAt = 0;
  _gpsReleaseStuckLocks();

  syncGPS();

  if(
    !_gpsFixPending &&
    !_gpsPublishing &&
    _gpsNeedsPublish()
  ){
    _requestGPSFix();
  }
}

window.addEventListener('focus', _recoverWorkerGPS);
window.addEventListener('online', _recoverWorkerGPS);

/* Page restored from the back/forward cache (reload / back navigation). */
window.addEventListener('pageshow', (e)=>{
  if(e.persisted) _recoverWorkerGPS();
});

document.addEventListener(
  'visibilitychange',
  _recoverWorkerGPS
);

/* PHASE 4.1 — TRACK CUSTOMER (worker's view of the SAME live
   tracking implementation used in index.html): same Leaflet map
   approach, same worker/customer marker icons, same OSRM route
   with straight-line fallback, same "fitBounds exactly once, then
   only move markers" update strategy. Ported here because this is
   a separate HTML file with no shared module to import from —
   logic/behavior is identical, not reinvented.
   ══════════════════════════════════════════════════════════════ */
/* Phase 5.3.3: TRACK_CUSTOMER_ZOOM now comes from js/common/config.js
   (CONFIG.TRACKING_ZOOM), loaded before this file. Previously
   declared separately as TRACKING_ZOOM in index.html with the same
   value (15) and the same purpose. */

/* bookingId → { map, workerMarker, customerMarker, routeLine, container, initialized, lastRouteFetch } */
const _trkStateW = {};

let _AREAS_CACHE_W = null;
async function _loadAreasW(){
  if(_AREAS_CACHE_W && _AREAS_CACHE_W.length) return _AREAS_CACHE_W;
  const {data,error} = await sb.from('areas').select('*');
  if(error){ console.error('_loadAreasW:',error.message); return []; }
  _AREAS_CACHE_W = data||[];
  return _AREAS_CACHE_W;
}

/* Phase 5.3.6: _geoapifyReverseGeocodeW now resolves via the
   js/common/maps.js alias (const _geoapifyReverseGeocodeW =
   _geoapifyReverseGeocode). No local definition needed. */

/* Same resolution order as index.html's _resolveCustomerLatLng:
   exact GPS captured at booking time first, area centroid fallback. */
async function _resolveCustomerLatLngW(b){
  if(b.customer_lat != null && b.customer_lng != null){
    return { lat:Number(b.customer_lat), lng:Number(b.customer_lng) };
  }
  const areaId = b.area_id ?? b.areaId ?? null;
  if(areaId == null) return null;
  const areas = await _loadAreasW();
  const area = areas.find(a=>String(a.id)===String(areaId));
  if(!area || area.lat==null || area.lng==null) return null;
  return { lat:Number(area.lat), lng:Number(area.lng) };
}

/* Phase 5.3.6: _fetchRoadRouteW, _fmtDistanceW, _fmtDurationW,
   _metersBetweenW, _animateMarkerToW now resolve via the
   js/common/maps.js aliases. No local definitions needed. */

function _renderDirectionsW(bkId){
  const box = document.getElementById('trkc-dir-'+bkId);
  const st = _trkStateW[bkId];
  if(!box || !st || !st.dest) return;
  const add = (parent, tag, cls, text)=>{
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    parent.appendChild(el);
    return el;
  };
  box.textContent = '';
  if(st.routeStatus)return;
  const steps = (st.lastSteps || []).filter(s=>s.instruction?.text);
  if(!steps.length) return;
  const next = add(box, 'div', 'trk-dir-next', '');
  add(next, 'small', '', steps[1] ? 'Next turn in '+_fmtDistanceW(steps[0].distance) : 'Now');
  add(next, 'span', '', (steps[1] || steps[0]).instruction.text);
}

function _updateEtaPanelW(bkId, distance, duration){
  const distEl = document.getElementById('trkc-dist-'+bkId);
  const timeEl = document.getElementById('trkc-time-'+bkId);
  if(distEl) distEl.textContent = _fmtDistanceW(distance);
  if(timeEl) timeEl.textContent = _fmtDurationW(duration);
  const st = _trkStateW[bkId];
  if(st){ st.lastDistance = distance; st.lastDuration = duration; }
  _renderDirectionsW(bkId);
}

/* Same "draw once, then only update points" approach as index.html's
   _drawOrUpdateRoute, same 8s OSRM throttle. */
function _workerRouteDeviationW(point,coordinates){
  const y=111195;
  const x=y*Math.cos(point.lat*Math.PI/180);
  let best=Infinity;

  for(let i=1;i<coordinates.length;i++){
    const ax=(coordinates[i-1][1]-point.lng)*x;
    const ay=(coordinates[i-1][0]-point.lat)*y;
    const bx=(coordinates[i][1]-point.lng)*x;
    const by=(coordinates[i][0]-point.lat)*y;
    const dx=bx-ax;
    const dy=by-ay;

    const t=Math.max(0,Math.min(1,
      -(ax*dx+ay*dy)/(dx*dx+dy*dy||1)
    ));

    best=Math.min(best,Math.hypot(ax+t*dx,ay+t*dy));
  }

  return best;
}

function _setWorkerRouteStatusW(bkId,status){
  const st=_trkStateW[bkId];
  if(!st)return;

  st.routeStatus=status;

  const message=document.getElementById('trkc-eta-'+bkId);
  if(message)message.textContent=status||'📍 Live tracking';

  if(status){
    if(status.startsWith('Route changed')){
      st.routeLine?.setLatLngs([]);
      if(st.autoFollow&&st.customerMarker)
        _qfTrackingCamera(st.map,st.workerMarker.getLatLng(),st.customerMarker.getLatLng(),false,[]);
    }
    st.routeLine?.setStyle({opacity:0.35});
    _updateEtaPanelW(bkId,null,null);
  }
}


function qfRemainingRoute(points,position,previous=0){
    if(!points||points.length<2)return null;

    const sy=111195,sx=sy*Math.cos(position.lat*Math.PI/180);
    let total=0,best=null;
    const segments=[];

    for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],
            ax=(a[1]-position.lng)*sx,
            ay=(a[0]-position.lat)*sy;

        const dx=(b[1]-a[1])*sx,
            dy=(b[0]-a[0])*sy,
            length=Math.hypot(dx,dy);

        if(length<.01)continue;

        const t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(length*length)));
        const progress=total+t*length;
        const offset=Math.hypot(ax+t*dx,ay+t*dy);

        segments.push({i,a,b,length,start:total});

        if(progress>=previous-20&&(!best||offset<best.offset-3))
            best={progress,offset};

        total+=length;
    }

    if(!best||!total)return null;

    const progress=Math.min(total,Math.max(previous,best.progress));
    const s=segments.find(s=>progress<=s.start+s.length)||segments[segments.length-1];
    const t=Math.max(0,Math.min(1,(progress-s.start)/s.length));

    const first=[
        s.a[0]+t*(s.b[0]-s.a[0]),
        s.a[1]+t*(s.b[1]-s.a[1])
    ];

    return {
        points:total-progress<3?[]:[first,...points.slice(s.i)],
        progress,
        offset:best.offset,
        ratio:Math.max(0,1-progress/total)
    };
}

function qfTrimWorkerRoute(id,position){
    const st=_trkStateW[id],fix=_gpsLastFix;

    if(!st?.routeLine||!st.routePoints||st.routeStatus||
        !_isValidGPSFix(fix)||Date.now()-fix.timestamp>12000||
        !Number.isFinite(Number(fix.coords.accuracy))||
        Number(fix.coords.accuracy)>50)return;

    const r=qfRemainingRoute(st.routePoints,position,st.routeProgress||0);

    if(!r||r.offset>Math.max(30,Number(fix.coords.accuracy)*1.5))return;

    st.routeProgress=r.progress;
    st.remainingPoints=r.points;
    st.routeLine.setLatLngs(r.points);
    if(st.autoFollow&&st.customerMarker)
      _qfTrackingCamera(st.map,position,st.customerMarker.getLatLng(),false,r.points);

    let passed=(st.fullDistance||0)*(1-r.ratio);

    const steps=(st.fullSteps||[]).filter(step=>{
        if(passed>=Number(step.distance||0)){
            passed-=Number(step.distance||0);
            return false;
        }
        return true;
    });

    st.lastSteps=steps.length?[
        {...steps[0],distance:Math.max(0,Number(steps[0].distance||0)-passed)},
        ...steps.slice(1)
    ]:[];

    _updateEtaPanelW(
        id,
        typeof st.fullDistance==='number'?st.fullDistance*r.ratio:null,
        typeof st.fullDuration==='number'?st.fullDuration*r.ratio:null
    );
}

async function _drawOrUpdateRouteW(bkId,workerPt,customerPt){
  const st=_trkStateW[bkId];

  if(!st||!st.map||document.hidden)return;
  st.latestRoutePoint=workerPt;

  const wrap=document.getElementById('trkc-wrap-'+bkId);
  if(!wrap?.classList.contains('open'))return;

  const now=Date.now();
  const fix=_gpsLastFix;

  if(st.routePoints&&_isValidGPSFix(fix)&&
      now-fix.timestamp<=12000&&
      fix.timestamp>(st.lastDeviationFix||0)){

    st.lastDeviationFix=fix.timestamp;

    const accuracy=Number(fix.coords.accuracy);

    if(Number.isFinite(accuracy)&&accuracy<=50){
      const deviation=_workerRouteDeviationW({
        lat:fix.coords.latitude,
        lng:fix.coords.longitude
      },st.remainingPoints?.length>=2?st.remainingPoints:st.routePoints);

      const threshold=Math.max(18,accuracy*1.2);
      const confident=accuracy<=20&&deviation>Math.max(22,accuracy*1.5);
      st.offRouteCount=confident?2:deviation>threshold
        ?(st.offRouteCount||0)+1
        :0;
    }else{
      st.offRouteCount=0;
    }
  }

  const detour=(st.offRouteCount||0)>=2||Boolean(st.routeStatus?.startsWith('Route changed'));

  if(detour&&!st.routeStatus){
    _setWorkerRouteStatusW(bkId,'Route changed - recalculating...');
  }
  if(!detour)qfTrimWorkerRoute(bkId,workerPt);

  if(st.routeFetching){
    if(detour&&!st.routeRequestDetour&&_metersBetweenW(st.lastWorkerPt,workerPt)>=15)
      st.routeController?.abort();
    return;
  }

  const interval=detour?1500:8000;

  if(st.lastRouteFetch&&now-st.lastRouteFetch<interval)return;
  if(st.retryAt&&now<st.retryAt)return;

  const unmoved=st.lastWorkerPt&&
    _metersBetweenW(st.lastWorkerPt,workerPt)<10;

  if(st.routePoints&&!detour&&!st.routeFailures&&unmoved)return;

  st.lastRouteFetch=now;
  st.lastWorkerPt=workerPt;
  st.routeFetching=true;

  let result=null;
  const initial=st.initialRoutePromise;
  const controller=initial?st.initialRouteController:new AbortController();
  st.initialRoutePromise=null;
  st.initialRouteController=null;
  st.routeController=controller;
  st.routeRequestDetour=detour;

  try{
    result=initial?await initial:await _fetchRoadRouteW(
        workerPt,customerPt,AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])
    );
  }catch(error){
    console.warn('Worker route refresh failed:',error);
  }finally{
    st.routeFetching=false;
    st.routeController=null;
  }

  if(_trkStateW[bkId]!==st||!st.map||controller.signal.aborted)return;

  if(!result||result.length<2){
    st.routeFailures=(st.routeFailures||0)+1;
    st.retryAt=Date.now()+
      Math.min(30000,3000*Math.pow(2,st.routeFailures-1));

    _setWorkerRouteStatusW(bkId,'Route unavailable - retrying...');
    return;
  }

  const latest=st.latestRoutePoint||workerPt;
  const freshFix=_gpsLastFix;
  const accuracy=Number(freshFix?.coords?.accuracy);
  if(_metersBetweenW(workerPt,latest)>=15&&_isValidGPSFix(freshFix)&&
      Date.now()-freshFix.timestamp<=12000&&Number.isFinite(accuracy)&&accuracy<=50&&
      _workerRouteDeviationW(latest,result)>Math.max(24,accuracy*1.5)){
    st.offRouteCount=2;
    _setWorkerRouteStatusW(bkId,'Route changed - recalculating...');
    return;
  }

  st.routeFailures=0;
  st.retryAt=0;
  st.offRouteCount=0;
  st.routePoints=result;
  st.routeProgress=0;
  st.remainingPoints=result;
  st.fullDistance=result.distance;
  st.fullDuration=result.duration;
  st.fullSteps=result.steps||[];
  st.dest=customerPt;
  st.lastSteps=result.steps||[];

  if(!st.routeLine){
    st.routeLine=L.polyline(result,{
      color:'#2563eb',
      weight:4,
      opacity:0.85,
      lineCap:'round',
      lineJoin:'round'
    }).addTo(st.map);
  }else{
    st.routeLine.setLatLngs(result);
    st.routeLine.setStyle({opacity:0.85});
  }

  if(st.autoFollow) _qfTrackingCamera(st.map,workerPt,customerPt,false,(st.routeLine?.getLatLngs()||[]).map(pt=>[pt.lat,pt.lng]));
  _setWorkerRouteStatusW(bkId,'');
  _updateEtaPanelW(bkId,result.distance,result.duration);
  if(_isValidGPSFix(_gpsLastFix))
      qfTrimWorkerRoute(bkId,{
          lat:_gpsLastFix.coords.latitude,
          lng:_gpsLastFix.coords.longitude
      });
}

function _reattachTrackCustomerDom(id){
  const st = _trkStateW[id];
  if(!st || !st.map || !st.container) return;
  const slot = document.getElementById('trkc-slot-'+id);
  if(!slot) return;
  if(st.container.parentNode !== slot){
    slot.appendChild(st.container);
    try{ st.map.invalidateSize(); }catch(e){}
  }
  const message=document.getElementById('trkc-eta-'+id);
  if(message)message.textContent=st.routeStatus||'📍 Live tracking';
  _updateEtaPanelW(id,st.lastDistance??null,st.lastDuration??null);
}

function toggleTrackCustomer(bkId){
  const btn  = document.getElementById('trkc-btn-'+bkId);
  const wrap = document.getElementById('trkc-wrap-'+bkId);
  if(!btn || !wrap) return;
  const opening = !wrap.classList.contains('open');
  wrap.classList.toggle('open', opening);
  btn.classList.toggle('open', opening);
  btn.innerHTML = opening
    ? '📍 Track Customer <span class="trk-arr">▲</span>'
    : '📍 Track Customer <span class="trk-arr">▼</span>';

  if(opening){
    if(_trkStateW[bkId]?.map){
      _reattachTrackCustomerDom(bkId);
      _trkStateW[bkId].map.invalidateSize();
    } else {
      const booking = bookings.find(x=>String(x.id)===String(bkId));
      _buildCustomerTrackMap(booking);
    }
    const onTransitionEnd = (e)=>{
      if(e.target !== wrap || e.propertyName !== 'max-height') return;
      if(_trkStateW[bkId]?.map){
        try{ _trkStateW[bkId].map.invalidateSize(); }catch(err){}
      }
      wrap.removeEventListener('transitionend', onTransitionEnd);
    };
    wrap.addEventListener('transitionend', onTransitionEnd);
  }
}

/* Builds the map once per booking. Worker marker = this worker's own
   live position (worker_live_lat/lng, already published by the
   existing GPS watcher above); customer marker = _resolveCustomerLatLngW.
   fitBounds is called exactly once, right here — never again — so the
   worker can freely zoom/pan afterwards, same guarantee as index.html. */
function _workerTrackingPoint(b) {
  if (_isValidGPSFix(_gpsLastFix)) {
    return {
      lat: _gpsLastFix.coords.latitude,
      lng: _gpsLastFix.coords.longitude
    };
  }
  return {
    lat: b.worker_live_lat != null ? Number(b.worker_live_lat) : null,
    lng: b.worker_live_lng != null ? Number(b.worker_live_lng) : null
  };
}

async function _buildCustomerTrackMap(b){
  if(!b) return;

  if(_trkStateW[b.id]?.map){
    try{ _trkStateW[b.id].map.invalidateSize(); }catch(e){}
    return;
  }

  const {lat: wLat, lng: wLng} = _workerTrackingPoint(b);
  const slot  = document.getElementById('trkc-slot-'+b.id);
  const msgEl = document.getElementById('trkc-eta-'+b.id);
  if(!slot) return;
  const customer = await _resolveCustomerLatLngW(b);
  if (_trkStateW[b.id]?.map || !slot.isConnected) return;
  if(wLat == null || wLng == null || isNaN(wLat) || isNaN(wLng)){
    if(msgEl) msgEl.textContent = 'Waiting for your location...';
    return;
  }
  if(!customer){
    if(msgEl) msgEl.textContent = 'Customer location unavailable';
    return;
  }

  if(msgEl)msgEl.textContent='Loading route...';

  const initialRouteController=new AbortController();
  const initialRoutePromise=_fetchRoadRouteW(
      {lat:wLat,lng:wLng},
      customer,
      AbortSignal.any([initialRouteController.signal,AbortSignal.timeout(12000)])
  ).catch(()=>null);

  slot.innerHTML = '';
  const mapEl = document.createElement('div');
  mapEl.className = 'trk-map';
  mapEl.id = 'trkc-map-live-'+b.id;
  slot.appendChild(mapEl);

  const map = L.map(mapEl, {
  zoomControl:true,
  attributionControl:true,
  dragging:true,
  touchZoom:true,
  rotate:true,
  bearing:0,
  touchRotate:true,
  dragRotate:true,
  shiftKeyRotate:true,
  rotateControl:{
    position:'bottomleft',
    behavior:'reset',
    closeOnZeroBearing:true
  },
  zoomSnap:0.5
})
               .setView([wLat, wLng], CONFIG.TRACKING_ZOOM);

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
  maxZoom:19,
  className:'qf-map-tiles',
  attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

  const workerIcon = L.divIcon({
    className: "worker-marker",
    html: `<div style="width:22px;height:22px;border-radius:50%;background:#ff6b35;border:3px solid white;box-shadow:0 0 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:12px;color:#fff;">🔧</div>`,
    iconSize:[28,28],
    iconAnchor:[14,14]
  });
  const customerIcon = L.divIcon({
    className: "customer-marker",
    html: `<div style="width:20px;height:20px;border-radius:50%;background:#2f9e5c;border:3px solid white;box-shadow:0 0 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:11px;color:#fff;">🏠</div>`,
    iconSize:[26,26],
    iconAnchor:[13,13]
  });

  const workerMarker   = L.marker([wLat, wLng], { icon:workerIcon }).addTo(map);
  const customerMarker = L.marker([customer.lat, customer.lng], { icon:customerIcon }).addTo(map);

  /* Requirement 6/8: same autoFollow + lastWorkerPt fields as
     index.html's _trkState. */
  _trkStateW[b.id] = { map, workerMarker, customerMarker, container:mapEl, routeLine:null, initialized:false, lastRouteFetch:0, autoFollow:true, lastWorkerPt:null, initialRoutePromise, initialRouteController };

  /* Phase 4.7: same destination building name the customer sees on
     their side, resolved once from the same customer_lat/customer_lng
     via the same Geoapify key — never re-run since the pin is fixed. */
  _geoapifyReverseGeocodeW(customer.lat, customer.lng).then(name=>{
    const bEl = document.getElementById('trkc-building-'+b.id);
    if(bEl) bEl.textContent = name ? '🏠 '+name : '';
  }).catch(()=>{});

  /* Requirement 6: same auto-follow / Re-center button as index.html,
     attached once at map creation — never duplicated. */
  const recenterBtnW = document.createElement('button');
  recenterBtnW.textContent = '⦿ Re-center';
  recenterBtnW.type = 'button';
  recenterBtnW.className = 'trk-recenter-btn';
  mapEl.style.position = 'relative';
  mapEl.appendChild(recenterBtnW);
  _trkStateW[b.id].recenterBtn = recenterBtnW;
  recenterBtnW.addEventListener('click', ()=>{
    const st = _trkStateW[b.id];
    if(!st) return;
    st.autoFollow = true;
    recenterBtnW.style.display = 'none';
    _qfTrackingCamera(map,st.workerMarker.getLatLng(),st.customerMarker.getLatLng(),true,
      (st.routeLine?.getLatLngs()||[]).map(pt=>[pt.lat,pt.lng]));
  });
  const pauseFollow = ()=>{
    const st = _trkStateW[b.id];
    if(!st||!st.autoFollow) return;
    st.autoFollow = false;
    map.stop();
    recenterBtnW.style.display = 'block';
  };

  const cleanupGestures=_qfTrackingGestures(map,pauseFollow);
  map.once('unload',cleanupGestures);
  const routeTimer=setInterval(()=>{
    const st=_trkStateW[b.id];
    if(!st||st.map!==map||!st.latestRoutePoint)return;
    if((st.offRouteCount||0)>=2||st.routeStatus)
      void _drawOrUpdateRouteW(b.id,st.latestRoutePoint,customer);
  },1000);
  map.once('unload',()=>{
    clearInterval(routeTimer);
    const st=_trkStateW[b.id];
    st?.routeController?.abort();
    st?.initialRouteController?.abort();
  });

  if(msgEl) msgEl.textContent = 'Loading route...';
  setTimeout(()=>{ map.invalidateSize(); }, CONSTANTS.MAP_INVALIDATE_DELAY_MS);

  try{
    const st=_trkStateW[b.id];
    st.initialized=true;

    if(st.autoFollow){
      _qfTrackingCamera(map,st.workerMarker.getLatLng(),customer,true);
    }

    await _drawOrUpdateRouteW(b.id, {lat:wLat,lng:wLng}, customer);
  }catch(err){
    console.error('_buildCustomerTrackMap route/fit failed (tracking continues):', err);
    if(_trkStateW[b.id]) _trkStateW[b.id].initialized = true;
  }
}

/* Called after every bookings refresh — same responsibility split as
   index.html's updateTrackingMaps(): panel closed → just refresh the
   status text; panel open + map exists → move marker only; panel open
   + no map → build it now. */
function updateCustomerTrackMaps(bookingList){
  (bookingList||[]).forEach(b=>{
    if(b.status !== CONSTANTS.BOOKING_STATUS.ACCEPTED) return;

    const {lat: wLat, lng: wLng} = _workerTrackingPoint(b);
    const hasCoords = wLat != null && wLng != null && !isNaN(wLat) && !isNaN(wLng);
    const msgEl = document.getElementById('trkc-eta-'+b.id);
    const wrap  = document.getElementById('trkc-wrap-'+b.id);
    const isOpen = wrap?.classList.contains('open');

    if(!hasCoords){
      if(msgEl) msgEl.textContent = 'Waiting for your location...';
      return;
    }

    if(_trkStateW[b.id]?.map){
      const st = _trkStateW[b.id];
      /* Requirement 5: glide, don't jump. Requirement 7: panTo never
         changes zoom. */
      if (st.lastDisplayLat !== wLat || st.lastDisplayLng !== wLng) {
        st.lastDisplayLat = wLat;
        st.lastDisplayLng = wLng;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
          if(st.workerMarker._animFrame) cancelAnimationFrame(st.workerMarker._animFrame);
          st.workerMarker.setLatLng([wLat, wLng]);
        } else {
          _animateMarkerToW(st.workerMarker, wLat, wLng, 250);
        }
      }
      if(st.autoFollow && st.initialized && isOpen){
        _qfTrackingCamera(st.map,{lat:wLat,lng:wLng},st.customerMarker?.getLatLng());
      }
      if(msgEl)msgEl.textContent=st.routeStatus||(st.routePoints?'Live tracking':'Loading route...');
      /* Phase 4.4/4.7: refresh the road route on every live GPS fix,
         same approach as index.html. _drawOrUpdateRouteW now skips
         the Geoapify call itself if the worker hasn't moved
         (Requirement 8) — this call stays unconditional so the
         marker/ETA path is untouched. Never draws a straight/dashed
         fallback. Customer marker is never moved — only this
         worker's own marker and the route. */
      if(isOpen && st.customerMarker){
        const c = st.customerMarker.getLatLng();
        _drawOrUpdateRouteW(b.id, {lat:wLat, lng:wLng}, {lat:c.lat, lng:c.lng});
      }
      return;
    }

    if(isOpen){
      _buildCustomerTrackMap(b);
    } else if(msgEl){
      msgEl.textContent = '📍 Live tracking';
    }
  });
}

/* Requirement 5: once Arrival OTP is verified the worker has reached
   the customer, so the map is torn down (not just left to fall out of
   the DOM on next render) — called from submitArrivalOtp() below. */
function _destroyCustomerTrackMap(bkId){
  const st = _trkStateW[bkId];
  if(!st) return;
  if(st.workerMarker?._animFrame) cancelAnimationFrame(st.workerMarker._animFrame);
  try{ if(st.map) st.map.remove(); }catch(e){}
  delete _trkStateW[bkId];
}

/* ── Patch loadBookings to also refresh the new sections after bookings load ── */
const _origLoadBookings=loadBookings;
loadBookings=async function(skipWorkerRefresh=false){
  await _origLoadBookings(skipWorkerRefresh);
  renderEarnings();
  renderAcceptanceRate();
  renderTimeline();
  /* Requirement 7: sync GPS state after every bookings refresh */
  syncGPS();
};

/* Keep Track Customer maps live on every refresh — same "move marker,
   never recreate" contract as index.html's updateTrackingMaps(all). */
const _origLoadBookingsForTrackCustomer = loadBookings;
loadBookings = async function(skipWorkerRefresh=false){
  await _origLoadBookingsForTrackCustomer(skipWorkerRefresh);
  updateCustomerTrackMaps(bookings);
};

/* ══════════════════════════════════════════════════════════════
   BOOKING CALENDAR — isolated, read-only view of the existing
   `bookings` array. Does not touch booking logic, Supabase calls,
   GPS, achievements, stats, auth, earnings, or realtime.
   Uses booking.date (NOT created_at) per spec, and booking.time
   if present — confirm both columns exist in the bookings table.
   ══════════════════════════════════════════════════════════════ */
let calViewDate = new Date();
let calSelectedDate = null;

function toDateKey(d){
  const y=d.getFullYear(), m=String(d.getMonth()+1).padStart(2,'0'), day=String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${day}`;
}

function openCalendar(){
  calViewDate = new Date();
  calSelectedDate = toDateKey(new Date());
  renderCalendarMonth();
  document.getElementById('calendarModal').classList.add('on');
}

function calChangeMonth(delta){
  calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth()+delta, 1);
  renderCalendarMonth();
}

function calBookingCountsByDate(){
  const map={};
  (bookings||[]).forEach(b=>{
    if(!b.date) return;
    const key=String(b.date).split('T')[0];
    map[key]=(map[key]||0)+1;
  });
  return map;
}

function renderCalendarMonth(){
  const y=calViewDate.getFullYear(), m=calViewDate.getMonth();
  const monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'];
  document.getElementById('calMonthLabel').textContent=`${monthNames[m]} ${y}`;

  const firstDay=new Date(y,m,1).getDay();
  const daysInMonth=new Date(y,m+1,0).getDate();
  const counts=calBookingCountsByDate();
  const todayKey=toDateKey(new Date());

  let html='';
  for(let i=0;i<firstDay;i++){
    html+=`<div class="cal-cell cal-empty"></div>`;
  }
  for(let d=1; d<=daysInMonth; d++){
    const key=toDateKey(new Date(y,m,d));
    const count=counts[key]||0;
    let level='cal-none';
    if(count>=3) level='cal-high';
    else if(count>=1) level='cal-mid';
    const isToday = key===todayKey ? ' cal-today':'';
    const isSel = key===calSelectedDate ? ' cal-selected':'';
    html+=`<div class="cal-cell">
      <button type="button" class="cal-day ${level}${isToday}${isSel}" data-date="${key}" onclick="calSelectDate('${key}')">
        <span class="cal-daynum">${d}</span>
        ${count>0?`<span class="cal-badge">${count}</span>`:''}
      </button>
    </div>`;
  }
  document.getElementById('calGrid').innerHTML=html;
  renderCalendarBookingList(calSelectedDate);
}

function calSelectDate(key){
  calSelectedDate=key;
  document.querySelectorAll('#calGrid .cal-day').forEach(el=>{
    el.classList.toggle('cal-selected', el.dataset.date===key);
  });
  renderCalendarBookingList(key);
}

function calFormatDateLabel(key){
  const [,m,d]=key.split('-').map(Number);
  const monthNames=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${d} ${monthNames[m-1]}`;
}

function renderCalendarBookingList(key){
  const listEl=document.getElementById('calBookingList');
  if(!key){ listEl.innerHTML=''; return; }
  document.getElementById('calListTitle').textContent=`Bookings for ${calFormatDateLabel(key)}`;
  const dayBookings=(bookings||[]).filter(b=> b.date && String(b.date).split('T')[0]===key);
  if(!dayBookings.length){
    listEl.innerHTML=`<div class="cal-empty-list">No bookings for this date.</div>`;
    return;
  }

  listEl.innerHTML = dayBookings.map(b=>{
    const time = b.time || '—';
    const service = b.service_name || b.service || 'Service';
    return `<div class="cal-booking-item">
      <div>🕒 ${escHtml(time)}</div>
      <div>🔧 ${escHtml(service)}</div>
      ${b.address?`<div>🏠 ${escHtml(b.address)}</div>`:''}
      <div>📍 ${escHtml(b.status||'—')}</div>
    </div>`;
  }).join('<div class="cal-booking-sep"></div>');
}

/* ── BACKDROP CLOSE ── */
['acceptModal','rejectModal','arrivalOtpModal','completionOtpModal','calendarModal','cancelAcceptedModal'].forEach(id=>{
  document.getElementById(id).addEventListener('click',function(e){ if(e.target===this) closeModal(id); });
});

function isWorkerEmergencyHours(){
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date());

  const hour = Number(parts.find(p => p.type === 'hour').value);
  const minute = Number(parts.find(p => p.type === 'minute').value);
  const minutes = hour * 60 + minute;

  return minutes >= 1230 || minutes < 510;
}

function isWorkerEffectivelyAvailable(){
  if(!W || W.verification_status !== 'approved'){
    return false;
  }

  if(W.banned_until && new Date(W.banned_until) > new Date()){
    return false;
  }

  if(isWorkerEmergencyHours()){
    return W.emergency_available === true
      && W.emergency_online === true
      && CONSTANTS.isEmergencyServiceCategory(W.skill);
  }

  return W.is_available === true;
}

let _emergencyStandingState = null;
let _emergencyStandingLoading = false;

setInterval(()=>{
  if(W?.id && document.visibilityState === 'visible'){
    void refreshEmergencyStanding();
  }
},60000);

document.addEventListener('visibilitychange',()=>{
  if(W?.id && document.visibilityState === 'visible'){
    void refreshEmergencyStanding();
  }
});

function emergencyActionLabel(action){
  return {
    none: 'Not applicable',
    warning: 'Warning',
    ban_12h: '12-hour suspension',
    ban_72h_final_warning:
      '72-hour suspension and final warning',
    emergency_revoked:
      'Emergency eligibility revoked'
  }[action] || '—';
}

async function refreshEmergencyStanding(){
  if(!W?.id || _emergencyStandingLoading) return;

  const button =
    document.getElementById('emergencyStanding');

  const label =
    document.getElementById('emergencyStandingText');

  if(!button || !label) return;

  _emergencyStandingLoading = true;

  try{
    const workerId = W.id;

    const {data,error} = await sb.rpc(
      'get_emergency_disciplinary_state',
      {p_worker_id:workerId}
    );

    if(error) throw error;
    if(!data || W?.id !== workerId) return;

    _emergencyStandingState = data;

    const count = Number(data.active_violations || 0);

    const eligible =
      W.emergency_available === true ||
      data.emergency_revoked === true ||
      count > 0;

    button.hidden = !eligible;

    if(!eligible) return;

    let status = 'Good Standing';
    let tone = 'good';

    if(data.emergency_revoked){
      status = 'Revoked';
      tone = 'danger';
    }else if(data.currently_banned && count >= 2){
      status = 'Suspended';
      tone = 'danger';
    }else if(count >= 3){
      status = 'Final Warning';
      tone = 'danger';
    }else if(count === 2){
      status = 'Second Violation';
      tone = 'warning';
    }else if(count === 1){
      status = 'Warning';
      tone = 'warning';
    }

    label.textContent = status + ' ›';
    button.dataset.tone = tone;

    if(data.emergency_revoked){
      const toggle =
        document.getElementById('emergToggle');

      if(toggle){
        toggle.checked = false;
        toggle.disabled = true;
        toggle.title =
          'Emergency eligibility has been revoked';
      }
    }

  }catch(error){
    console.error(
      'Emergency standing:',
      error.message
    );
  }finally{
    _emergencyStandingLoading = false;
  }
}

async function openEmergencyStanding(){
  await refreshEmergencyStanding();

  const state = _emergencyStandingState;

  if(!state){
    showToast('Unable to load emergency standing');
    return;
  }

  const observationWorkerId=W?.id;
  let observation=null;
  try{
    const result=await sb.rpc('qf_get_emergency_observation',{p_worker_id:observationWorkerId});
    if(!result.error) observation=result.data;
  }catch(error){ /* Unavailable is displayed, never treated as clear. */ }
  if(!observationWorkerId || W?.id!==observationWorkerId) return;
  const count = Number(state.active_violations || 0);
  const clean = Number(state.clean_shifts || 0);
  const target = Number(state.reset_target || 30);

  const old =
    document.getElementById('emergencyStandingDialog');

  if(old) old.remove();

  const dialog = document.createElement('dialog');

  dialog.id = 'emergencyStandingDialog';
  dialog.className = 'emergency-standing-dialog';

  dialog.innerHTML = `
    <div class="es-dialog-header">
      <h3>Emergency Standing</h3>
      <button type="button"
              class="es-close"
              aria-label="Close">×</button>
    </div>

    <div class="es-detail-row">
      <span>Emergency observation</span>
      <strong>${escHtml(qfObservationLabel(observation))}</strong>
    </div>
    <div class="es-detail-row">
      <span>Active violations</span>
      <strong>${count} / 4</strong>
    </div>

    <div class="es-detail-row">
      <span>Clean shifts</span>
      <strong>${clean} / ${target}</strong>
    </div>

    <div class="es-detail-row">
      <span>Action on next violation</span>
      <strong>
        ${escHtml(emergencyActionLabel(state.next_action))}
      </strong>
    </div>

    ${state.currently_banned && state.banned_until ? `
      <div class="es-detail-row">
        <span>Account suspension ends</span>
        <strong>
          ${escHtml(new Date(state.banned_until)
            .toLocaleString('en-IN',{
              timeZone:'Asia/Kolkata'
            }))} IST
        </strong>
      </div>
    ` : ''}

    <p class="es-dialog-note">
      ${state.emergency_revoked
        ? 'Emergency services are unavailable until an administrator reinstates your eligibility.'
        : count > 0
          ? 'Complete ' +
            Math.max(0,target-clean) +
            ' more eligible clean shifts to reset your active violations.'
          : 'You have no active emergency violations.'}
    </p>

    <p class="es-dialog-note">
      Emergency violations are assessed only during
      eligible emergency shifts.
    </p>
  `;

  document.body.appendChild(dialog);

  dialog.querySelector('.es-close')
    .addEventListener('click',()=>dialog.close());

  dialog.addEventListener('close',()=>dialog.remove());

  dialog.showModal();
}

/* Leave Management and preferred request fallback. Authorization stays in RPCs. */
let qfLeaveRevision=0, qfLeaveBusy=false;
function qfLeaveToday(){
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const part=t=>parts.find(p=>p.type===t).value;
  return part('year')+'-'+part('month')+'-'+part('day');
}
function qfObservationLabel(data){
  if(!data) return 'Unavailable';
  const count=Number(data.observation_days)||0;
  const target=Number(data.required_days)||3;
  const label=count+' / '+target+' days';
  return data.pending_leave_review ? label+' · Leave review pending'
    : data.eligible_for_review ? label+' · Review required' : label;
}
function qfOpenLeaveManagement(){
  if(!W?.id) return;
  const dialog=document.getElementById('qfLeaveDialog');
  if(dialog.open) return;
  const d=document.getElementById('qfLeavePage');
  const today=qfLeaveToday();
  const from=document.getElementById('qfLeaveFrom');
  const to=document.getElementById('qfLeaveTo');
  from.min=today; to.min=today;
  if(!from.value || from.value<today) from.value=today;
  if(!to.value || to.value<from.value) to.value=from.value;
  to.min=from.value;
  d.hidden=false;
  document.getElementById('qfLeaveNav').setAttribute('aria-expanded','true');
  document.getElementById('navRight').classList.remove('open');
  document.getElementById('navOverlay').classList.remove('on');
  dialog.showModal();
  document.getElementById('qfLeaveTitle').focus({preventScroll:true});
  void qfLoadLeaves();
}
document.getElementById('qfLeaveFrom').addEventListener('change',event=>{
  const to=document.getElementById('qfLeaveTo');
  to.min=event.target.value||qfLeaveToday();
  if(to.value<to.min) to.value=to.min;
});
function qfCloseLeaveManagement(){
  if(qfLeaveBusy) return;
  qfLeaveRevision++;
  const page=document.getElementById('qfLeavePage');
  const main=document.getElementById('main');
  const dialog=document.getElementById('qfLeaveDialog');
  if(dialog.open) dialog.close();
  page.hidden=true;
  document.getElementById('qfLeaveNav').setAttribute('aria-expanded','false');
  main.focus({preventScroll:true});
}
document.getElementById('qfLeaveDialog').addEventListener('cancel',event=>{
  event.preventDefault();
  qfCloseLeaveManagement();
});
async function qfLoadLeaves(){
  const uid=W?.id;
  if(!uid) return;
  const rev=++qfLeaveRevision;
  const history=document.getElementById('qfLeaveHistory');
  const observation=document.getElementById('qfLeaveObservation');
  history.textContent='Loading leave history...';
  observation.textContent='Loading...';
  try{
    const rows=[];
    for(let offset=0;;offset+=100){
      const {data,error}=await sb.rpc('qf_list_worker_leaves').range(offset,offset+99);
      if(error) throw error;
      rows.push(...(data||[]));
      if((data||[]).length<100) break;
      if(rev!==qfLeaveRevision || W?.id!==uid) return;
    }
    if(rev!==qfLeaveRevision || W?.id!==uid) return;
    history.replaceChildren();
    for(const row of rows.filter(r=>r.worker_id===uid)){
      const card=document.createElement('div');
      card.className='cal-booking-list';
      const heading=document.createElement('strong');
      heading.textContent=row.from_date+' – '+row.to_date+' · '+row.status;
      const reason=document.createElement('p');
      reason.className='es-dialog-note'; reason.textContent=row.reason||'';
      card.append(heading,reason);
      if(row.admin_remarks){
        const remarks=document.createElement('p');
        remarks.className='es-dialog-note'; remarks.textContent='Admin remarks: '+row.admin_remarks;
        card.append(remarks);
      }
      history.append(card);
    }
    if(!history.childElementCount) history.textContent='No leave requests yet.';
  }catch(error){
    if(rev===qfLeaveRevision && W?.id===uid) history.textContent='Unable to load leave history. Please refresh.';
  }
  try{
    const {data,error}=await sb.rpc('qf_get_emergency_observation',{p_worker_id:uid});
    if(error) throw error;
    if(rev===qfLeaveRevision && W?.id===uid) observation.textContent=qfObservationLabel(data);
  }catch(error){
    if(rev===qfLeaveRevision && W?.id===uid) observation.textContent='Unavailable';
  }
}
async function qfSubmitLeave(event){
  event.preventDefault();
  const uid=W?.id;
  if(!uid || qfLeaveBusy) return;
  const form=event.currentTarget;
  const from=document.getElementById('qfLeaveFrom').value;
  const to=document.getElementById('qfLeaveTo').value;
  const reason=document.getElementById('qfLeaveReason');
  const msg=document.getElementById('qfLeaveMessage');
  const send=document.getElementById('qfLeaveSend');
  if(!from || !to || from<qfLeaveToday() || to<from || !reason.value.trim()){
    msg.textContent='Enter valid dates and a reason.'; return;
  }
  qfLeaveBusy=true; send.disabled=true; msg.textContent='Submitting...';
  try{
    const {data,error}=await sb.rpc('qf_submit_worker_leave',{p_from_date:from,p_to_date:to,p_reason:reason.value.trim()});
    if(error || data?.success!==true) throw error||new Error('Request not saved.');
    if(W?.id!==uid) return;
    reason.value='';
    msg.textContent='Leave request submitted for admin review.';
    await qfLoadLeaves();
  }catch(error){
    if(W?.id===uid) msg.textContent=error.message||'Unable to submit request.';
  }finally{qfLeaveBusy=false;send.disabled=false;}
}
async function qfDeclinePreferred(requestId,btn){
  const uid=W?.id;
  if(!uid || _quotationSubmitting || _workerNegotiationSubmitting) return;
  const eligible=()=>quotationRequests.some(r=>r.id===requestId && Number(r.preference_fee)>0)
    && !workerQuotes.some(q=>q.request_id===requestId);
  if(!eligible()) return;
  _quotationSubmitting=true; btn.disabled=true;
  try{
    if(!await showConfirm('Decline this preferred request? It will be offered to other eligible professionals.',{title:'Decline preferred request',okText:'Decline',cancelText:'Keep request'})) return;
    if(W?.id!==uid || !eligible()) return;
    const {data,error}=await sb.rpc('qf_decline_preferred_request',{p_request_id:requestId});
    if(error || data?.success!==true) throw error||new Error(data?.error||'Unable to decline request.');
    if(W?.id!==uid) return;
    quotationRequests=quotationRequests.filter(r=>r.id!==requestId);
    document.getElementById('cntQuotationRequests').textContent=String(quotationRequests.length);
    renderQuotationRequests();
    showToast('Preferred request released to eligible professionals.');
    await loadQuotationRequests();
  }catch(error){
    if(W?.id===uid) showToast(error.message||'Unable to decline request.');
  }finally{_quotationSubmitting=false;btn.disabled=false;}
}

function qfTick(state,note){
  document.querySelector('.qf-tick-bg')?.remove();
  if(state==='off')return;
  const wait=state==='wait',fail=state==='fail';
  const d=document.createElement('div');
  d.className='qf-tick-bg'+(wait?' wait':fail?' fail':'');
  d.setAttribute('role','status');
  d.innerHTML='<div class="qf-tick-card"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" transform="rotate(-90 50 50)"/><path d="'+(fail?'M36 36L64 64M64 36L36 64':'M30 50L44 64L72 36')+'" pathLength="1"/></svg><strong>'+(wait?'Verifying OTP':fail?'Not verified':'OTP verified')+'</strong><span>'+(wait?'Please wait':fail?'Check the OTP and try again':note||'Job completed')+'</span></div>';
  document.body.appendChild(d);
  if(!wait)setTimeout(()=>d.remove(),2000);
}
/* qb-1: quote cost breakdown */
const QB_PARTS=[['labour','Labour'],['parts','Parts &amp; material'],['other','Other']];
const qfQbOpen=new Set();
function qfQbMerge(p){return p?{labour:Number(p.labour||0),parts:Number(p.parts||0)+Number(p.material||0),material:0,other:Number(p.other||0)}:null;}
function qfQbToggle(el){if(el.open) qfQbOpen.add(el.dataset.key); else qfQbOpen.delete(el.dataset.key);}
const qfQbDrafts=new Map();
function qfQbSum(p){return ['labour','parts','material','other'].reduce((t,k)=>t+Number(p?.[k]||0),0);}
function qfQbSaved(q){return q?.breakdown && qfQbSum(q.breakdown)===Number(q.amount) ? qfQbMerge(q.breakdown) : null;}
function qfQbFixed(q){
  const b=qfQbSaved(q);
  return b?Number(b.labour)+Number(b.other):0;
}
function qfQbParts(key,q){return qfQbDrafts.get(key) ?? qfQbSaved(q) ?? {};}
function qfQbTotal(key,fallback){
  const q=workerQuotes.find(x=>x.request_id===key);
  return qfQbSum(qfQbParts(key,q)) || fallback;
}
function qfQbRead(key){
  const p={material:0};
  document.querySelectorAll('input[data-qb]').forEach(el=>{
    if(el.dataset.qb!==key) return;
    const n=el.validity.badInput ? NaN : Number(el.value||0);
    p[el.dataset.part]=Number.isInteger(n) && n>=0 ? n : NaN;
  });
  return p;
}
function qfQbInput(el){
  const key=el.dataset.qb;
  const draft={};
  document.querySelectorAll('input[data-qb]').forEach(x=>{
    if(x.dataset.qb===key) draft[x.dataset.part]=x.value;
  });
  qfQbDrafts.set(key,draft);
  const sum=el.closest('.qb-drop')?.querySelector('[data-qb-sum]');
  if(sum) sum.textContent='\u20B9'+(qfQbSum(qfQbRead(key))||0);
  const total=document.getElementById(key.startsWith('rq:')?'workerRevisedAmount':'quote-'+key);
  if(!total) return;
  total.value=qfQbSum(qfQbRead(key)) || '';
  if(total.dataset.quoteRequest) updateQuotationEarnings(total);
}
function qfQbFields(key,q){
  const p=qfQbParts(key,q);
  return '<details class="qb-drop" data-key="'+escHtml(key)+'" ontoggle="qfQbToggle(this)"'+(qfQbOpen.has(key)?' open':'')+'><summary>Cost breakdown<span data-qb-sum>\u20B9'+(qfQbSum(p)||0)+'</span></summary><fieldset class="qb-fields" aria-label="Cost breakdown">'+
    QB_PARTS.map(([k,label])=>
      '<label>'+label+'<input type="number" min="0" max="100000" step="1" inputmode="numeric" placeholder="0"'+
      ' id="qb-'+escHtml(key)+'-'+k+'" data-qb="'+escHtml(key)+'" data-part="'+k+'"'+
      ' value="'+escHtml(String(p[k]||''))+'" oninput="qfQbInput(this)"></label>'
    ).join('')+'</fieldset></details>';
}
function qfQbView(q){
  const now=qfQbSaved(q);
  if(!now) return '';
  const first=qfQbMerge(q.initial_breakdown);
  const revised=Boolean(first) && QB_PARTS.some(([k])=>Number(first[k]||0)!==Number(now[k]||0));
  const done=['agreed','accepted'].includes(q.status) && q.agreed_amount!=null;
  const row=(label,value,cls='')=>'<div class="qb-row '+cls+'"><span>'+label+'</span><span>'+value+'</span></div>';
  const block=(title,p,discount)=>'<details class="qb-block qb-drop" data-key="'+escHtml(q.id+':'+title)+'" ontoggle="qfQbToggle(this)"'+(qfQbOpen.has(q.id+':'+title)?' open':'')+'><summary><strong>'+title+'</strong><span>\u20B9'+(qfQbSum(p)-discount)+'</span></summary>'+
    QB_PARTS.map(([k,label])=>row(label,'\u20B9'+Number(p[k]||0))).join('')+
    (discount>0 ? row('Negotiation discount','-\u20B9'+discount) : '')+
    '</details>';
  return '<div class="qb-view">'+
    (revised ? block('Initial quote',first,0) : '')+
    block(done?'Final quote':revised?'Revised quote':'Initial quote',now,done?Number(q.amount)-Number(q.agreed_amount):0)+
    '</div>';
}
const qfQbRenderRequests=renderQuotationRequests;
renderQuotationRequests=function(){
  const focused=document.activeElement?.id;
  qfQbRenderRequests();
  if(focused?.startsWith('qb-')) document.getElementById(focused)?.focus({preventScroll:true});
};
const qfQbRenderActions=renderWorkerNegotiationActions;
renderWorkerNegotiationActions=function(quote){
  const focused=document.activeElement?.id;
  qfQbRenderActions(quote);
  const actions=document.getElementById('workerNegotiationActions');
  if(!actions) return;
  actions.insertAdjacentHTML('afterbegin',qfQbView(quote));
  const total=document.getElementById('workerRevisedAmount');
  if(total){
    total.readOnly=false;
    total.value=String(quote.amount);
    total.placeholder='Enter revised price';
    total.inputMode='numeric';
    total.dataset.qfRevision=quote.id+':'+quote.round+':'+quote.amount+':'+quote.customer_offer;
    const b=qfQbSaved(quote);
    if(b){
      const preview=document.createElement('p');
      preview.className='negotiation-amount-hint';
      preview.style.gridColumn='1 / -1';
      preview.setAttribute('aria-live','polite');
      const update=()=>{
        const amount=Number(total.value);
        preview.textContent=Number.isInteger(amount)&&amount>=qfQbFixed(quote)&&total.value
          ? 'Labour ₹'+b.labour+' · Parts ₹'+(amount-qfQbFixed(quote))+' · Other ₹'+b.other
          : 'Labour and other costs are fixed.';
      };
      total.addEventListener('input',update);
      total.closest('form').append(preview);
      update();
    }
  }
  if(focused?.startsWith('qb-')) document.getElementById(focused)?.focus({preventScroll:true});
};
const qfNoteUpdateEarnings=updateQuotationEarnings;
updateQuotationEarnings=function(input){
  qfNoteUpdateEarnings(input);
  const request=quotationRequests.find(r=>r.id===input.dataset.quoteRequest);
  const note=request && document.getElementById('quote-earn-note-'+request.id);
  if(note) note.textContent=quotationEarningsNote(input.value,request.is_emergency,request.preference_fee);
};

/* fb-1: initial and final cost breakdown */
function qfFpRows(r,c){
  if(!r || !r.breakdown) return '';
  const money=v=>(v<0?'-':'')+'&#8377;'+Math.abs(v);
  const row=(label,v)=>'<div class="'+c+'"><span>'+label+'</span><span>'+money(v)+'</span></div>';
  const head=(label,v)=>'<div class="qf-quote-heading"><strong>'+label+'</strong><strong>'+money(v)+'</strong></div>';
  const list=p=>[['Labour',Number(p.labour||0)],['Parts &amp; material',Number(p.parts||0)+Number(p.material||0)],['Other',Number(p.other||0)]]
    .map(x=>row(x[0],x[1])).join('');
  let h='';
  const q=r.quote_breakdown;
  if(q){
    const off=Number(r.quote_discount)||0;
    const fees=Number(r.old_price)-(Object.values(q).reduce((t,v)=>t+Number(v),0)-off);
    h+='<div class="qb-col">'+head('Initial quotation',Object.values(q).reduce((t,v)=>t+Number(v),0)-off)+list(q)+(off?row('Negotiation discount',-off):'')+(fees?row('Fees and discounts',fees):'')+'</div>';
  }
  if(Number(r.pricing_version)===2){
    return '<div class="qb-col">'+head('Quotation',Number(r.new_earning))+list(r.breakdown)+'</div>';
  }

  const surcharge=Number(r.new_price)-Number(r.extra);
  return h+'<div class="qb-col">'+head('Final work charges',Number(r.extra))+list(r.breakdown)+(surcharge?row('Fees and discounts',surcharge):'')+'</div>';
}

(()=>{
  const form=document.getElementById('qfWorkloadForm');
  const total=document.getElementById('qfWorkloadExtra');
  if(!form||!total) return;
  form.querySelector('label[for="qfWorkloadExtra"]').insertAdjacentHTML('beforebegin',
    '<details class="qb-drop" open><summary>Cost breakdown<span data-qb-sum>&#8377;0</span></summary><fieldset class="qb-fields" aria-label="Final work breakdown">'+
    QB_PARTS.map(([k,label])=>'<label>'+label+'<input type="number" min="0" max="100000" step="1" inputmode="numeric" placeholder="0" data-qb="fp" data-part="'+k+'"></label>').join('')+
    '</fieldset></details>');
  const sum=form.querySelector('[data-qb-sum]');
  form.addEventListener('reset',()=>{sum.textContent='\u20B90';});
  total.readOnly=true;
  form.addEventListener('input',e=>{if(e.target.dataset.qb!=='fp') return;
    const n=qfQbSum(qfQbRead('fp'))||0;
    total.value=n||'';
    sum.textContent='\u20B9'+n;
  });
})();

function qfSyncRequestsView(){
  const open=location.hash==='#requests';
  const show=open;
  const nav=document.getElementById('qfRequestsNav');
  document.getElementById('quotationRequestsSection').hidden=!show;
  document.getElementById('main').classList.toggle('qf-requests-active',show);
  if(show) nav.setAttribute('aria-current','page');
  else nav.removeAttribute('aria-current');
}
function qfShowRequests(open){
  if(!open) qfEditorRequest=null;
  if(open)qfClearRequestNotice();
  if((location.hash==='#requests')!==open){
    history.pushState(null,'',location.pathname+location.search+(open?'#requests':''));
  }
  qfSyncRequestsView();
  window.scrollTo(0,0);
}
window.addEventListener('popstate',qfSyncRequestsView);
window.addEventListener('hashchange',qfSyncRequestsView);


/* qf-wvideo-1 : worker before / after video */
function qfResetWorkerVideo(kind){
  const input=document.getElementById(kind+'VideoInput');
  const note=document.getElementById(kind+'VideoNote');
  if(input) input.value='';
  if(note) note.textContent='';
}

async function qfUploadWorkerVideo(bookingId,kind,file){
  if(!file) return;
  try{
    const problem=await qfVideoProblem(file);
    if(problem){ showToast(problem); return; }
    showToast('Uploading video, please wait...');
    const path=bookingId+'/'+kind+'.'+QF_VIDEO_TYPES[file.type];
    const {error}=await sb.storage.from('booking-videos').upload(path,file,{contentType:file.type});
    if(error) throw error;
    showToast('Video uploaded.');
  }catch(e){
    console.error(kind+' video upload:',e);
    showToast('Job updated, but video upload failed.');
  }
}

['arrival','completion'].forEach(kind=>{
  const input=document.getElementById(kind+'VideoInput');
  const note=document.getElementById(kind+'VideoNote');
  if(!input||!note) return;
  input.addEventListener('change',async()=>{
    const file=input.files[0];
    note.textContent=file?'Checking video...':'';
    if(!file) return;
    const problem=await qfVideoProblem(file);
    if(input.files[0]!==file) return;
    if(problem) input.value='';
    note.textContent=problem||'Video selected';
  });
});

/* QuickFix Phase 5 - professional disciplinary notices */
let qfPhase5NoticeBusy = false;
let qfPhase5NoticeLast = 0;
let qfPhase5NoticeOwner = '';

async function qfPhase5WorkerNotices(force=false){
  const workerId = W?.id;
  if(!workerId || qfPhase5NoticeBusy) return;

  if(qfPhase5NoticeOwner!==workerId){
    qfPhase5NoticeOwner=workerId;
    qfPhase5NoticeLast=0;
    document.getElementById('qfPhase5Notices')?.remove();
  }

  if(!force && Date.now()-qfPhase5NoticeLast<30000) return;

  const anchor = document.getElementById('cancelWarnBanner');
  if(!anchor) return;

  qfPhase5NoticeBusy=true;
  qfPhase5NoticeLast=Date.now();

  try{
    const {data,error}=await sb.from('qf_worker_job_watch_notices')
      .select('id,notice_type,message,suspension_until,created_at')
      .eq('worker_id',workerId)
      .is('acknowledged_at',null)
      .order('created_at',{ascending:false})
      .limit(20);

    if(error) throw error;
    if(W?.id!==workerId) return;

    let panel=document.getElementById('qfPhase5Notices');

    if(!panel){
      panel=document.createElement('section');
      panel.id='qfPhase5Notices';
      panel.setAttribute('aria-label','Professional notices');
      anchor.after(panel);
    }

    panel.replaceChildren();

    for(const n of data||[]){
      const card=document.createElement('div');
      card.className='cancel-warn-banner cancel-warn-severe';
      card.style.display='flex';
      card.style.flexWrap='wrap';

      const msg=document.createElement('span');
      msg.textContent=(n.notice_type==='suspension'?'Suspension: ':'Warning: ')+n.message+
        (n.suspension_until?' Until '+new Date(n.suspension_until).toLocaleString('en-IN'):'');

      const ack=document.createElement('button');
      ack.type='button';
      ack.className='mbtn-secondary';
      ack.textContent='Acknowledge';

      ack.addEventListener('click',async()=>{
        ack.disabled=true;

        try{
          const {data,error}=await sb.rpc('qf_acknowledge_job_watch_notice',{p_notice_id:n.id});
          if(error) throw error;
          if(data?.success===false) throw Error(data.message || 'Acknowledgement failed.');
          card.remove();
        }catch(e){
          showToast(e.message || 'Could not acknowledge notice.');
          ack.disabled=false;
        }
      });

      card.append(msg,ack);
      panel.append(card);
    }
  }catch(e){
    console.warn('Job Watch notices:',e.message);
  }finally{
    qfPhase5NoticeBusy=false;
  }
}
