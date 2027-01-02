/* ===== QuickFix Customer Script — extracted from index.html (Phase 5.2) ===== */

/* ── DATA LAYER ───────────────────────────────────────────── */
/* sb now comes from js/common/supabase.js, loaded before this file. */
/* Phase 5.3.3: GEOAPIFY_API_KEY now comes from js/common/config.js
   (CONFIG.GEOAPIFY_API_KEY), loaded before this file. Previously
   duplicated identically in worker-dashboard.html. */

/* Auth gate — index.html is for authenticated users only.
   getSession() is the single source of truth for whether this page is
   allowed to render. If a real session exists, qf_user/qf_role are
   populated from the actual authenticated user (queried from the `users`
   table — the real schema table, not the nonexistent `profiles`).
   If no session exists, there is no silent Guest fallback: the user is
   redirected to auth.html immediately, before any booking/worker UI runs,
   so an unauthenticated visitor can never reach a state where DB.save()
   falls through to the localStorage fallback path. */
/* Phase 5.9 hotfix: DB.bookings()/DB.save()/etc. each used to call
   sb.auth.getSession() fresh, independently of this gate. Fixing the
   gate's own race (INITIAL_SESSION) didn't fix theirs — clicking "My
   Bookings" (or the poll timer firing) in that same narrow post-login
   window could still hit an independent getSession() call before the
   client had fully synced, making real Supabase rows look empty. This
   one shared variable, updated only by onAuthStateChange, becomes the
   single source every DB.* function trusts instead of querying its own
   getSession() — since onAuthStateChange by definition never fires
   until the client is actually synced, there is no race left to hit. */
let CURRENT_SESSION = null;
let customerReady = false;
let customerAuthResolved = false;
let qfBookingDetailId=null, qfBookingRenderVersion=0;
let qfBookingReturnScroll=0, qfBookingReturnId=null;
let qfBookingRestorePending=false;

function setCustomerMode(authenticated){
  customerReady = authenticated;
  document.body.classList.toggle('qf-customer-auth', authenticated);
  document.body.classList.toggle('qf-guest', !authenticated);
  document.body.classList.remove('qf-nav-cached');
}

function requireCustomer(category=null){
  if(customerReady && CURRENT_SESSION?.user) return true;

  if(!customerAuthResolved){
    showToast('Please wait while we check your session.');
    return false;
  }

  const dialog = document.getElementById('guestAuthDialog');
  if(dialog){
    const service=CONSTANTS.SERVICE_CATEGORIES.includes(category)
      ? '&service='+encodeURIComponent(category)
      : '';

    document.getElementById('guestAuthLogin').href=
      '/auth.html?role=user&form=login'+service;

    document.getElementById('guestAuthSignup').href=
      '/auth.html?role=user&form=signup'+service;

    if(!dialog.open) dialog.showModal();
  }

  return false;
}

function qfResumeServiceIntent(){
  const url=new URL(location.href);

  if(!url.searchParams.has('service')) return;

  const category=url.searchParams.get('service');

  url.searchParams.delete('service');

  history.replaceState(
    history.state,
    '',
    url.pathname+url.search+url.hash
  );

  if(!CONSTANTS.SERVICE_CATEGORIES.includes(category)){
    return;
  }

  sst={
    catId:category,
    item:'',
    issue:''
  };

  void openBookingForRole(category);
}

sb.auth.onAuthStateChange((event, session)=>{
  if(CURRENT_SESSION?.user?.id!==session?.user?.id){
    closeQuotationResult();
    const favouriteList=document.getElementById('qfFavouriteList');
    if(favouriteList)favouriteList.textContent='';
    if(CURRENT_SESSION?.user?.id) qfResetBookingAccount();
  }
  CURRENT_SESSION = session;

  if(event === 'SIGNED_OUT'){
    if(customerReady){
      setCustomerMode(false);
      window.location.replace('/index.html');
    }

    return;
  }

  if(event !== 'INITIAL_SESSION') return;

  setTimeout(
    ()=>initializeCustomerSession(session),
    0
  );
});

async function initializeCustomerSession(session){
  /* Phase 5.9 hotfix: raw getSession() here could resolve a moment before
     the Supabase client's REST calls actually carried that session's auth
     header (same race fixed in admin.js). Any RLS-protected query fired
     in that gap — including DB.bookings()'s "auth.uid() = user_id" check
     — ran as anonymous, matched 0 rows, and made a real, still-present
     Supabase row look like it had vanished from "My Bookings" right after
     a fresh login. onAuthStateChange's INITIAL_SESSION event fires only
     once the client is fully rehydrated, removing the race entirely. */
  if(!session?.user){
    sessionStorage.clear();
    localStorage.removeItem('qf_bookings');
    customerAuthResolved = true;
    setCustomerMode(false);
    qfResumeServiceIntent();
    return;
  }

  /* Admins are tracked exclusively in the `admins` table and must
     never get a row in `users` — index.html is the customer surface,
     so an admin landing here (e.g. reusing the same browser after
     logging into admin.html) gets sent to the admin portal instead of
     being silently onboarded as a customer. */
  const role=await qfResolveRole(session.user);

  if(
    CURRENT_SESSION?.user?.id !== session.user.id
  ){
    return;
  }

  if(role==='admin' || role==='worker'){
    window.location.replace(
      qfDashboardPath(role)
    );

    return;
  }

  if(role!=='user'){
    CURRENT_SESSION=null;
    customerAuthResolved=true;

    setCustomerMode(false);

    showToast(
      'Could not verify your account. Please sign in again.'
    );

    return;
  }

  await loadPricing();
  let {data:u,error}=await sb.from('users').select('*').eq('id',session.user.id).single();
  /* Self-heal: a session can exist with no matching public.users row if
     the account was created outside the app's own signup flow (e.g. added
     directly via Supabase Auth) or the original insert never completed.
     Previously this silently fell back to a placeholder profile and let
     the user proceed — right up until DB.save()'s bookings insert failed
     with a 409/bookings_user_id_fkey violation. Upsert the missing row
     here instead, so booking never breaks downstream on a legacy/orphaned
     session. */
  if(!u || error){
    const {data:healed,error:healErr}=await sb.from('users').upsert({
      id:    session.user.id,
      email: session.user.email,
      name:  session.user.user_metadata?.name || '',
      phone: '',
      role:  'user'
    }).select('*').single();
    if(!healErr) u = healed;
  }
  const profile = u
    ? {id:u.id, email:session.user.email, name:u.name||'', phone:u.phone||'', role:u.role||'user'}
    : {id:session.user.id, email:session.user.email, name:'', phone:'', role:'user'};
  sessionStorage.setItem('qf_user', JSON.stringify(profile));
  sessionStorage.setItem('qf_role', profile.role);

  customerAuthResolved = true;
  setCustomerMode(true);

  startCustomerNegotiationSounds();
  qfResumeServiceIntent();

  /* Campaign popup (Phase 2A): show once per login session only, and
     only if an active campaign actually exists in the campaigns table.
     Flag lives in sessionStorage, which survives page refresh (so a
     refresh never re-shows it) but is wiped by signOut()'s existing
     sessionStorage.clear() and by the no-session branch above — so
     logging out and back in shows it again, exactly as specified. */
  if(
    profile.role === 'user' &&
    !sessionStorage.getItem('qf_campaign_shown')
  ){
    await _loadActiveCampaignForPopup();

    if(CAMPAIGN_SAMPLE){
      setTimeout(
        openCampaignModal,
        CONSTANTS.CAMPAIGN_POPUP_DELAY_MS
      );
    }
  }
}

/* Sign out
   - Explicitly attached to window so onclick="signOut()" resolves even if
     this script is ever loaded with defer/async/module semantics, or if a
     bundler/minifier wraps top-level declarations in a closure later.
   - Supabase sign-out wrapped in try/catch so a network error never blocks
     local cleanup and redirect.
   - Clears BOTH sessionStorage and the qf_bookings key in localStorage so
     no cached user/session/booking data survives the logout.
   - Uses location.replace() (not .href) so '/index.html' is dropped from
     browser history — pressing Back after logout cannot re-show a
     bfcache'd authenticated page or restore the previous session. */
let qfLogoutInProgress=false;

async function signOut(){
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
  closeQuotationResult();
  stopPoll();
  pendingQuotationCheckout=null;
  pendBk=null;
  document.getElementById('payModal')
    ?.classList.remove('on');
  stopCustomerQuotationRealtime();
  stopCustomerNegotiationSounds();
  try{
    await sb.auth.signOut();
  }catch(err){
    console.error('signOut: Supabase sign-out failed (continuing local cleanup):', err);
  }
  try{
    sessionStorage.clear(); /* also clears qf_campaign_shown, so the campaign popup shows again on next login */
    localStorage.removeItem('qf_bookings');
  }catch(err){
    console.error('signOut: storage cleanup failed:', err);
  }
  window.location.replace('/index.html');
}
window.signOut = signOut;

/* Signs this account out of every OTHER device; this device stays signed in. */
async function signOutOtherDevices(){
  if(!(await showConfirm('Sign out of all your other devices? This device will stay signed in.',{title:'Sign out other devices',okText:'Sign out others'}))) return;
  const {error}=await sb.auth.signOut({scope:'others'});
  showToast(error ? '⚠️ Could not sign out other devices. Please try again.' : '✅ Signed out of all other devices');
}
window.signOutOtherDevices = signOutOtherDevices;

/* ── DB: all reads/writes go to Supabase ── */
function getLocalBookings(){
  try { const raw=JSON.parse(localStorage.getItem('qf_bookings')||'[]'); return Array.isArray(raw)?raw:[]; }
  catch { return []; }
}
function setLocalBookings(list){
  localStorage.setItem('qf_bookings', JSON.stringify(Array.isArray(list)?list:[]));
}
function normalizeBookings(raw){
  if(!Array.isArray(raw)) return [];
  return raw.filter(Boolean).map(b=>({
    ...b,
    id: b.id ?? b.booking_id ?? String(Date.now()+Math.random()),
    status: b.status || CONSTANTS.BOOKING_STATUS.CONFIRMED,
    workerRole: b.workerRole || b.worker_role || 'Service',
    workerName: b.workerName || b.worker_name || 'Professional',
    workerPhone: b.workerPhone || b.worker_phone || '',
    workerEmoji: b.workerEmoji || b.worker_emoji || '🔧',
    paymentMethod: b.paymentMethod || b.payment_method || 'cash',
    passUsed: Boolean(b.passUsed ?? b.pass_used),
    passId: b.passId ?? b.pass_id ?? null,
    isEmergency: Boolean(b.isEmergency ?? b.is_emergency),
    isAdvance: Boolean(b.isAdvance ?? b.is_advance),
    rated: Boolean(b.rated),
    /* Timeline timestamps — passed through as-is from DB row */
    on_way_at:   b.on_way_at   || null,
    arrived_at:  b.arrived_at  || null,
    completed_at:b.completed_at|| null,
    accepted_at: b.accepted_at || null,
    started_at:  b.started_at  || null,
    /* Live tracking columns — worker GPS from bookings table only */
    worker_live_lat: b.worker_live_lat != null ? Number(b.worker_live_lat) : null,
    worker_live_lng: b.worker_live_lng != null ? Number(b.worker_live_lng) : null,
    worker_last_seen: b.worker_last_seen || null,
    customer_lat: b.customer_lat != null ? Number(b.customer_lat) : null,
    customer_lng: b.customer_lng != null ? Number(b.customer_lng) : null,
    /* Customer destination — resolved later via AREAS_CACHE, never geocoded */
    areaId: b.areaId ?? b.area_id ?? null,
  }));
}

const DB = {
  /* Fetch all service areas (id, name, lat, lng) for the Area dropdown */
  areas: async () => {
    const {data,error}=await sb.from('areas')
      .select('id,name,lat,lng')
      .order('name',{ascending:true})
      .abortSignal(AbortSignal.timeout(10000));

    if(error) throw error;

    return data||[];
  },

  /* Phase 6.5: fetch exactly one worker by id — used by openProfile()
     and openBooking(), which previously called DB.workers() (a full
     table SELECT * plus a get_worker_stats_bulk RPC across every
     worker) purely to .find() a single row by id. Same shape/derived
     fields as DB.workers()'s per-row mapping, computed for one row
     instead of all of them. */
  workerById: async (id) => {
    const {data:workerRows,error}=await sb.rpc(
      'get_customer_worker_profiles',
      {
        p_worker_ids:[id],
        p_available_only:false
      }
    );

    const w=workerRows?.[0];
    if(error||!w){ console.error('DB.workerById:',error?.message); return null; }
    const {data:statsRows,error:se}=await sb.rpc('get_customer_worker_stats',{p_worker_ids:[w.id]});
    if(se){ console.error('get_customer_worker_stats:',se.message); }
    const s=(statsRows||[])[0]||{};
    return {
      ...w,
      role: w.skill,
      exp:  w.exp || 'N/A',
      desc: w.bio || '',
      emoji: '🔧',
      ea:   Boolean(w.emergency_available),
      dist: w.radius || 0,
      total_jobs: s.completed_jobs ?? w.total_jobs ?? 0,
      rating: s.rating ?? w.rating ?? 0,
      reviews: s.review_count ?? 0,
      worker_score: s.worker_score ?? 0,
      svcs: getCategorySections(w.skill)
              .flatMap(sec=>sec.items)
              .map(it=>({n:it.n, p:it.p, x:it.x||0, m:it.m||1, z:it.s?1:0})),
      revs: []
    };
  },

  /* Fetch workers from Supabase, optional role filter */
  workers: async (role=null) => {
    /* workers table only — no worker_services table exists in this schema.
       Case-insensitive skill match via ilike(); only is_available=true
       workers are eligible. */
    const {data,error}=await sb.rpc(
      'get_customer_worker_profiles',
      {
        p_role:role||null,
        p_available_only:true
      }
    );
    if(error){console.error('DB.workers:',error.message);return[];}

    /* Live stats for every returned worker in ONE call — same formula as
       everywhere else (get_worker_stats), never cached workers columns.
       Feeds both the auto-match scoring below and the browse-listing
       rating/review-count display, since both read DB.workers() output. */
    const ids=(data||[]).map(w=>w.id).filter(Boolean);
    let statsById={};
    if(ids.length){
      const {data:statsRows,error:se}=await sb.rpc('get_customer_worker_stats',{p_worker_ids:ids});
      if(se){ console.error('get_customer_worker_stats:',se.message); }
      else { (statsRows||[]).forEach(s=>{ statsById[s.worker_id]=s; }); }
    }

    /* Normalise shape to match what the UI expects.
       svcs is derived from CAT_SECTIONS (existing client-side catalog,
       keyed by skill) using this worker's single `price` column as the
       displayed price for every listed service — no schema invented. */
    return (data||[]).map(w=>{
      const s=statsById[w.id]||{};
      return {
        ...w,
        role: w.skill,                 /* UI uses .role everywhere */
        exp:  w.exp || 'N/A',
        desc: w.bio || '',
        emoji: '🔧',
        ea:   Boolean(w.emergency_available),
        dist: w.radius || 0,
        total_jobs: s.completed_jobs ?? w.total_jobs ?? 0,
        rating: s.rating ?? w.rating ?? 0,
        reviews: s.review_count ?? 0,
        worker_score: s.worker_score ?? 0,
        /* Service prices come from the fixed CAT_SECTIONS catalog (the same
           source the Services page displays), NOT from workers.price.
           workers.price is a single per-worker "starting from" figure used
           elsewhere (worker card / profile), but it has no relationship to
           individual per-service prices and can be null — using it here was
           the cause of "₹null" showing in the booking dropdown. */
        svcs: getCategorySections(w.skill)
                .flatMap(sec=>sec.items)
                .map(it=>({n:it.n, p:it.p, x:it.x||0, m:it.m||1, z:it.s?1:0})),
        revs: []                       /* reviews fetched separately when needed */
      };
    });
  },

  /* Fetch all bookings for the logged-in user */
  bookings: async (strict=false) => {
    const {data:{session}}=await sb.auth.getSession();
    const user=session?session.user:null;
    if(!user){if(strict) throw Error('Session unavailable');return [];}
    const {data,error}=await sb.from('bookings')
      .select('*')
      .eq('user_id',user.id)
      .eq('hidden_by_user', false)
      .order('created_at',{ascending:false});
    if(error){console.error('DB.bookings:',error.message);if(strict) throw error;return [];}

    /* Profile photos, name, and phone all live on `workers`, not
       `bookings` — fetch in one bulk call, same pattern as
       get_worker_stats_bulk above. Never fetches document_url; that
       column is never read outside auth.html.
       IMPORTANT: neither create_booking() nor accept_booking() writes
       worker_name/worker_phone onto the bookings row — those columns
       are never populated server-side, so bookings.worker_name/
       worker_phone are always null/stale. Resolve them here from the
       live workers table instead, exactly like profile_photo_url. */
    const workerIds=[...new Set((data||[]).map(b=>b.worker_id).filter(Boolean))];
    let photoById={}, nameById={}, phoneById={};
    if(workerIds.length){
      const {data:workerRows,error:pe}=await sb.rpc(
        'get_customer_worker_profiles',
        {
          p_worker_ids:workerIds,
          p_available_only:false
        }
      );
      if(pe){ console.error('worker photo/name/phone fetch:',pe.message); }
      else {
        (workerRows||[]).forEach(w=>{
          photoById[w.id]=w.profile_photo_url||'';
          nameById[w.id]=w.name||'';
          phoneById[w.id]=w.phone||'';
        });
      }
    }

    // Retrieve OTPs through the customer-only RPC.
    const {data:otpRows,error:otpError} =
      await sb.rpc('get_my_booking_otps');

    if(otpError){
      console.error('Secure booking OTP fetch:',otpError.message);
    }

    const otpByBookingId = new Map(
      (otpError ? [] : (otpRows||[])).map(o=>[
        String(o.booking_id),o
      ])
    );

    /* Normalise DB column names → JS camelCase the UI uses */
    return normalizeBookings((data||[]).map(b=>({
      ...b,

      arrival_otp:
        otpByBookingId.get(String(b.id))?.arrival_otp || null,

      completion_otp:
        otpByBookingId.get(String(b.id))?.completion_otp || null,
      workerName:    nameById[b.worker_id]  || b.worker_name  || '',
      workerPhone:   phoneById[b.worker_id] || b.worker_phone || '',
      workerRole:    b.worker_role,
      workerEmoji:   b.worker_emoji,
      workerPhotoUrl:photoById[b.worker_id]||'',
      workerDist:    0,
      areaId:        b.area_id,
      basePrice:     b.base_price,
      quantity:      b.quantity || 1,
      jobSize:       b.job_size || 'standard',
      paymentMethod: b.payment_method,
      arrivalOtp:
        otpByBookingId.get(String(b.id))?.arrival_otp || null,

      completionOtp:
        otpByBookingId.get(String(b.id))?.completion_otp || null,
      isEmergency:   b.is_emergency,
      isAdvance:     b.is_advance,
      createdAt:     b.created_at
    })));
  },

  clearAll: async (expectedUserId) => {
    const {data:{session},error:sessionError} = await sb.auth.getSession();

    if(sessionError) throw sessionError;
    if(!session?.user || session.user.id !== expectedUserId){
      throw new Error('Please sign in again.');
    }

    const {data,error} = await sb
      .from('bookings')
      .update({hidden_by_user:true})
      .eq('user_id',session.user.id)
      .eq('hidden_by_user',false)
      .or('status.in.(Cancelled,Rejected),and(status.eq.Completed,rated.eq.true)')
      .select('id');

    if(error) throw error;

    return (data || []).length;
  },

  /* Save a single booking object to Supabase.
     Booking creation is now enforced server-side via create_booking() —
     trg_enforce_booking_insert_via_rpc rejects any direct client
     insert/upsert into bookings. create_booking() also generates the
     REAL arrival/completion OTPs itself; whatever bk.arrivalOtp/
     bk.completionOtp the caller passed in is a client-only placeholder
     and is discarded. The RPC's returned row (with the real OTPs,
     status='Pending', w_status='Pending') is written back into bk
     in place, so every caller downstream (acceptModal, confirmModal,
     arrOtpShow) ends up showing the OTP that's actually stored in the
     DB — not a value that will fail verifyOtp(). */
  save: async (bk) => {
    const {data:{session}}=await sb.auth.getSession();
    const user=session?session.user:null;
    if(!user) return false;
    const {error:userHealErr}=await sb.from('users').upsert({
      id:    user.id,
      email: user.email,
      role:  'user'
    }, { onConflict:'id', ignoreDuplicates:true });
    if(userHealErr) console.error('DB.save: users self-heal failed:', userHealErr.message);

    const {data:result, error}=await sb.rpc('create_booking', {
      p_id:             String(bk.id),
      p_worker_id:      bk.workerId||null,
      p_worker_role:    bk.workerRole||'',
      p_worker_emoji:   bk.workerEmoji||'',
      p_item_name:      bk.service,
      p_is_emergency:   bk.isEmergency||false,
      p_is_advance:     bk.isAdvance||false,
      p_date:           bk.date,
      p_time:           bk.time||'',
      p_address:        bk.address,
      p_notes:          bk.notes||'',
      p_area_id:        bk.areaId||null,
      p_customer_lat:   bk.customer_lat != null ? bk.customer_lat : null,
      p_customer_lng:   bk.customer_lng != null ? bk.customer_lng : null,
      p_payment_method: bk.paymentMethod,
      p_pass_id:        bk.passId || null,
      p_price:          bk.price,
      p_base_price:     bk.basePrice,
      p_coins_redeemed: bk.coinsRedeemed || 0,
      p_quantity:       bk.quantity || 1,
      p_job_size:       bk.jobSize || 'standard'
    });

    if(error || !result?.success){
      console.error('DB.save:', result?.error || error?.message);
      return false;
    }

    /* Write the authoritative server row back into bk so the caller's
       in-memory object (pendBk._bk) matches what's actually in the DB —
       critically the real arrival_otp/completion_otp, id, status. */
    bk.arrivalOtp    = result.arrival_otp;
    bk.completionOtp = result.completion_otp;
    bk.status         = result.status;
    bk.wStatus        = result.w_status;
    bk.createdAt       = result.created_at;



    return true;
  },

  /* Update a single field on a booking */
  update: async (id, fields) => {
    const {data:{session}}=await sb.auth.getSession();
    const user=session?session.user:null;
    if(!user) return;
    const {error}=await sb.from('bookings').update(fields).eq('id',String(id));
    if(error) console.error('DB.update:',error.message);
  },

  /* Save a review — writes rating and comment back to the booking row
   using bookings.review_rating and bookings.review_comment as required.
   Also inserts into reviews table, including selected tags. */
  saveReview: async (bkId, rating, comment, tags=[]) => {
    const {data,error} = await sb.rpc('submit_booking_review',{
      p_booking_id: String(bkId),
      p_rating: rating,
      p_comment: comment || '',
      p_tags: tags
    });

    if(error) throw error;

    return data;
  },

  /* Worker registration — saves to profiles table for now */
  saveReg: async (r) => {
    const {data:{session}}=await sb.auth.getSession();
    const user=session?session.user:null;
    if(!user) return;
    const {error}=await sb.from('profiles').upsert({
      id:    user.id,
      name:  r.rName||'',
      phone: r.rPhone||'',
      role:  'worker'
    });
    if(error) console.error('DB.saveReg:',error.message);
  }
};

/* ── WORKERS ──────────────────────────────────────────────── */
/* ── CATEGORIES ───────────────────────────────────────────── */
const CATS = [
  {id:'Electrician',  lb:'Electrician',  em:'⚡', items:[{i:'🌀',l:'Fan'},{i:'🔌',l:'Switchboard'},{i:'💡',l:'Lights'},{i:'🔋',l:'Wiring'},{i:'📦',l:'MCB/Fuse'},{i:'📷',l:'CCTV'}]},
  {id:'Plumber',      lb:'Plumber',      em:'🔧', items:[{i:'🚿',l:'Tap/Shower'},{i:'🚰',l:'Pipe Leak'},{i:'🚽',l:'Toilet'},{i:'♨️',l:'Geyser'},{i:'🪣',l:'Tank'},{i:'🕳️',l:'Drain'}]},
  {id:'Carpenter',    lb:'Carpenter',    em:'🪚', items:[{i:'🚪',l:'Door'},{i:'🪑',l:'Furniture'},{i:'🗄️',l:'Wardrobe'},{i:'🪟',l:'Window'},{i:'🛏️',l:'Bed Frame'},{i:'✨',l:'Polishing'}]},
  {id:'Painter',      lb:'Painter',      em:'🎨', items:[{i:'🏠',l:'Interior'},{i:'🏗️',l:'Exterior'},{i:'💧',l:'Waterproof'},{i:'🖌️',l:'Texture'},{i:'🔤',l:'Stencil'},{i:'🪟',l:'Window Paint'}]},
  {id:'Cleaner',      lb:'Cleaner',      em:'🧹', items:[{i:'🏡',l:'Full Home'},{i:'🍳',l:'Kitchen'},{i:'🛋️',l:'Sofa'},{i:'🚿',l:'Bathroom'},{i:'🪟',l:'Windows'},{i:'🏗️',l:'Post-Build'}]},
  {id:'Mason',        lb:'Mason',        em:'🧱', items:[{i:'🪨',l:'Tiling'},{i:'🏗️',l:'Plastering'},{i:'💧',l:'Waterproof'},{i:'🔨',l:'Wall Repair'},{i:'🧱',l:'Brick Work'},{i:'🏠',l:'Flooring'}]},
  {id:'Pest Control', lb:'Pest Control', em:'🐜', items:[{i:'🪲',l:'Cockroach'},{i:'🐜',l:'Ants'},{i:'🐀',l:'Rodents'},{i:'🪱',l:'Termites'},{i:'🦟',l:'Mosquitoes'},{i:'🛏️',l:'Bed Bugs'}]},
  {id:'Appliance Repair', lb:'Appliance Repair', em:'🔌', items:[{i:'❄️',l:'AC'},{i:'🧊',l:'Refrigerator'},{i:'🧺',l:'Washing Machine'},{i:'🍲',l:'Microwave'},{i:'♨️',l:'Geyser'},{i:'📷',l:'CCTV'}]},
  {id:'Locksmith', lb:'Locksmith', em:'🔑', items:[{i:'🔒',l:'Lock Repair'},{i:'🔐',l:'Lock Replacement'},{i:'🔑',l:'Key Duplication'},{i:'🚪',l:'Door Lock'},{i:'🗄️',l:'Cabinet Lock'},{i:'🛠️',l:'Lock Installation'}]},
  {id:'Packers & Movers', lb:'Packers & Movers', em:'📦', items:[{i:'📦',l:'Packing'},{i:'🏠',l:'Home Shifting'},{i:'🛋️',l:'Furniture Moving'},{i:'🚚',l:'Transportation'},{i:'📋',l:'Unpacking'},{i:'💪',l:'Loading/Unloading'}]},
];

/* ── HOUSEHELP SUBCATEGORIES ────────────────────────────────
   Each section has a title, and items with name + price.
   Clicking an item goes straight to the booking page
   with the service pre-selected on the nearest HH worker.
─────────────────────────────────────────────────────────── */
const HH_SECTIONS = [
  { title:'🧹 Cleaning Services', items:[
    {n:'Room Cleaning',p:99},{n:'Bathroom Cleaning',p:99},
    {n:'Kitchen Cleaning',p:129},{n:'Deep Cleaning (Full House)',p:299},{n:'Sofa / Carpet Cleaning',p:199}
  ]},
  { title:'🍽️ Kitchen Help', items:[
    {n:'Cooking Assistance',p:149},{n:'Full-time Cook (Daily)',p:399},
    {n:'Meal Prep – Weekly Batch',p:279},{n:'Utensil Washing',p:79}
  ]},
  { title:'🧺 Laundry & Ironing', items:[
    {n:'Clothes Washing',p:99},{n:'Ironing Service',p:89},{n:'Folding & Organizing',p:79}
  ]},
  { title:'🧼 General Household Help', items:[
    {n:'Dusting & Tidying',p:79},{n:'Organizing Rooms',p:99},{n:'Daily Chores Support',p:129}
  ]},
  { title:'🛒 Errands / Small Tasks', items:[
    {n:'Grocery Pickup',p:79},{n:'Market Errands',p:79},{n:'Parcel Drop / Pickup',p:69}
  ]},
  { title:'👶 Care Services', items:[
    {n:'Babysitting',p:199},{n:'Elder Care Assistance',p:249},{n:'Patient Assistance',p:229}
  ]},
  { title:'🌿 Specialized Cleaning', items:[
    {n:'Balcony Cleaning',p:99},{n:'Window Cleaning',p:129},{n:'Post-Party Cleanup',p:349}
  ]},
];

/* ── MASSAGE & WELLNESS SUBCATEGORIES ──────────────────────── */
const MW_SECTIONS = [
  { title:'💆 Body Massage', items:[
    {n:'Full Body Massage (60 min)',p:599},{n:'Full Body Massage (90 min)',p:799},
    {n:'Back & Shoulder Massage',p:349},{n:'Swedish Massage',p:649},
    {n:'Deep Tissue Massage',p:699},{n:'Aromatherapy Massage',p:749},
    {n:'Hot Stone Massage',p:849},{n:'Couple Massage (60 min)',p:999}
  ]},
  { title:'🦶 Head & Foot Massage', items:[
    {n:'Head Massage',p:199},{n:'Foot Massage',p:249},
    {n:'Head + Foot Combo',p:399},{n:'Hair Oil Massage',p:249}
  ]},
  { title:'🛁 Home Spa Services', items:[
    {n:'Home Spa Package (Full)',p:999},{n:'Aromatherapy Session',p:749},
    {n:'Detox Body Wrap',p:849},{n:'Hot Stone Therapy',p:849}
  ]},
  { title:'✨ Salon at Home – Face', items:[
    {n:'Facial (Basic)',p:399},{n:'Facial (Premium)',p:599},
    {n:'Cleanup & Glow',p:349},{n:'Tan Removal',p:299},
    {n:'Threading (Eyebrows)',p:49},{n:'Eyebrow + Upper Lip',p:79}
  ]},
  { title:'🪒 Waxing & Hair Removal', items:[
    {n:'Waxing – Full Arms',p:199},{n:'Waxing – Full Legs',p:249},
    {n:'Underarm Waxing',p:99},{n:'Full Body Wax',p:599}
  ]},
  { title:'💅 Nails & Hands', items:[
    {n:'Manicure',p:299},{n:'Pedicure',p:349},
    {n:'Manicure + Pedicure',p:549},{n:'Nail Art (per hand)',p:199}
  ]},
  { title:'💇 Hair Services', items:[
    {n:'Hair Spa',p:499},{n:'Hair Oil Massage',p:249},
    {n:'Blowdry & Styling',p:299},{n:'Keratin Treatment',p:999}
  ]},
];

const CAT_SECTIONS = {
  Electrician:[{ title:'⚡ Electrical Services', items:[
      {n:'Fan',p:149},{n:'Switchboard',p:179},{n:'Lights',p:129},{n:'Wiring',p:179},{n:'MCB/Fuse',p:149},{n:'CCTV',p:249}
    ]}],
  Plumber:[{ title:'🔧 Plumbing Services', items:[
      {n:'Tap/Shower',p:149},{n:'Pipe Leak',p:179},{n:'Toilet',p:169},{n:'Geyser',p:199},{n:'Tank',p:159},{n:'Drain',p:169}
    ]}],
  Carpenter:[{ title:'🪚 Carpentry Services', items:[
      {n:'Door',p:149},{n:'Furniture',p:199},{n:'Wardrobe',p:249},{n:'Window',p:189},{n:'Bed Frame',p:249},{n:'Polishing',p:199}
    ]}],
  Painter:[{ title:'🎨 Painting Services', items:[
      {n:'Interior',p:249},{n:'Exterior',p:299},{n:'Waterproof',p:349},{n:'Texture',p:449},{n:'Stencil',p:199},{n:'Window Paint',p:229}
    ]}],
  Cleaner:[{ title:'🧹 Cleaning Services', items:[
      {n:'Full Home',p:299},{n:'Kitchen',p:149},{n:'Sofa',p:199},{n:'Bathroom',p:129},{n:'Windows',p:129},{n:'Post-Build',p:349}
    ]}],
  'Appliance Repair':[
    { title:'❄️ AC Services', items:[
      {n:'Servicing',p:199},{n:'Gas Refill',p:179},{n:'Compressor',p:249},{n:'Installation',p:299},{n:'Water Leak',p:179},{n:'Not Cooling',p:179}
    ]},
    { title:'🔌 Other Appliance Services', items:[
      {n:'Refrigerator',p:0},{n:'Washing Machine',p:0},{n:'Microwave',p:0},{n:'Geyser',p:0},{n:'CCTV',p:0}
    ]}
  ],
  Mason:[{ title:'🧱 Masonry Services', items:[
      {n:'Tiling',p:249},{n:'Plastering',p:299},{n:'Waterproof',p:349},{n:'Wall Repair',p:179},{n:'Brick Work',p:299},{n:'Flooring',p:299}
    ]}],
  'Pest Control':[{ title:'🐜 Pest Control Services', items:[
      {n:'Cockroach',p:199},{n:'Ants',p:169},{n:'Rodents',p:199},{n:'Termites',p:249},{n:'Mosquitoes',p:169},{n:'Bed Bugs',p:199}
    ]}],
  Househelp:HH_SECTIONS,
  'Massage & Wellness':MW_SECTIONS
};

function getCategorySections(catId){
  return CAT_SECTIONS[catId] || [{ title:'Services', items:(CATS.find(c=>c.id===catId)?.items||[]).map(it=>({n:it.l,p:0})) }];
}

/* ── ADMIN-EDITABLE PRICING ──────────────────────────────────
   Built-in CAT_SECTIONS prices are only a fallback. loadPricing()
   overlays the live values from service_catalog / app_settings. */
let PRICING = { emerg:1.5, small:0.6, large:1.5 };
let SIZE_DESC = {};   /* 'skill|service' (lower case) -> [small text, standard text, large text] */

async function loadPricing(){
  try{
    const [cat,set] = await Promise.all([
      sb.from('service_catalog').select('skill,service_name,base_price,extra_unit_price,max_qty,active,allow_sizes,std_desc,small_desc,large_desc'),
      sb.from('app_settings').select('key,value')
    ]);
    if(set.data && set.data.length){
      const m={}; set.data.forEach(r=>{ m[r.key]=Number(r.value); });
      PRICING = {
        emerg:  m.emergency_multiplier ?? PRICING.emerg,
        small:  m.size_small_mult ?? PRICING.small,
        large:  m.size_large_mult ?? PRICING.large
      };
    }
    if(cat.data && cat.data.length){
      const idx={};
      cat.data.forEach(r=>{ idx[(r.skill+'|'+r.service_name).toLowerCase()]=r; });
      cat.data.forEach(r=>{ SIZE_DESC[(r.skill+'|'+r.service_name).toLowerCase()]=[r.small_desc,r.std_desc,r.large_desc]; });
      Object.entries(CAT_SECTIONS).forEach(([skill,secs])=>secs.forEach(sec=>{
        sec.items = sec.items.filter(it=>{
          const r=idx[(skill+'|'+it.n).toLowerCase()];
          if(!r) return true;
          if(!r.active) return false;
          it.p=r.base_price; it.x=r.extra_unit_price; it.m=r.max_qty; it.s=r.allow_sizes;
          return true;
        });
      }));
    }
  }catch(err){
    console.error('loadPricing failed, using built-in prices:', err);
  }
}

/* Same rounding as the database: size first, then the emergency multiplier. */
function _rnd(n){ return Math.round(Math.round(n*1e6)/1e6); }
function calcBase(unit, extra, qty, isEmergency, size){
  let raw = unit + extra*Math.max(0, qty-1);
  if(size==='small') raw = _rnd(raw*PRICING.small);
  else if(size==='large') raw = _rnd(raw*PRICING.large);
  return isEmergency ? _rnd(raw*PRICING.emerg) : raw;
}

/* Shows the Quantity dropdown only for services that have an extra-unit price. */
function syncQtyGroup(){
  const sel=document.getElementById('bkSvc'), opt=sel.options[sel.selectedIndex];
  const grp=document.getElementById('bkQtyGrp'), qs=document.getElementById('bkQty');
  if(!grp||!qs) return;
  const extra=parseInt(opt?.dataset.extra)||0, max=parseInt(opt?.dataset.max)||1;
  const key=(opt?.dataset.sname||'')+'|'+max;
  if(extra>0 && max>1){
    grp.style.display='';
    if(qs.dataset.key!==key){
      qs.innerHTML=Array.from({length:max},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join('');
      qs.dataset.key=key;
    }
  }else{
    grp.style.display='none'; qs.innerHTML=''; qs.dataset.key='';
  }
}
function getQty(){
  const grp=document.getElementById('bkQtyGrp');
  return (grp && grp.style.display!=='none') ? (parseInt(document.getElementById('bkQty').value)||1) : 1;
}
/* Shows the Job size dropdown only for services the admin allows sizes on,
   and writes the live price into each option label. */
function syncSizeGroup(){
  const sel=document.getElementById('bkSvc'), opt=sel.options[sel.selectedIndex];
  const grp=document.getElementById('bkSizeGrp'), ss=document.getElementById('bkSize'), help=document.getElementById('bkSizeHelp');
  if(!grp||!ss) return;
  if(opt?.dataset.sizes!=='1'){ grp.style.display='none'; ss.value='standard'; if(help) help.innerHTML=''; return; }
  grp.style.display='';
  const unit=parseInt(sel.value)||0, extra=parseInt(opt.dataset.extra)||0, qty=getQty(), e=isEmerg();
  /* plain-words meaning of each size for THIS service (from the admin tab) */
  const d=SIZE_DESC[(((curW&&curW.role)||'')+'|'+(opt.dataset.sname||'')).toLowerCase()]||[];
  const info={
    small:   {t:'Small',    d:d[0]||'One simple, quick task'},
    standard:{t:'Standard', d:d[1]||'The usual job for this service'},
    large:   {t:'Large',    d:d[2]||'A bigger or more complex job'}
  };
  const cur=ss.value||'standard';
  ['small','standard','large'].forEach(k=>{
    const o=ss.querySelector('option[value="'+k+'"]');
    if(o) o.textContent=info[k].t+' — ₹'+calcBase(unit,extra,qty,e,k);
  });
  if(help) help.innerHTML=['small','standard','large'].map(k=>
    '<div class="sz-row'+(k===cur?' on':'')+'"><b>'+info[k].t+'</b><span>'+escHtml(info[k].d)+'</span></div>'
  ).join('');
}
function getSize(){
  const grp=document.getElementById('bkSizeGrp');
  return (grp && grp.style.display!=='none') ? (document.getElementById('bkSize').value||'standard') : 'standard';
}

function renderCategoryPage(catId){
  const cat=CATS.find(c=>c.id===catId)||{id:catId,lb:catId,em:'',items:[]};
  document.getElementById('catBread').textContent=cat.lb;
  document.getElementById('catTitle').textContent=`${cat.em} ${cat.lb}`;
  document.getElementById('catDesc').textContent=`Select the service you need — a certified professional will be assigned near you.`;
  const sections=getCategorySections(catId);
  if(!sections.length || sections.every(sec=>!sec.items.length)){
    document.getElementById('catSections').innerHTML=`<div class="empty qf-static-padding-text-align"><div class="emptyico">🔍</div><h3>No services available</h3><p>Try another category or come back later.</p></div>`;
    return;
  }
  document.getElementById('catSections').innerHTML=sections.map(sec=>`
    <div class="hhsec">
      <div class="hhsec-title">${escHtml(sec.title)}</div>
      <div class="hhgrid">
        ${sec.items.map(it=>`
          <div class="hhbtn" onclick="bookCategoryService(${escHtml(JSON.stringify(it.n))}, ${escHtml(JSON.stringify(String(catId)))})">
            <div class="hhbtn-left">
              <div class="hhbtn-name">${escHtml(it.n)}</div>
              ${it.p?`<div class="hhbtn-price">₹${escHtml(it.p)}</div>`:''}
            </div>
            <div class="hhbtn-arrow">›</div>
          </div>`).join('')}
      </div>
    </div>`).join('');
}

function openCategory(catId){
  return openBookingForRole(catId);
}

async function bookCategoryService(serviceName, catId){
  /* Phase 6.6: only checking that SOME worker exists in this category,
     for early feedback. The job itself broadcasts to every eligible
     worker on submit — it's no longer locked to whichever worker
     happened to be nearest at click time. */
  const workers=await DB.workers(catId);
  if(!workers.length){ showToast(`⚠️ No ${catId} professionals available right now`); return; }
  sst={catId, item:serviceName, issue:''};
  openBookingForRole(catId);
}

/* ── HOURS ────────────────────────────────────────────────── */
const WS_H = 8,
      WS_M = 30,
      WE_H = 20,
      WE_M = 30;
const EROLES = CONSTANTS.EMERGENCY_SERVICE_CATEGORIES;

/* ── AREA-BASED ASSIGNMENT ────────────────────────────────────
   areas(id,name,lat,lng) + workers(area,lat,lng,radius).
   No external geocoding API — coordinates come straight from the
   areas table, selected via the booking-form Area dropdown. */
/* TODO(config): MAX_ASSIGN_KM has no value in constants.js yet — no
   authoritative source found in this repo. Until set, this evaluates
   to undefined and the distance-cap check below always fails. */
const MAX_ASSIGN_KM = CONSTANTS.MAX_ASSIGN_KM;
let AREAS_CACHE = null;   /* populated once on first booking-form open */
let AREAS_LOADING=null;
let AREAS_LOAD_FAILED=false;

/* Haversine formula — great-circle distance in km between two lat/lng points */
function haversineKm(lat1, lng1, lat2, lng2){
  if([lat1,lng1,lat2,lng2].some(v=>v===null||v===undefined||Number.isNaN(Number(v)))) return Infinity;
  const toRad=d=>d*Math.PI/180;
  const R=6371; /* Earth radius in km */
  const dLat=toRad(lat2-lat1), dLng=toRad(lng2-lng1);
  const a=Math.sin(dLat/2)**2 + Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLng/2)**2;
  return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}

/* Load areas table once and cache for the session (re-fetches if empty) */
async function loadAreas(){
  if(AREAS_CACHE?.length) return AREAS_CACHE;

  if(!AREAS_LOADING){
    AREAS_LOADING=(async()=>{
      try{
        AREAS_CACHE=await DB.areas();
        AREAS_LOAD_FAILED=false;

      }catch(err){
        console.error('DB.areas:',err);

        AREAS_CACHE=[];
        AREAS_LOAD_FAILED=true;
      }

      return AREAS_CACHE;

    })().finally(()=>{
      AREAS_LOADING=null;
    });
  }

  return AREAS_LOADING;
}

/* Given a role + selected area, return workers eligible by:
     1. skill match (case-insensitive, already done in DB.workers)
     2. is_available = true (already done in DB.workers)
     3. Haversine distance from area coords to worker coords <= worker.radius
     4. Haversine distance <= MAX_ASSIGN_KM (hard cap)
   Sorted nearest-first. Each worker gets a `.kmDist` (actual computed km). */
async function getEligibleWorkersForArea(role,area,opts={}){
  if(!area || area.id==null) return [];
  const pool=await DB.workers(role);
  const {data,error}=await sb.rpc(
    'get_customer_area_worker_distances',
    {
      p_area_id:area.id,
      p_role:role,
      p_emergency_only:Boolean(opts.emergencyOnly)
    }
  );

  if(error){
    console.error(
      'Worker distance eligibility:',
      error.message
    );

    return [];
  }

  const distances=new Map(
    (data||[]).map(row=>[
      row.worker_id,
      Number(row.distance_km)
    ])
  );

  return pool
    .filter(w=>distances.has(w.id))
    .map(w=>({
      ...w,
      kmDist:distances.get(w.id),
      withinOwnRadius:true,
      withinMaxAssign:true
    }))
    .sort((a,b)=>{
      const distDiff=a.kmDist-b.kmDist;
      if(Math.abs(distDiff)>0.5) return distDiff;
      const scoreA=Number(a.worker_score)||0;
      const scoreB=Number(b.worker_score)||0;
      if(scoreA!==scoreB) return scoreB-scoreA;
      return distDiff;
    });
}

/* getIST now comes from js/common/utils.js, loaded before this file. */
function istDateStr(){
  const d=getIST();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function isEmerg(){
  const d=getIST(), mins=d.getHours()*60+d.getMinutes();
  return mins>=WE_H*60+WE_M || mins<WS_H*60+WS_M;
}
function inWork(hhmm){
  const [h,m]=hhmm.split(':').map(Number), mins=h*60+m;
  return mins>=WS_H*60+WS_M && mins<WE_H*60+WE_M;
}
function nowSlot(){
  const d=getIST();
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}
function fmt12(hhmm){
  if(!hhmm) return '';
  const [h,m]=hhmm.split(':').map(Number);
  return `${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'}`;
}
function fmtDate(d){ return new Date(d).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}); }
function revealAt(time){
  const [h,m]=time.split(':').map(Number);
  let rh=h, rm=m-10; if(rm<0){rm+=60;rh--;} if(rh<0)rh+=24;
  return fmt12(`${String(rh).padStart(2,'0')}:${String(rm).padStart(2,'0')}`);
}
function isAdv(date,time){
  const ist=getIST(), [h,m]=time.split(':').map(Number);
  const slot=new Date(date); slot.setHours(h,m,0,0);
  return slot-ist>CONSTANTS.ADVANCE_BOOKING_REVEAL_WINDOW_MS;
}
function shouldReveal(bk){
  if(!bk.isAdvance) return true;
  const ist=getIST(), [h,m]=bk.time.split(':').map(Number);
  const slot=new Date(bk.date); slot.setHours(h,m,0,0);
  return slot-ist<=CONSTANTS.ADVANCE_BOOKING_REVEAL_WINDOW_MS;
}

/* ── CLOCK ─────────────────────────────────────────────────── */
function tickClock(){
  const d=getIST(), h=d.getHours(), m=d.getMinutes(), s=d.getSeconds();
  const str=`${String(h%12||12).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')} ${h<12?'AM':'PM'}`;
  document.getElementById('istTime').textContent=str;
  document.getElementById('emergTime').textContent=str;
  const e=isEmerg(), bar=document.getElementById('emergBar'), prev=bar.classList.contains('on');
  document.getElementById('istClock').classList.toggle('em',e);
  bar.classList.toggle('on',e);
  document.body.classList.toggle('qf-home-emergency',e);
  syncEmergFilters(e);
  if(e!==prev){
    if(isActivePage('home')) renderHomeCats();
    if(isActivePage('services')) renderServices();
    if(isActivePage('booking')) qfSyncBookingShift(e);
  }
  if(isActivePage('booking')&&e&&document.getElementById('bkDate').value!==istDateStr()) qfSyncBookingShift(e);
}
function isActivePage(id){ return document.getElementById('page-'+id).classList.contains('on'); }
function syncEmergFilters(e){
  document.querySelectorAll('#catBar .fbtn.eonly').forEach(b=>b.classList.toggle('ehide',e));
  const ab=document.querySelector('#catBar .fbtn[data-cat="all"]');
  if(ab) ab.classList.toggle('ehide',e);
  if(e){
    const ac=document.querySelector('#catBar .fbtn.on');
    if(ac&&ac.classList.contains('ehide')){
      document.querySelectorAll('#catBar .fbtn').forEach(b=>b.classList.remove('on'));
      const el=document.querySelector('#catBar .fbtn[data-cat="Electrician"]');
      if(el){el.classList.add('on'); filters.cat='Electrician';}
    }
  }
}

/* ── STATE ─────────────────────────────────────────────────── */
const filters={cat:'all',sort:'default',search:''};
let curW=null, curTab='all';
let accInt=null, accLeft=CONSTANTS.WORKER_ACCEPT_TIMEOUT_SECONDS;
let arrInt=null, arrLeft=CONSTANTS.ARRIVAL_TIMEOUT_SECONDS, arrExt=false;
let pendBk=null, pendBkId=null, otpMode=null;
let sst={catId:null,item:null,issue:''};
let pollInt=null, pollCnt=0, qrInt=null;
let revRat=0, revId=null, aadhaarData=null;
let revSelectedTags=new Set();
/* Booking payment polling: one check per PAYMENT_POLL_INTERVAL_MS, giving up
   after PAYMENT_POLL_MAX_ATTEMPTS checks. Both values live in constants.js. */
const POLL_MAX=CONSTANTS.PAYMENT_POLL_MAX_ATTEMPTS, POLL_MS=CONSTANTS.PAYMENT_POLL_INTERVAL_MS;
/* Clock initialized at the end of the script. */

/* ── BROWSER NOTIFICATIONS ────────────────────────────────────
   Native Notification API — no service worker, no push server. Only
   fires when the tab is NOT visible/focused, since a foreground toast
   already covers the visible-tab case; avoids double-notifying. */
let _notifPermissionAsked = false;
async function _ensureNotifPermission(){
  if(!('Notification' in window)) return false;
  if(Notification.permission==='granted') return true;
  if(Notification.permission==='denied') return false;
  if(_notifPermissionAsked) return false;
  _notifPermissionAsked = true;
  const perm = await Notification.requestPermission();
  return perm==='granted';
}
async function notifyIfBackground(title, body, soundKey){
  if(document.visibilityState==='visible') return; /* toast already covers this */
  const ok = await _ensureNotifPermission();
  if(!ok) return;
  try{ new Notification(window.QFIcons.plain(title), {body:window.QFIcons.plain(body), silent:true, icon:'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2214%22%20fill%3D%22%23A45D1B%22%2F%3E%3Ccircle%20cx%3D%2230%22%20cy%3D%2229%22%20r%3D%2215%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M36%2036l13%2013%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%227%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E'}); }
  catch(e){ console.error('Notification failed:', e); }
  if(soundKey) playNotifySound(soundKey);
}

/* ── HELPERS ───────────────────────────────────────────────── */
function stars(r){ return Array.from({length:5},(_,i)=>`<span class="star${i<Math.round(r)?'':' empty'}">★</span>`).join(''); }
function genOtp(){ return String(Math.floor(100000+Math.random()*900000)); }
/* closeModal now comes from js/common/utils.js, loaded before this file. */

/* ── CAMPAIGN SYSTEM (Phase 2A popup + Phase 2B Offers page) ─────
   SINGLE SOURCE OF TRUTH: both the login popup and the Offers page
   read from the same `campaigns` table through fetchActiveCampaigns()
   below. The popup takes the first (highest-priority) result; the
   Offers page renders all of them. No hardcoded data, no second
   query path. */
function _formatPrice(p){
  const n = Number(p);
  if(isNaN(n)) return '';
  return '₹' + (Number.isInteger(n) ? n : n.toFixed(2));
}

/* Phase 7 UX fix: coins-only campaigns have no ₹ price at all
   (price is 0 in the DB, per admin.js's publishCampaign()). Showing
   "₹0" there falsely implies the offer is free. This shows the real
   cost — the coin price — in the same big hero-price slot instead. */
function _formatCampaignHeroPrice(row){
  if(row.purchase_method === 'coins'){
    return `${row.coin_price} 🪙`;
  }
  return _formatPrice(row.price);
}

function _buildPerks(row){
  const visits = row.number_of_visits ?? 1;
  const perks = [`${visits} Visit${visits===1?'':'s'}${row.emergency_included ? ' (Includes Emergency Bookings)' : ''}`];
  if(row.priority_booking) perks.push('Priority Booking');
  return perks;
}

let _campaignCache = {}; /* id -> mapped campaign, populated on every fetch, used by campaignBuyPass() */

function _mapCampaignRow(row){
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    icon: (CATS.find(c => c.id.toLowerCase() === String(row.service||'').toLowerCase()) || {}).em || '🎫',
    price: _formatCampaignHeroPrice(row),
    priceValue: Number(row.price),
    perks: _buildPerks(row),
    endsAt: new Date(row.offer_end_date),
    validityDays: row.validity_days,
    totalVisits: row.number_of_visits ?? 1,
    emergencyIncluded: !!row.emergency_included,
    priorityBooking: !!row.priority_booking,
    purchaseMethod: row.purchase_method || 'gpay',
    coinPrice: Number(row.coin_price) || 0
  };
}

async function fetchActiveCampaigns(strict=false){
  const nowIso = new Date().toISOString();
  const {data, error} = await sb.from('campaigns')
    .select('*')
    .eq('status', 'active')
    .lte('offer_start_date', nowIso)
    .gt('offer_end_date', nowIso)
    .order('priority', {ascending:true})
    .order('offer_end_date', {ascending:true});

  if(error){
    console.error('fetchActiveCampaigns:', error.message);
    if(strict) throw error;
    return [];
  }
  const mapped = (data||[]).map(_mapCampaignRow);
  mapped.forEach(c => { _campaignCache[c.id] = c; });
  return mapped;
}

/* Resolves the single campaign the login popup should show, or null
   if none is currently active — in which case the popup never opens. */
let CAMPAIGN_SAMPLE = null;
async function _loadActiveCampaignForPopup(){
  const list = await fetchActiveCampaigns();
  CAMPAIGN_SAMPLE = list[0] || null;
  return CAMPAIGN_SAMPLE;
}

function openCampaignModal(){
  if(!CAMPAIGN_SAMPLE) return; /* future: no active campaign this week */
  const el = document.getElementById('campaignModal');
  if(!el) return;
  document.getElementById('campaignTitle').textContent = CAMPAIGN_SAMPLE.title;
  document.getElementById('campaignPrice').textContent = CAMPAIGN_SAMPLE.price;
  document.getElementById('campaignPerks').innerHTML =
  CAMPAIGN_SAMPLE.perks.map(p=>`<li>✓ ${escHtml(p)}</li>`).join('');
  el.classList.remove('campaign-closing');
  el.classList.add('on');
  _updateCampaignCountdown();
  clearInterval(window._campaignCountdownTimer);
  window._campaignCountdownTimer = setInterval(_updateCampaignCountdown, CONSTANTS.COUNTDOWN_TICK_MS);
}

function closeCampaignModal(){
  const el = document.getElementById('campaignModal');
  if(!el || !el.classList.contains('on')) return;
  el.classList.add('campaign-closing');
  clearInterval(window._campaignCountdownTimer);
  setTimeout(()=>{ el.classList.remove('on','campaign-closing'); }, CONSTANTS.CAMPAIGN_MODAL_CLOSE_ANIM_MS);
}

function campaignBuyPass(id){
  const campaign = id ? _campaignCache[id] : CAMPAIGN_SAMPLE;
  openPaymentModal(campaign);
}

/* ── PASS PAYMENT (Phase 2C) ──────────────────────────────────────
   DEMO MODE: _simulatePaymentProvider() is the ONLY function a real
   gateway (Razorpay/PhonePe/Stripe) needs to replace later. It takes
   one callback, onSuccess, and calls it once payment is confirmed —
   everything downstream (activatePass, UI states, timers) stays
   exactly the same regardless of how payment was actually confirmed. */
let _paymentState = { campaign:null, countdownTimer:null, demoTimer:null, expired:false, succeeded:false, secondsLeft:CONSTANTS.PASS_PAYMENT_COUNTDOWN_SECONDS };

function openPaymentModal(campaign){
  if(!campaign) return;
  const el = document.getElementById('paymentModal');
  if(!el) return;

  _clearPaymentTimers();
  _paymentState = { campaign, countdownTimer:null, demoTimer:null, expired:false, succeeded:false, secondsLeft:CONSTANTS.PASS_PAYMENT_COUNTDOWN_SECONDS };

  document.getElementById('payTitle').textContent = campaign.title;
  document.getElementById('payOk').classList.remove('on');

  const method = campaign.purchaseMethod || 'gpay';
  const gpaySection = document.getElementById('paySection');
  const coinsSection = document.getElementById('payCoinsSection');
  const methodNote = document.getElementById('payMethodNote');

  if(method === 'coins'){
    /* Phase 7: pure coin redemption — no GPay flow at all, no QR,
       no timer. activate_pass() itself does the real, atomic balance
       check + deduction; this UI is just a confirm step. */
    gpaySection.style.display = 'none';
    coinsSection.style.display = '';
    methodNote.textContent = 'This offer is redeemable with QuickCoins only.';
    _renderCoinsConfirmUI(campaign);
  } else {
    gpaySection.style.display = '';
    coinsSection.style.display = 'none';
    methodNote.textContent = 'This pass uses simulated Google Pay. No money is charged.';
    const statusEl = document.getElementById('payStatus');
    statusEl.textContent = 'Waiting for payment...';
    statusEl.classList.remove('payment-expired');
    document.getElementById('payExpiry').style.display = '';
    drawPassQR(campaign);
    _updatePaymentTimerDisplay();
    _paymentState.countdownTimer = setInterval(()=>{
      _paymentState.secondsLeft--;
      _updatePaymentTimerDisplay();
      if(_paymentState.secondsLeft <= 0) _onPaymentExpired();
    }, CONSTANTS.COUNTDOWN_TICK_MS);
    _simulatePaymentProvider(_onPaymentSuccess);
  }

  el.classList.add('on');
}

async function _renderCoinsConfirmUI(campaign){
  const balance = await _getMyQuickCoinsBalance();
  const btn = document.getElementById('payCoinsConfirmBtn');
  const info = document.getElementById('payCoinsInfo');
  info.textContent = `Redeem ${campaign.coinPrice} 🪙 for this pass (your balance: ${balance} 🪙)`;
  btn.style.display = '';
  btn.disabled = balance < campaign.coinPrice;
  btn.textContent = btn.disabled ? 'Insufficient QuickCoins' : `Redeem ${campaign.coinPrice} 🪙`;
  btn.onclick = () => _confirmCoinsPurchase(campaign);
}

async function _confirmCoinsPurchase(campaign){
  const btn = document.getElementById('payCoinsConfirmBtn');
  btn.disabled = true; btn.textContent = 'Processing…';
  const ok = await activatePass(campaign);
  if(ok){
    document.getElementById('payCoinsSection').style.display='none';
    document.getElementById('payOk').classList.add('on');
    window.QFSound?.feedback('success');
    showToast('🎉 Pass activated! Check My Passes.');
    _removeOfferCardFromGrid(campaign.id);
    setTimeout(closePaymentModal, CONSTANTS.PASS_PAYMENT_MODAL_CLOSE_DELAY_MS);
  } else {
    btn.disabled=false; btn.textContent = `Redeem ${campaign.coinPrice} 🪙`;
  }
}

function _updatePaymentTimerDisplay(){
  const t = Math.max(_paymentState.secondsLeft, 0);
  const mm = String(Math.floor(t/60)).padStart(2,'0');
  const ss = String(t%60).padStart(2,'0');
  const el = document.getElementById('payTimer');
  if(el) el.textContent = `${mm}:${ss}`;
}

/* Same QRCode library and lazy-load pattern as the booking flow's
   drawQR() — reused, not modified. Pass-specific amount/title/UPI id. */
function drawPassQR(campaign){
  qfDemoQR('payQrCont',campaign.price,'Service Pass',190);
}

function _simulatePaymentProvider(onSuccess){
  /* Phase 5.6.1: was 10000 — now CONSTANTS.DEMO_PAYMENT_PROVIDER_DELAY_MS.
     Still the one function a real gateway integration needs to replace. */
  _paymentState.demoTimer = setTimeout(()=>{
    if(_paymentState.expired || _paymentState.succeeded) return;
    onSuccess();
  }, CONSTANTS.DEMO_PAYMENT_PROVIDER_DELAY_MS);
}

function _clearPaymentTimers(){
  clearInterval(_paymentState.countdownTimer);
  clearTimeout(_paymentState.demoTimer);
}

async function _onPaymentSuccess(){
  if(_paymentState.expired || _paymentState.succeeded) return;
  _paymentState.succeeded = true;
  _clearPaymentTimers();

  document.getElementById('paySection').style.display = 'none';
  document.getElementById('payOk').classList.add('on');
  await new Promise(r=>setTimeout(r, CONSTANTS.PASS_ACTIVATION_DELAY_MS));
  const ok = await activatePass(_paymentState.campaign);
  if(ok){
    window.QFSound?.feedback('success');
    showToast('🎉 Pass activated! Check My Passes.');
    _removeOfferCardFromGrid(_paymentState.campaign.id);
  }
  setTimeout(closePaymentModal, CONSTANTS.PASS_PAYMENT_MODAL_CLOSE_DELAY_MS);
}

/* Removes a card the moment its pass is bought — same cleanup the
   countdown-expiry path already does, reused here rather than
   duplicated. */
function _removeOfferCardFromGrid(campaignId){
  clearInterval(_offerCountdownTimers[campaignId]);
  delete _offerCountdownTimers[campaignId];
  const card = document.getElementById('offer-card-'+campaignId);
  if(card) card.remove();
  const grid = document.getElementById('offersGrid');
  if(grid && !grid.children.length){
    const empty = document.getElementById('offersEmpty');
    if(empty) empty.style.display = 'flex';
  }
}

function _onPaymentExpired(){
  if(_paymentState.succeeded) return;
  window.QFSound?.feedback('error');
  _paymentState.expired = true;
  _clearPaymentTimers();
  const statusEl = document.getElementById('payStatus');
  statusEl.textContent = 'Payment Session Expired — Please try again.';
  statusEl.classList.add('payment-expired');
  document.getElementById('payExpiry').style.display = 'none';
}

function closePaymentModal(){
  _clearPaymentTimers();
  document.getElementById('paymentModal').classList.remove('on');
  const coinsSection = document.getElementById('payCoinsSection');
  if(coinsSection) coinsSection.style.display = 'none';
  const coinsBtn = document.getElementById('payCoinsConfirmBtn');
  if(coinsBtn){ coinsBtn.style.display=''; coinsBtn.disabled=false; }
}

async function activatePass(campaign){
  const {data:{session}} = await sb.auth.getSession();
  if(!session?.user) return false;

  /* Phase 6.4 — the client no longer decides visit counts, validity,
     or perks. activate_pass() re-reads the real campaigns row
     server-side. campaign.id is the only client-supplied value trusted. */
  const {data:result, error} = await sb.rpc('activate_pass', { p_campaign_id: campaign.id });

  if(error || !result?.success){
    window.QFSound?.feedback('error');
    console.error('activatePass:', result?.error || error?.message);
    showToast('⚠️ ' + (result?.error || 'Could not activate pass — please contact support.'));
    return false;
  }
  return true;
}

async function renderMyPasses(){
  const grid = document.getElementById('passesGrid');
  const empty = document.getElementById('passesEmpty');
  if(!grid || !empty) return;


  // Preserve rendered content during same-account refreshes.
  const qfOwner=CURRENT_SESSION?.user?.id||'guest';

  if(grid.dataset.qfSkeletonOwner!==qfOwner){
    grid.dataset.qfSkeletonOwner=qfOwner;

    if(!grid.querySelector('[data-qf-skeleton]')){
      grid.innerHTML="<div class=\"qf-sk-set qf-sk-grid\" data-qf-skeleton role=\"status\" aria-label=\"Loading your passes\"><div class=\"qf-sk-card\" aria-hidden=\"true\"><div class=\"qf-sk-head\"><span class=\"qf-sk-avatar\"></span><div><span class=\"qf-sk-line qf-sk-medium\" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span></div></div><span class=\"qf-sk-line \" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-medium\" aria-hidden=\"true\"></span><div class=\"qf-sk-foot\"><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span></div></div><div class=\"qf-sk-card\" aria-hidden=\"true\"><div class=\"qf-sk-head\"><span class=\"qf-sk-avatar\"></span><div><span class=\"qf-sk-line qf-sk-medium\" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span></div></div><span class=\"qf-sk-line \" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-medium\" aria-hidden=\"true\"></span><div class=\"qf-sk-foot\"><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span></div></div></div>";
    }

    empty.style.display='none';
  }

  const {data:{session}} = await sb.auth.getSession();
  if(!session?.user){ grid.innerHTML=''; empty.style.display='flex'; return; }

  const {data, error} = await sb.from('user_passes')
    .select('*')
    .eq('user_id', session.user.id)
    .order('purchase_date', {ascending:false});

  if(error){
    console.error('renderMyPasses:',error.message);
    empty.style.display = 'none';
    qfLoadError(grid,'passes',renderMyPasses);
    return;
  }
  if(!data || !data.length){
    grid.innerHTML = '';
    empty.style.display = 'flex';
    return;
  }

  const campaignIds = [...new Set(data.map(p=>p.campaign_id))];
  const {data:campaignRows} = await sb.from('campaigns').select('id,title').in('id', campaignIds);
  const titleById = {};
  (campaignRows||[]).forEach(c=>{ titleById[c.id] = c.title; });
  const fmtDate = d => new Date(d).toLocaleDateString('en-IN',{day:'2-digit',month:'short'});
  empty.style.display = 'none';
  grid.innerHTML = data.map(p => `
    <div class="offer-card">
      <h2 class="campaign-title">${escHtml(titleById[p.campaign_id] || 'Service Pass')}</h2>
<div class="pass-status pass-status-${escHtml(p.status)}">${escHtml(String(p.status).toUpperCase())}</div>
      <div class="pass-row"><span>Purchased</span><strong>${fmtDate(p.purchase_date)}</strong></div>
      <div class="pass-row"><span>Expires</span><strong>${fmtDate(p.expiry_date)}</strong></div>
      <div class="pass-row"><span>Visits Remaining</span><strong>${escHtml(p.visits_remaining)} / ${escHtml(p.total_visits)}</strong></div>
      <ul class="campaign-perks">
        ${p.emergency_included ? '<li>✓ Emergency Included</li>' : ''}
        ${p.priority_booking ? '<li>✓ Priority Booking</li>' : ''}
      </ul>
    </div>
  `).join('');
}

function _updateCampaignCountdown(){
  if(!CAMPAIGN_SAMPLE) return;
  const dEl=document.getElementById('cdDays'), hEl=document.getElementById('cdHrs'),
        mEl=document.getElementById('cdMin'), sEl=document.getElementById('cdSec');
  if(!dEl || !hEl || !mEl || !sEl) return;

  const diff = CAMPAIGN_SAMPLE.endsAt.getTime() - Date.now();
  const pad = n => String(Math.max(n,0)).padStart(2,'0');

  if(diff <= 0){
    dEl.textContent='00'; hEl.textContent='00'; mEl.textContent='00'; sEl.textContent='00';
    clearInterval(window._campaignCountdownTimer);
    return;
  }
  dEl.textContent = pad(Math.floor(diff / 86400000));
  hEl.textContent = pad(Math.floor((diff % 86400000) / 3600000));
  mEl.textContent = pad(Math.floor((diff % 3600000) / 60000));
  sEl.textContent = pad(Math.floor((diff % 60000) / 1000));
}
let _offerCountdownTimers = {};

async function _getOwnedActiveCampaignIds(strict=false){
  const {data:{session}} = await sb.auth.getSession();
  if(!session?.user) return new Set();
  const {data, error} = await sb.from('user_passes')
    .select('campaign_id')
    .eq('user_id', session.user.id)
    .eq('status', 'active');
  if(error){
    console.error('_getOwnedActiveCampaignIds:', error.message);
    if(strict) throw error;
    return new Set();
  }
  return new Set((data||[]).map(r=>r.campaign_id));
}

async function renderOffers(){
  const grid = document.getElementById('offersGrid');
  const empty = document.getElementById('offersEmpty');
  if(!grid || !empty) return;

  Object.values(_offerCountdownTimers).forEach(t=>clearInterval(t));
  _offerCountdownTimers = {};


  // Preserve rendered content during same-account refreshes.
  const qfOwner=CURRENT_SESSION?.user?.id||'guest';

  if(grid.dataset.qfSkeletonOwner!==qfOwner){
    grid.dataset.qfSkeletonOwner=qfOwner;

    if(!grid.querySelector('[data-qf-skeleton]')){
      grid.innerHTML="<div class=\"qf-sk-set qf-sk-grid\" data-qf-skeleton role=\"status\" aria-label=\"Loading offers\"><div class=\"qf-sk-card\" aria-hidden=\"true\"><div class=\"qf-sk-head\"><span class=\"qf-sk-avatar\"></span><div><span class=\"qf-sk-line qf-sk-medium\" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span></div></div><span class=\"qf-sk-line \" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-medium\" aria-hidden=\"true\"></span><div class=\"qf-sk-foot\"><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span></div></div><div class=\"qf-sk-card\" aria-hidden=\"true\"><div class=\"qf-sk-head\"><span class=\"qf-sk-avatar\"></span><div><span class=\"qf-sk-line qf-sk-medium\" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span></div></div><span class=\"qf-sk-line \" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-medium\" aria-hidden=\"true\"></span><div class=\"qf-sk-foot\"><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span></div></div></div>";
    }

    empty.style.display='none';
  }

  let allCampaigns,ownedIds;
  try{
    [allCampaigns,ownedIds]=await Promise.all([
      fetchActiveCampaigns(true),
      _getOwnedActiveCampaignIds(true)
    ]);
  }catch(err){
    console.warn('Offers load failed:',err);
    empty.style.display = 'none';
    qfLoadError(grid,'offers',renderOffers);
    return;
  }
  const campaigns = allCampaigns.filter(c => !ownedIds.has(c.id));

  if(!campaigns.length){
    grid.innerHTML = '';
    empty.style.display = 'flex';
    return;
  }

  empty.style.display = 'none';
  grid.innerHTML = campaigns.map(c => `
    <div class="offer-card" id="offer-card-${escHtml(c.id)}">
      <div class="campaign-badge">🎉 Limited Time Offer</div>
      <div class="campaign-hero">
        <div class="campaign-icon">${c.icon}</div>
        <h2 class="campaign-title">${escHtml(c.title)}</h2>
        ${c.description ? `<p class="campaign-desc">${escHtml(c.description)}</p>` : ''}
        <div class="campaign-price-amt">${escHtml(c.price)}</div>
      </div>
      <ul class="campaign-perks">
        ${c.perks.map(p=>`<li>✓ ${escHtml(p)}</li>`).join('')}
      </ul>
      <div class="campaign-countdown">
        <div class="campaign-countdown-lbl">⏳ Offer Ends In</div>
        <div class="campaign-countdown-units">
          <div class="campaign-unit"><span id="offer-d-${escHtml(c.id)}">00</span><small>Days</small></div>
          <div class="campaign-unit"><span id="offer-h-${escHtml(c.id)}">00</span><small>Hrs</small></div>
          <div class="campaign-unit"><span id="offer-m-${escHtml(c.id)}">00</span><small>Min</small></div>
          <div class="campaign-unit"><span id="offer-s-${escHtml(c.id)}">00</span><small>Sec</small></div>
        </div>
      </div>
      <div class="campaign-actions">
        <button class="btn bp campaign-buy" onclick="campaignBuyPass(${escHtml(JSON.stringify(String(c.id)))})">⚡ ${c.purchaseMethod==='coins' ? `Redeem ${c.coinPrice} 🪙` : 'Buy Pass'}</button>
      </div>
    </div>
  `).join('');

  campaigns.forEach(c=>{
    _updateOfferCountdown(c);
    _offerCountdownTimers[c.id] = setInterval(()=>_updateOfferCountdown(c), 1000);
  });
}

function _updateOfferCountdown(c){
  const dEl=document.getElementById('offer-d-'+c.id), hEl=document.getElementById('offer-h-'+c.id),
        mEl=document.getElementById('offer-m-'+c.id), sEl=document.getElementById('offer-s-'+c.id);
  if(!dEl){ clearInterval(_offerCountdownTimers[c.id]); return; }

  const diff = c.endsAt.getTime() - Date.now();
  const pad = n => String(Math.max(n,0)).padStart(2,'0');

  if(diff <= 0){
    clearInterval(_offerCountdownTimers[c.id]);
    delete _offerCountdownTimers[c.id];
    const card = document.getElementById('offer-card-'+c.id);
    if(card) card.remove();
    const grid = document.getElementById('offersGrid');
    if(grid && !grid.children.length){
      document.getElementById('offersEmpty').style.display = 'flex';
    }
    return;
  }
  dEl.textContent = pad(Math.floor(diff / 86400000));
  hEl.textContent = pad(Math.floor((diff % 86400000) / 3600000));
  mEl.textContent = pad(Math.floor((diff % 3600000) / 60000));
  sEl.textContent = pad(Math.floor((diff % 60000) / 1000));
}

function openPhotoLightbox(url){
  if(!url) return;
  document.getElementById('photoLightboxImg').src=url;
  document.getElementById('photoLightbox').classList.add('on');
}
/* markErr now comes from js/common/utils.js, loaded before this file. */
/* showToast now comes from js/common/toast.js, loaded before this file. */

/* ── NAV ───────────────────────────────────────────────────── */
let _customerBookingPollBusy=false;
let _customerBookingPollLastRun=0;

async function refreshCustomerBookings(force=false){
  const userId=CURRENT_SESSION?.user?.id;

  if(
    !userId ||
    !navigator.onLine ||
    _customerBookingPollBusy ||
    !document.getElementById('page-bookings')
      ?.classList.contains('on')
  ) return;

  const interval=document.hidden
    ? 15000
    : CONSTANTS.CUSTOMER_BOOKING_POLL_INTERVAL_MS;

  if(
    !force &&
    Date.now()-_customerBookingPollLastRun<interval
  ) return;

  _customerBookingPollBusy=true;
  _customerBookingPollLastRun=Date.now();

  try{
    const all=normalizeBookings(await DB.bookings(true));

    if(
      CURRENT_SESSION?.user?.id!==userId ||
      !document.getElementById('page-bookings')
        ?.classList.contains('on')
    ) return;

    updateTrackingMaps(all);

    const snapshot=all.map(
      b=>JSON.stringify([b.id,b.status,shouldReveal(b),b.price,b.arrival_otp,b.completion_otp,b.workload_revision,b.qf_paid_at,b.arrival_photo_url,b.completion_photo_url])
    ).join('|');

    if(window._bookingSnapshot!==snapshot){
      await renderBookings();
      window._bookingSnapshot=snapshot;
    }

    _checkNotifiableTransitions(all);
  }catch(err){
    console.warn('[QuickFix] Customer booking refresh:',err);
  }finally{
    _customerBookingPollBusy=false;
  }
}

function goPage(id,fromHistory=false){
  if(id !== 'home' && !requireCustomer()) return;
  /* Phase 6.6: booking no longer lets a customer browse and pick an
     individual worker — jobs are broadcast to every eligible worker,
     first to accept gets it. Services (browse workers) is retired;
     any leftover entry point redirects Home instead of rendering it. */
  if(id==='services') id='home';

  const detailId=id==='bookings' && fromHistory
    ? history.state?.qfBookingDetail || null : null;
  const wasDetail=qfBookingDetailId!==null;

  if(wasDetail && id==='bookings' && fromHistory && !detailId){
    qfBookingRestorePending=true;
  }

  if(id!=='bookings' || !fromHistory){
    qfBookingRestorePending=false;
    qfBookingReturnId=null;
    qfBookingReturnScroll=0;
  }

  qfSetBookingView(detailId);

  if(!fromHistory && history.state?.qfBookingDetail){
    if(history.state.qfCustomerPage===id){
      qfClearBookingHistoryDetail();
    }
  }

  document.querySelectorAll('.page').forEach(p=>p.classList.remove('on'));
  document.querySelectorAll('.nl[data-pg]').forEach(l=>l.classList.remove('on'));

  const pg=document.getElementById('page-'+id);
  if(!pg) return;

  if(!fromHistory && history.state?.qfCustomerPage!==id){
    const state={...history.state,qfCustomerPage:id};
    delete state.qfBookingDetail;

    if(history.state?.qfCustomerPage==='booking' &&
       ['requests','bookings'].includes(id)){
      history.replaceState(state,'');
    }else{
      history.pushState(state,'');
    }
  }

  pg.classList.add('on');

  if(id==='booking'){
    qfSyncBookingShift(isEmerg());
    startAreaAvailabilityRefresh();
  }else{
    stopAreaAvailabilityRefresh();
  }

  const b=document.querySelector(`.nl[data-pg="${id}"]`);
  if(b) b.classList.add('on');
  if(!qfBookingRestorePending) window.scrollTo({top:0,behavior:'smooth'});
  if(id==='services') renderServices();
  if(id==='home'){ renderHomeCats(); }
  if(id==='bookings'){
    renderBookings();
    _ensureNotifPermission();
  }
  if(id==='requests'){
    loadCustomerRequests();
    startCustomerQuotationRealtime();
    _ensureNotifPermission();
  }else{
    stopCustomerQuotationRealtime();
  }
  if(id==='favourites') void qfRenderFavourites();
  if(id==='account') renderAccount();
  if(id==='wallet') void qfLoadWalletPage();
  if(id==='househelp') renderHousehelp();
  if(id==='offers') renderOffers();
  if(id==='passes') renderMyPasses();
  if(id!=='offers'){
    Object.values(_offerCountdownTimers).forEach(t=>clearInterval(t));
    _offerCountdownTimers = {};
  }

  clearInterval(window._bookingPoll);
  window._bookingPoll=null;

  if(id==='bookings'){
    _customerBookingPollLastRun=0;

    window._bookingPoll=setInterval(
      refreshCustomerBookings,
      CONSTANTS.CUSTOMER_BOOKING_POLL_INTERVAL_MS
    );
  }
}

/* Fires a background notification on the same "observed transition"
   pattern already used for QuickCoins/pass-consumption — never on
   first sighting, only on an actual change witnessed this session. */
function qfOtpTick(){
  if(document.hidden){document.addEventListener('visibilitychange',qfOtpTick,{once:true});return;}
  document.querySelector('.qf-tick-bg')?.remove();
  const d=document.createElement('div');
  d.className='qf-tick-bg';
  d.setAttribute('role','status');
  d.innerHTML='<div class="qf-tick-card"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" transform="rotate(-90 50 50)"/><path d="M30 50L44 64L72 36" pathLength="1"/></svg><strong>OTP verified</strong></div>';
  document.body.appendChild(d);
  setTimeout(()=>d.remove(),2000);
}
const _notifLastStatus = new Map();
function _checkNotifiableTransitions(all){
  all.forEach(b=>{
    const prev = _notifLastStatus.get(b.id);
    if(prev===undefined){ _notifLastStatus.set(b.id, b.status); return; }
    if(prev!==b.status){
      if(b.status===CONSTANTS.BOOKING_STATUS.ARRIVED) qfOtpTick();
      if(b.status===CONSTANTS.BOOKING_STATUS.ACCEPTED){
        playNotifySound('customer:booking:'+CURRENT_SESSION?.user?.id+':'+b.id+':accepted');
        notifyIfBackground('Professional Assigned! 🔧', `A ${b.workerRole} has accepted your booking.`);
      } else if(b.status===CONSTANTS.BOOKING_STATUS.ARRIVED){
        notifyIfBackground('Professional Has Arrived 📍', 'Your professional is at your location.', 'customer:booking:'+CURRENT_SESSION?.user?.id+':'+b.id+':arrived');
      } else if(b.status===CONSTANTS.BOOKING_STATUS.COMPLETED){
        notifyIfBackground('Job Completed ✅', 'The professional has completed the service — don\'t forget to rate it!', 'customer:booking:'+CURRENT_SESSION?.user?.id+':'+b.id+':completed');
      }
    }
    _notifLastStatus.set(b.id, b.status);
  });
}
/* Account dropdown (desktop). Closes on outside click, Escape, or choosing an item. */
function toggleAcctMenu(ev){
  if(ev) ev.stopPropagation();
  const box=document.getElementById('navAcct'), btn=document.getElementById('navAcctBtn');
  const open=box.classList.toggle('open');
  btn.setAttribute('aria-expanded', open?'true':'false');
}
function closeAcctMenu(){
  const box=document.getElementById('navAcct'), btn=document.getElementById('navAcctBtn');
  if(box) box.classList.remove('open');
  if(btn) btn.setAttribute('aria-expanded','false');
}
document.addEventListener('click', function(e){
  const box=document.getElementById('navAcct');
  if(box && !box.contains(e.target)) closeAcctMenu();
  else if(e.target.closest && e.target.closest('#navAcctMenu .nl')) closeAcctMenu();
});
document.addEventListener('keydown', function(e){ if(e.key==='Escape') closeAcctMenu(); });
function toggleMenu(){
  const open=document.getElementById('navLinks').classList.toggle('open');
  document.getElementById('navOverlay').classList.toggle('on',open);
  if(!open) closeAcctMenu();
}
// Responsive-only addition: close the mobile hamburger menu after a nav item is tapped.
// Does not alter navigation behavior, IDs, or any existing handler — purely closes the panel.
document.querySelectorAll('#navLinks a, #navLinks button').forEach(function(el){
  if(el.id==='navAcctBtn') return;
  el.addEventListener('click', function(){
    document.getElementById('navLinks').classList.remove('open');
    document.getElementById('navOverlay').classList.remove('on');
    closeAcctMenu();
  });
});
function qfBookNow(){
  if(!requireCustomer()) return;

  goPage('home');

  requestAnimationFrame(()=>{
    const target=document.getElementById('hpCatTitle');

    if(!target||!isActivePage('home')) return;

    target.focus({preventScroll:true});

    target.scrollIntoView({
      behavior:window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches
        ? 'auto'
        : 'smooth',
      block:'start'
    });
  });
}

function goBack(){ sst.catId?goPage('smart'):goPage('services'); }
async function doSearch(){
  const input = document.getElementById('homeSearch');
  const raw = input.value.trim();

  if(!raw){
    showToast('Please enter a service to search.');
    input.focus();
    return;
  }

  const normalize = value => value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g,' ')
    .trim();

  const query = normalize(raw);

  const keywords = {
    'Electrician': [
      'electrician','electrical','fan','ceiling fan',
      'switch','switchboard','light','lights','bulb',
      'wiring','socket','mcb','fuse','power cut',
      'short circuit','exhaust fan'
    ],

    'Plumber': [
      'plumber','plumbing','tap','shower','pipe',
      'pipe leak','leakage','toilet','flush',
      'drain','water tank','blocked drain','faucet',
      'water leakage'
    ],

    'Carpenter': [
      'carpenter','carpentry','furniture','wood',
      'door','wardrobe','bed','table','chair',
      'cabinet','wooden','polishing'
    ],

    'Painter': [
      'painter','painting','paint','wall painting',
      'interior painting','exterior painting',
      'texture','wall colour','wall color'
    ],

    'Cleaner': [
      'cleaner','cleaning','deep cleaning',
      'house cleaning','home cleaning',
      'bathroom cleaning','kitchen cleaning',
      'sofa cleaning','carpet cleaning',
      'window cleaning'
    ],

    'Mason': [
      'mason','masonry','tiles','tiling',
      'plastering','brick','wall repair',
      'flooring','cement','construction',
      'waterproofing'
    ],

    'Pest Control': [
      'pest','pest control','cockroach',
      'cockroaches','ants','rats','rodents',
      'termites','mosquitoes','bed bugs'
    ],

    'Appliance Repair': [
      'appliance','appliance repair','ac',
      'air conditioner','air conditioning',
      'ac repair','ac servicing','ac installation',
      'fridge','refrigerator','washing machine',
      'microwave','geyser','compressor',
      'gas refill','cctv'
    ],

    'Locksmith': [
      'locksmith','lock','key','door lock',
      'lock repair','key duplication',
      'lock replacement','lost key'
    ],

    'Packers & Movers': [
      'packers','movers','packing','moving',
      'shifting','home shifting','relocation',
      'transportation','unpacking'
    ],

    'Househelp': [
      'househelp','house help','maid',
      'housemaid','domestic help','cook',
      'cooking','laundry','ironing',
      'utensil washing','babysitting',
      'elder care','household chores'
    ],

    'Massage & Wellness': [
      'massage','wellness','spa','salon',
      'facial','waxing','manicure','pedicure',
      'hair spa','threading','body massage'
    ]
  };

  const matches = Object.entries(keywords)
    .map(([category, terms]) => {
      const score = Math.max(
        0,
        ...[category,...terms].map(term => {
          const word = normalize(term);

          if(query === word){
            return 1000 + word.length;
          }

          if(` ${query} `.includes(` ${word} `)){
            return word.length;
          }

          if(query.length>=2 && (
            word.startsWith(query) ||
            word.split(' ').some(part=>part.startsWith(query))
          )){
            return 1;
          }

          return 0;
        })
      );

      return {category, score};
    })
    .filter(item => item.score > 0)
    .sort((a,b) => b.score - a.score);


  if(!matches.length){
    showToast('Service not found. Please select a service category.');
    input.focus();
    return;
  }

  if(matches.length > 1 &&
     matches[0].score === matches[1].score){
    showToast('Multiple services matched. Please be more specific.');
    input.focus();
    return;
  }

  const category = matches[0].category;

  if(isEmerg() && !EROLES.includes(category)){
    showToast(
      'Choose a service marked 24/7 during emergency hours.'
    );
    return;
  }

  sst = {
    catId: category,
    item: '',
    issue: ''
  };

  await openBookingForRole(category);

  input.value = '';
}

/* ── HOME ──────────────────────────────────────────────────── */
const CAT_ICO={'Electrician':'i-bolt','Plumber':'i-wrench','Carpenter':'i-hammer','Painter':'i-roller','Cleaner':'i-broom','Mason':'i-bricks','Pest Control':'i-bug','Appliance Repair':'i-plug','Locksmith':'i-key','Packers & Movers':'i-box','Househelp':'i-home','Massage & Wellness':'i-heart'};
const catIco=id=>`<svg class="ic" aria-hidden="true"><use href="#${CAT_ICO[id]||'i-wrench'}"/></svg>`;
function renderHomeCats(){
  document.body.classList.toggle('qf-home-emergency',isEmerg());
  document.getElementById('homeCats').inert=false;
}
document.getElementById('homeCats').addEventListener('keydown',function(ev){
  if(ev.key!=='Enter'&&ev.key!==' ') return;
  const c=ev.target.closest('.catc'); if(!c) return;
  ev.preventDefault(); c.click();
});
/* ── HOUSEHELP PICKER ──────────────────────────────────────── */
function renderHousehelp(){
  document.getElementById('hhSections').innerHTML=HH_SECTIONS.map(sec=>`
    <div class="hhsec">
      <div class="hhsec-title">${escHtml(sec.title)}</div>
      <div class="hhgrid">
        ${sec.items.map(it=>`
          <div class="hhbtn" onclick="bookHousehelp(${escHtml(JSON.stringify(it.n))},${escHtml(JSON.stringify(it.p))})">
            <div class="hhbtn-left">
              <div class="hhbtn-name">${escHtml(it.n)}</div>
              <div class="hhbtn-price">₹${escHtml(it.p)}</div>
            </div>
            <div class="hhbtn-arrow">›</div>
          </div>`).join('')}
      </div>
    </div>`).join('');
}

async function bookHousehelp(serviceName, price){
  const workers=await DB.workers('Househelp');
  if(!workers.length){ showToast('⚠️ No Househelp professionals available right now'); return; }
  sst={catId:'Househelp', item:serviceName, issue:''};
  openBookingForRole('Househelp');
}

/* ── MASSAGE & WELLNESS ──────────────────────────────────── */
/* ── SMART SEARCH (other categories) ───────────────────────── */

async function renderStep(step){
  drawStepBar(step);
  const cat=CATS.find(c=>c.id===sst.catId);
  ['ss1','ss2','ss3'].forEach((id,i)=>document.getElementById(id).style.display=(i+1===step)?'':'none');

  if(step===1){
    document.getElementById('ss1').innerHTML=`<div class="ibox">
      <h3>${cat.em} What needs attention?</h3><p>Select the item or area that needs service</p>
      <div class="igrid">${cat.items.map(it=>`<div class="ibtn${sst.item===it.l?' sel':''}" onclick="pickItem(${escHtml(JSON.stringify(String(it.l)))})"><span class="ii">${it.i}</span>${it.l}</div>`).join('')}</div>
      ${sst.item?`<button class="btn bp bfull qf-static-margin-top-3" onclick="renderStep(2)">Next: Describe Issue →</button>`:''}</div>`;
  }

  if(step===2){
    document.getElementById('ss2').innerHTML=`<div class="ibox">
      <h3>📝 Describe the issue</h3><p>Tell us what's wrong with your <strong>${escHtml(sst.item)}</strong> in simple words</p>
      <div class="fg"><textarea class="finput qf-static-resize" id="issueText" rows="4" placeholder="e.g. My fan makes a noise and spins slowly…">${escHtml(sst.issue)}</textarea></div>
      <div class="qf-static-display-gap-5">
        <button class="btn bo" onclick="renderStep(1)">← Back</button>
        <button class="btn bp qf-static-flex-justify-content" onclick="runSearch()">🔍 Find Professionals →</button>
      </div></div>`;
  }

  if(step===3){
    sst.issue=document.getElementById('issueText')?.value||sst.issue;
    const e=isEmerg();
    /* DB.workers() already filters is_available=true server-side */
    let pool=await DB.workers(sst.catId);
    if(e) pool=pool.filter(w=>w.ea);
    pool.sort((a,b)=>a.dist-b.dist);
    const noW=pool.length===0;
    const nearest=pool[0];
    document.getElementById('ss3').innerHTML=
      (e?`<div class="ebanner"><div class="ebi">🚨</div><div><h3>Emergency Hours (8:30 PM – 8:30 AM IST)</h3><p>Requests go to eligible emergency professionals, subject to availability.</p></div></div>`:'')+
      (noW?`<div class="hnotice emerg"><span class="hi">⚠️</span><div><strong>No professionals available right now</strong><br/>Please try again shortly or choose a different category.</div></div>`:'')+
      `<div class="ibox qf-static-margin-bottom-4">
        <div class="qf-static-font-size-color-21">Your request:</div>
        <strong>${cat.em} ${escHtml(sst.item)}</strong>
        ${sst.issue?`<div class="qf-static-font-size-color-22">"${escHtml(sst.issue)}"</div>`:''}
        <button class="btn bo qf-static-margin-top-font-size" onclick="renderStep(2)">✏️ Edit</button>
      </div>
      <div class="qf-static-background-border-radius-2">
        <div class="qf-static-font-size-margin-bottom-2">📋</div>
        <h3 class="qf-static-font-size-font-weight-8">Ready to Book</h3>
        <p class="qf-static-font-size-color-23">
          ${noW?'No professionals available in your area right now.'
            :`${pool.length} professional${pool.length!==1?'s':''} available · Nearest is <strong>${nearest.dist} km</strong> away`}
        </p>
        <button class="btn${e?' be':' bp'} blg bfull"
          ${noW?'disabled style="opacity:.5;cursor:not-allowed"':'onclick="openBookingFromSmart()"'}>
          ${noW?'⚠️ No Professionals Available':e?'🚨 Request Emergency Professional':'📅 Continue to Booking'}
        </button>
      </div>`;
  }
}

function pickItem(l){ sst.item=l; renderStep(1); }
function runSearch(){ sst.issue=document.getElementById('issueText')?.value.trim()||''; renderStep(3); }
async function openBookingFromSmart(){
  const e=isEmerg();
  let pool=await DB.workers(sst.catId);
  if(e) pool=pool.filter(w=>w.ea);
  if(!pool.length){ showToast('⚠️ No professionals available right now.'); return; }
  openBookingForRole(sst.catId);
}

function drawStepBar(cur){
  const steps=['Select Item','Describe Issue','Results'];
  document.getElementById('stepBar').innerHTML=steps.map((s,i)=>{
    const n=i+1, cls=n<cur?'done':n===cur?'cur':'', lc=n<cur?'done':'';
    return `<div class="snode ${cls}"><div class="snum">${n<cur?'✓':n}</div>${s}</div>${n<steps.length?`<div class="sline ${lc}"></div>`:''}`;
  }).join('');
}

/* ── WORKER CARD ──────────────────────────────────────────── */
function wCard(w){
  const e=isEmerg()&&w.ea;
  return `<div class="wcard${e?' ec':''}" onclick="openProfile(${escHtml(JSON.stringify(w.id))})">
    ${w.ea?`<div class="webadge"><span class="bdg bge">🚨 24/7</span></div>`:''}
    <div class="wtop">
      <div class="wav">🔒</div>
      <div class="wmeta">
        <div class="wanon">Identity revealed after booking</div>
        <div class="wrole${e?' er':''}">${w.emoji} ${escHtml(w.role)}</div>
        <div class="wstars">
  ${stars(Number(w.rating || 0))}
  <span class="rnum">
    ${Number(w.rating || 0).toFixed(1)}
    (${escHtml(w.total_jobs || 0)} jobs)
  </span>
</div>
      </div>
    </div>
    <div class="wdesc">
  ${escHtml(w.skill || w.role)}
</div>
    <div class="wfoot">
      <div>
  <div class="wprice">
    ₹${escHtml(w.basePrice || w.base_price || 149)}
    <span>/ visit</span>
  </div>

  <div class="wmeta2">
    📍 ${escHtml(w.dist ?? 5)} km away · ${escHtml(w.experience || w.exp || 0)} yrs
  </div>
</div>
      <button class="btn${e?' be':' bp'}" onclick="event.stopPropagation();openBooking(${escHtml(JSON.stringify(w.id))})">Book</button>
    </div>
  </div>`;
}

/* ── SERVICES PAGE ────────────────────────────────────────── */
function setFilter(type,val,btn){
  filters[type]=val;
  btn.closest('.fbar').querySelectorAll('.fbtn').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on');
  applyFilters();
}
/* Phase 6.5: svcSearch fires oninput on every keystroke, and
   renderServices() -> DB.workers() does a full workers SELECT * plus
   a get_worker_stats_bulk RPC call each time it runs. Typing an
   11-letter word previously fired 11 full fetches. Debounced to one
   fetch, 300ms after the user stops typing. */
let _applyFiltersDebounce=null;
function applyFilters(){
  clearTimeout(_applyFiltersDebounce);
  _applyFiltersDebounce=setTimeout(()=>{
    filters.search=document.getElementById('svcSearch').value.toLowerCase();
    renderServices();
  }, 300);
}

async function renderServices(){
  const e=isEmerg();
  let ws=await DB.workers();
  if(e) ws=ws.filter(w=>EROLES.includes(w.role)&&w.ea);
  else if(filters.cat!=='all') ws=ws.filter(w=>w.role===filters.cat);
  if(filters.search) ws=ws.filter(w=>w.role.toLowerCase().includes(filters.search)||w.desc.toLowerCase().includes(filters.search));
  if(filters.sort==='rating') ws.sort((a,b)=>b.rating-a.rating);
  if(filters.sort==='price-asc') ws.sort((a,b)=>a.price-b.price);
  if(filters.sort==='price-desc') ws.sort((a,b)=>b.price-a.price);
  const note=e?`<div class="qf-static-grid-column-font-size">🚨 Emergency Hours — Eligible emergency professionals shown (8:30 PM – 8:30 AM IST)</div>`:'';
  document.getElementById('svcCount').textContent=`Showing ${ws.length} professional${ws.length!==1?'s':''}`;
  document.getElementById('svcGrid').innerHTML=note+(ws.length===0?`<div class="empty qf-static-grid-column"><div class="emptyico">🔍</div><h3>No results</h3><p>Try different filters.</p></div>`:ws.map(wCard).join(''));
}

/* ── PROFILE ──────────────────────────────────────────────── */
async function openProfile(id){
  const w=await DB.workerById(id); if(!w) return;
  curW=w;
  document.getElementById('profBread').textContent=w.role+' Professional';
  document.getElementById('profContent').innerHTML=`
    <div class="profhero">
      <div class="pav">🔒</div>
      <div class="pinf">
        <div class="pnm">Identity revealed after booking</div>
        <div class="prl">${w.emoji} ${escHtml(w.role)}${w.ea?' &nbsp;<span class="bdg bge">🚨 24/7</span>':''}</div>
        <div class="qf-static-display-align-items-5">${stars(w.rating)}<span class="qf-static-font-size-color-5">${escHtml(w.rating)} · ${escHtml(w.reviews)} reviews</span></div>
        <span class="bdg bgn">✔ Verified</span>&nbsp;<span class="bdg bgg">📞 Name &amp; contact after booking</span>
        <div class="qf-static-margin-top-font-size-2">📍 ${escHtml(w.dist)} km away</div>
        <div class="pstats">
          <div class="pstat"><strong>${escHtml(w.exp)}</strong><span>Experience</span></div>
          <div class="pstat"><strong>${escHtml(w.reviews)}</strong><span>Reviews</span></div>
          <div class="pstat"><strong>See services</strong><span>Pricing</span></div>
          <div class="pstat"><strong>${escHtml(w.rating)}★</strong><span>Rating</span></div>
        </div>
      </div>
      <div class="qf-static-align-self"><button class="btn bp blg" onclick="openBooking(${escHtml(JSON.stringify(w.id))})">📅 Book Service</button></div>
    </div>
    <div class="csec"><div class="cst">📖 About</div><p class="qf-static-font-size-color-24">${escHtml(w.desc)} With ${escHtml(w.exp)} of experience, has served 200+ satisfied customers.</p></div>
    <div class="csec"><div class="cst">🛠 Services &amp; Pricing</div><ul class="svlist">${w.svcs.map(s=>`<li class="svitem"><span class="svnm">${escHtml(s.n)}</span><span class="svpr">₹${escHtml(s.p)}</span></li>`).join('')}</ul></div>
    <div class="csec"><div class="cst">💬 Reviews (${w.revs.length})</div><div class="revlist">${w.revs.map(r=>`<div class="revcard"><div class="revhdr"><span class="revauth">${escHtml(r.a)}</span><span>${stars(Number(r.s)||0)}</span></div><p class="revtxt">${escHtml(r.t)}</p></div>`).join('')}</div></div>`;
  goPage('profile');
}

/* ── MY ACCOUNT (the logged-in user's own profile) ───────────
   Separate from openProfile()/#page-profile above, which shows a
   WORKER's public profile to a customer browsing services. This is
   the customer's own account: name/email/phone/saved address,
   booking history, and password change. */
async function openAccount(){
  goPage('account');
}

async function renderAccount(){
  const det=document.getElementById('acctDetails');
  det.innerHTML="<div class=\"qf-sk-set\" data-qf-skeleton role=\"status\" aria-label=\"Loading account details\"><div class=\"qf-sk-card\" aria-hidden=\"true\"><div class=\"qf-sk-head\"><span class=\"qf-sk-avatar\"></span><div><span class=\"qf-sk-line qf-sk-medium\" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span></div></div><span class=\"qf-sk-line \" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-medium\" aria-hidden=\"true\"></span><div class=\"qf-sk-foot\"><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span><span class=\"qf-sk-line qf-sk-short\" aria-hidden=\"true\"></span></div></div></div>";

  const {data:{session}}=await sb.auth.getSession();
  if(!session?.user){ det.textContent='Could not load account details.'; return; }

  const {data:u,error}=await sb.from('users').select('*').eq('id',session.user.id).single();
  if(error||!u){
    det.textContent='Could not load account details.';
  } else {
    det.innerHTML=`
      <div><strong>Name:</strong> ${escHtml(u.name||'—')}</div>
      <div><strong>Email:</strong> ${escHtml(u.email||session.user.email||'—')}</div>
      <div><strong>Phone:</strong> ${escHtml(u.phone||'—')}</div>
      <div><strong>Saved Address:</strong> ${escHtml(u.saved_address||'—')}</div>`;
  }
  const acctUsernameEl=document.getElementById('acctUsername');
  if(acctUsernameEl) acctUsernameEl.value = u?.email || session.user.email || '';

  const bc=document.getElementById('acctBookings');
  let all;
  try{all=await DB.bookings(true);}
  catch(err){
    qfLoadError(document.getElementById('acctBookings'),'booking history',renderAccount);
    return;
  }
  if(!all.length){
    bc.innerHTML=`<div class="empty"><div class="emptyico qf-service-icon"><svg class="ic" aria-hidden="true"><use href="#i-cal"/></svg></div><h3>No bookings yet</h3><p>Your bookings will appear here.</p></div>`;
    return;
  }
  const sorted=[...all].sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0));
  bc.innerHTML=`<div class="bklist">${sorted.map(b=>`
    <div class="bkitem">
      <div class="bkico">${escHtml(b.workerEmoji||'🔧')}</div>
      <div class="bkdet">
        <div class="bktit">${escHtml(b.service||'Service')}</div>
        <div class="bkmeta"><span>${fmtDate(b.date)}</span><span>${fmt12(b.time)}</span></div>
      </div>
      <div class="bkst"><span class="bdg bgg">${escHtml(b.status||'—')}</span></div>
    </div>`).join('')}</div>`;
}

function openQuickWallet(){goPage('wallet');}
async function qfLoadWalletPage(){
  void qfLoadLoyaltyWallet();
  for(const id of ['wBalance','wEarned','wRedeemed','wBookings'])document.getElementById(id).textContent='--';
  const {data:{session}}=await sb.auth.getSession();
  if(!session?.user) return;

  const {data:u,error}=await sb.from('users').select('quickcoins_balance,quickcoins_earned,quickcoins_redeemed,total_completed_bookings').eq('id',session.user.id).single();
  if(error||!u||CURRENT_SESSION?.user?.id!==session.user.id) return;
  document.getElementById('wBalance').textContent=(u.quickcoins_balance ?? 0);
  document.getElementById('wEarned').textContent=(u.quickcoins_earned ?? 0);
  document.getElementById('wRedeemed').textContent=(u.quickcoins_redeemed ?? 0);
  document.getElementById('wBookings').textContent=(u.total_completed_bookings ?? 0);
}
window.openQuickWallet = openQuickWallet;

async function changeAccountPassword(){
  const pw=document.getElementById('acctNewPw').value;
  const cpw=document.getElementById('acctConfirmPw').value;
  const msg=document.getElementById('acctPwMsg');
  msg.textContent='';

  if(!pw||pw.length<CONSTANTS.MIN_PASSWORD_LENGTH){
    msg.innerHTML=`<p class="qf-static-color-font-size-3">Password must be at least 6 characters.</p>`;
    return;
  }
  if(pw!==cpw){
    msg.innerHTML=`<p class="qf-static-color-font-size-3">Passwords do not match.</p>`;
    return;
  }

  const {error}=await sb.auth.updateUser({password:pw});
  if(error){
    msg.innerHTML=`<p class="qf-static-color-font-size-3">${escHtml(error.message)}</p>`;
    return;
  }
  msg.innerHTML=`<p class="qf-static-color-font-size-4">✅ Password updated successfully.</p>`;
  document.getElementById('acctNewPw').value='';
  document.getElementById('acctConfirmPw').value=''
}

/* Phase 6.6: broadcast-model booking entry point. Unlike openBooking(id)
   below (still present, still used by openProfile()'s "Book Service"
   button as a legacy direct-book path), this never fetches or locks a
   specific worker — curW holds only role/emoji/pricing context, which
   updatePrice()/onAreaChange()/initiateBooking() already read
   generically via curW.role, not curW.id. */
const QF_UTENSIL_WORKLOADS=Object.freeze({
  light:'Light',
  regular:'Regular',
  heavy:'Heavy'
});

function qfUtensilRequest(category,workload,people,description,work,clothes){
  if(category!=='Househelp') return {ok:true,notes:description};
  const w=String(work).split(',').filter(Boolean);
  const bad=(field,error)=>({ok:false,field,error});
  if(!w.length) return bad('bkHhWork','Select at least one type of work.');
  const parts=[];
  if(w.includes('utensils')){
    if(!Object.hasOwn(QF_UTENSIL_WORKLOADS,workload)) return bad('bkUtensilWorkload','Select the utensil washing workload.');
    parts.push('Utensil washing: '+QF_UTENSIL_WORKLOADS[workload]);
  }
  if(w.includes('clothes')){
    if(!clothes) return bad('bkClothesCount','Select the number of clothes.');
    parts.push('Clothes washing: '+clothes);
  }
  if(w.includes('veg')) parts.push('Vegetable cutting');
  if(w.includes('other')) parts.push('Other (see description)');
  if(w.some(x=>x!=='other')){
    const n=Number(people);
    if(!/^[0-9]+$/.test(String(people).trim())||n<1||n>1000) return bad('bkUtensilPeople','Enter number of people from 1 to 1000.');
    parts.push('People: '+n);
  }
  const notes=parts.join(' | ')+'\n\n'+description;
  if(notes.length>1000) return bad('bkNotes','Please shorten your description.');
  return {ok:true,notes};
}
const QF_CLEANING_WORKLOADS=Object.freeze({light:'Light',regular:'Regular',deep:'Deep'});
function qfCleaningRequest(category,workload,rooms,description,bathrooms,hall,kitchen){
  if(category!=='Cleaner') return {ok:true,notes:description};
  const bad=(field,error)=>({ok:false,field,error});
  if(!Object.hasOwn(QF_CLEANING_WORKLOADS,workload)) return bad('bkCleaningWorkload','Select the cleaning workload.');
  const valid=v=>/^[0-9]+$/.test(String(v).trim())&&Number(v)<=1000;
  if(!valid(rooms)) return bad('bkCleaningAreas','Enter number of rooms (0 or more).');
  if(!valid(bathrooms)) return bad('bkCleaningBathrooms','Enter number of bathrooms (0 or more).');
  if(!['Yes','No'].includes(hall)) return bad('bkCleaningHall','Select Yes or No for the hall.');
  if(!['Yes','No'].includes(kitchen)) return bad('bkCleaningKitchen','Select Yes or No for the kitchen.');
  if(!Number(rooms)&&!Number(bathrooms)&&hall==='No'&&kitchen==='No') return bad('bkCleaningAreas','Select at least one area to clean.');
  const notes='Cleaning | Rooms: '+Number(rooms)+' | Bathrooms: '+Number(bathrooms)+' | Hall: '+hall+' | Kitchen: '+kitchen+' | Workload: '+QF_CLEANING_WORKLOADS[workload]+'\n\n'+description;
  if(notes.length>1000) return bad('bkNotes','Please shorten your description.');
  return {ok:true,notes};
}function qfSyncCleaningFields(category,reset){
  const active=category==='Cleaner';
  document.getElementById('bkCleaningFields').hidden=!active;
  for(const id of ['bkCleaningWorkload','bkCleaningAreas','bkCleaningBathrooms','bkCleaningHall','bkCleaningKitchen']){
    const el=document.getElementById(id);
    el.disabled=!active; el.required=active;
    if(reset||!active){el.value='';el.classList.remove('err');}
  }
}

function qfSyncUtensilFields(category,reset=false){
  qfSyncCleaningFields(category,reset);

  const group=document.getElementById('bkUtensilFields');
  const workload=document.getElementById('bkUtensilWorkload');
  const peopleGroup=document.getElementById('bkUtensilPeopleGrp');
  const people=document.getElementById('bkUtensilPeople');

  const active=category==='Househelp';

  if(reset||!active){
    workload.value='';
    people.value='';
    workload.classList.remove('err');
    people.classList.remove('err');
  }

  group.style.display=active?'':'none';
  workload.disabled=!active;
  workload.required=active;

  const hidden=document.getElementById('bkHhWork');
  const clothes=document.getElementById('bkClothesCount');
  if(reset||!active){hidden.value='';clothes.value='';}
  const work=hidden.value.split(',').filter(Boolean);
  document.querySelectorAll('.hhw').forEach(c=>{c.checked=work.includes(c.value);});
  const show=(el,box,on)=>{box.style.display=on?'':'none';el.disabled=!on;el.required=on;};
  show(workload,workload.closest('.fg'),active&&work.includes('utensils'));
  show(clothes,document.getElementById('bkClothesGrp'),active&&work.includes('clothes'));
  show(people,peopleGroup,active&&work.some(x=>x!=='other'));
}
const BOOKING_DRAFT_TTL_MS=2*60*1000;

const BOOKING_DRAFT_FIELDS=[
  'bkUtensilWorkload',
  'bkUtensilPeople',
  'bkCleaningWorkload',
  'bkCleaningAreas',
  'bkCleaningBathrooms','bkCleaningHall','bkCleaningKitchen','bkHhWork','bkClothesCount',
  'bkNotes',
  'bkAddr',
  'bkArea',
  'bkDate',
  'bkTime',
  'bkRecurrence'
];

let _bookingDraftCategory=null;

function bookingDraftKey(category,userId=CURRENT_SESSION?.user?.id){
  if(!userId || !category) return null;
  return `qf_booking_draft:${userId}:${category}`;
}

function saveBookingDraft(){
  if(!isBookingPageActive() || !_bookingDraftCategory) return;

  const key=bookingDraftKey(_bookingDraftCategory);
  if(!key) return;

  const fields={};

  for(const id of BOOKING_DRAFT_FIELDS){
    fields[id]=document.getElementById(id)?.value || '';
  }

  if(isEmerg()){
    fields.bkDate='';
    fields.bkTime='';
  }

  try{
    sessionStorage.setItem(key,JSON.stringify({
      updatedAt:Date.now(),
      fields
    }));
  }catch(err){
    console.warn('Booking draft save failed:',err);
  }
}

function clearBookingDraft(category,userId=CURRENT_SESSION?.user?.id){
  const key=bookingDraftKey(category,userId);
  if(!key) return;

  try{
    sessionStorage.removeItem(key);
  }catch(err){
    console.warn('Booking draft cleanup failed:',err);
  }
}

function restoreBookingDraft(category){
  const key=bookingDraftKey(category);
  if(!key) return;

  try{
    const raw=sessionStorage.getItem(key);
    if(!raw) return;

    const draft=JSON.parse(raw);

    if(
      !Number.isFinite(draft?.updatedAt) ||
      !draft.fields ||
      Date.now()-draft.updatedAt>=BOOKING_DRAFT_TTL_MS
    ){
      clearBookingDraft(category);
      return;
    }

    const fields=draft.fields;

    for(const id of [
      'bkUtensilWorkload',
      'bkUtensilPeople',
      'bkCleaningWorkload',
      'bkCleaningAreas',
      'bkCleaningBathrooms','bkCleaningHall','bkCleaningKitchen','bkHhWork','bkClothesCount',
      'bkNotes',
      'bkAddr',
      'bkArea',
      'bkRecurrence'
    ]){
      const el=document.getElementById(id);
      if(el && typeof fields[id]==='string'){
        el.value=fields[id];
      }
    }

    if(!isEmerg()){
      const date=document.getElementById('bkDate');
      const savedDate=fields.bkDate;

      if(
        typeof savedDate==='string' &&
        savedDate>=date.min &&
        savedDate<=date.max
      ){
        date.value=savedDate;
      }

      buildSlots();

      const time=document.getElementById('bkTime');

      if(
        date.value &&
        Array.from(time.options).some(
          option=>option.value===fields.bkTime
        )
      ){
        time.value=fields.bkTime;
      }

      onTimeChange();
    }
  }catch(err){
    clearBookingDraft(category);
    console.warn('Booking draft restore failed:',err);
  }
}

function handleBookingDraftChange(event){
  if(BOOKING_DRAFT_FIELDS.includes(event.target?.id)){
    saveBookingDraft();
  }
}

document.querySelectorAll('.hhw').forEach(box=>box.addEventListener('change',()=>{
  document.getElementById('bkHhWork').value=Array.from(document.querySelectorAll('.hhw:checked'),c=>c.value).join(',');
  qfSyncUtensilFields(curW?.role);
  saveBookingDraft();
}));
document.addEventListener('input',handleBookingDraftChange);
document.addEventListener('change',handleBookingDraftChange);

/* ── SERVICE-SPECIFIC BOOKING PLACEHOLDERS ─────────────────── */
const BOOKING_PROBLEM_PLACEHOLDERS=Object.freeze({
  'Electrician':'Example: My ceiling fan runs at full speed, but the airflow is very low.',
  'Plumber':'Example: My kitchen tap is leaking even when it is fully closed.',
  'Carpenter':'Example: My wardrobe door is loose and does not close properly.',
  'Painter':'Example: The paint on my bedroom walls is peeling and needs repainting.',
  'Cleaner':'Example: My kitchen needs deep cleaning to remove grease and stains.',
  'Househelp':'Example: Cook lunch for 4 people and iron 20 clothes.',
  'Mason':'Example: There are cracks in my wall that need repair.',
  'Pest Control':'Example: There are cockroaches in my kitchen, especially at night.',
  'Appliance Repair':'Example: My AC needs servicing, my refrigerator is not cooling, or my washing machine is leaking.',
  'Locksmith':'Example: My main door lock is jammed and the key is difficult to turn.',
  'Packers & Movers':'Example: I need help packing and moving my household items to a new address.'
});

function updateBookingProblemPlaceholder(category){
  const notes=document.getElementById('bkNotes');
  if(!notes) return;

  notes.placeholder=Object.prototype.hasOwnProperty.call(BOOKING_PROBLEM_PLACEHOLDERS,category)
    ? BOOKING_PROBLEM_PLACEHOLDERS[category]
    : 'Describe the issue you need help with...';
}


let qfRebookChecking=false;

async function qfRebookProfessional(bookingId){
  if(qfRebookChecking||!requireCustomer()) return;

  qfRebookChecking=true;

  const uid=CURRENT_SESSION?.user?.id;

  try{
    const {data:offer,error}=await sb.rpc(
      'get_preferred_booking_offer',
      {p_booking_id:String(bookingId)}
    );

    if(error) throw error;

    if(CURRENT_SESSION?.user?.id!==uid) return;

    if(!offer?.success){

      if(offer?.category && await showConfirm(
        offer.error+'. Start a normal request instead?',
        {
          title:'Professional unavailable',
          okText:'Normal request'
        }
      )){
        if(CURRENT_SESSION?.user?.id===uid){
          await openBookingForRole(offer.category);
        }
      }else if(!offer?.category){
        showToast(offer?.error||'Booking unavailable.');
      }

      return;
    }

    await openBookingForRole(
      offer.category,
      {
        ...offer,
        bookingId:String(bookingId),
        userId:uid
      }
    );

  }catch(error){
    showToast(error.message||'Unable to check professional availability.');
  }finally{
    qfRebookChecking=false;
  }
}

async function openBookingForRole(catId,preference=null){ qfPickPhotos(null);

  if(!CONSTANTS.SERVICE_CATEGORIES.includes(catId)){
    showToast('Please select a valid service category.');
    return;
  }

  if(isEmerg() && !EROLES.includes(catId)){
    showToast(
      'Choose a service marked 24/7 during emergency hours.'
    );
    return;
  }

  if(!requireCustomer(catId)) return;

  _bookingDraftCategory=null;

  const cat=CATS.find(c=>c.id===catId);
  const emoji=cat?cat.em:'🔧';
  const label=cat?cat.lb:catId;

  updateBookingProblemPlaceholder(catId);
  curW={
    role: catId,
    emoji: emoji,
    svcs: [],
    preference
  };
  const e=isEmerg();
  document.getElementById('bkBread').textContent=label;
  document.getElementById('bkCategory').value=label;
  qfSyncUtensilFields(catId,true);
  document.getElementById('bkWorkerInfo').innerHTML=`
    <div class="qf-static-display-align-items-6">
      <div class="qf-static-width-height-4 qf-service-icon">${catIco(catId)}</div>
      <div>
        <div class="qf-static-font-weight-font-size">${escHtml(label)} Service</div>
        <div class="qf-static-font-size-color-25">Your request will be sent to nearby eligible professionals. Compare their quotations and choose the professional that suits you best.</div>
      </div>
    </div>`;

  if(preference){

    const info=document.getElementById('bkWorkerInfo'); info.firstElementChild.classList.add('qf-preferred-info');

    const description=info.querySelector(
      '.qf-static-font-size-color-25'
    );

    description.textContent=
      'Request only '+preference.worker_name+
      '. Preference fee: ₹'+preference.preference_fee+
      '. Pay only after agreeing to the quotation. QuickPass is not available for this request.';

    const normal=document.createElement('button');

    normal.type='button';
    normal.className='btn bo qf-preferred-form-fallback';
    normal.textContent='Use any professional instead';
    normal.onclick=()=>openBookingForRole(catId);

    info.append(normal);
  }

  const sel=document.getElementById('bkSvc');
  sel.innerHTML='';
  document.getElementById('bkNotes').value=sst.issue || '';
  const tg=document.getElementById('bkTimeGrp');
  if(e){ tg.style.display='none'; document.getElementById('bkTime').value=nowSlot(); }
  else { tg.style.display=''; buildSlots(); document.getElementById('bkTime').value=''; }

  const today=istDateStr();
  const maxDt=getIST(); maxDt.setDate(maxDt.getDate()+30);
  const maxStr=`${maxDt.getFullYear()}-${String(maxDt.getMonth()+1).padStart(2,'0')}-${String(maxDt.getDate()).padStart(2,'0')}`;
  document.getElementById('bkDate').min=today;
  document.getElementById('bkDate').max=maxStr;
  document.getElementById('bkDate').value='';
  syncBkDate(e);
  document.getElementById('bkAddr').value='';
  await populateAreaDropdown();
  document.getElementById('bkAreaNote').textContent='';
  document.getElementById('bkNotice').innerHTML=e?`<div class="hnotice emerg"><span class="hi">🚨</span><div><strong>Emergency Hours Active (8:30 PM – 8:30 AM IST)</strong><br/>Your request will be sent to nearby emergency-available professionals. A 1.5× emergency multiplier will apply to the final agreed service price. Date and time are set to now automatically.</div></div>`:'';
  document.getElementById('bkRecurrence').value='';

  restoreBookingDraft(catId);
  qfSyncUtensilFields(catId);
  qfSyncRecurrence();
  _bookingDraftCategory=catId;

  setBkBtn(e); updatePrice(); goPage('booking');
}

/* ── BOOKING PAGE ─────────────────────────────────────────── */
async function openBooking(id){ qfPickPhotos(null);
  const w=await DB.workerById(id); if(!w) return;
  return openBookingForRole(w.role);
}

async function openLegacyBooking(id){
  const w=await DB.workerById(id); if(!w) return;
  _bookingDraftCategory=null;
  curW=w;
  const e=isEmerg();

  updateBookingProblemPlaceholder(w.role);
  qfSyncUtensilFields(w.role,true);

  document.getElementById('bkBread').textContent=w.role;
  document.getElementById('bkWorkerInfo').innerHTML=`
    <div class="qf-static-display-align-items-6">
      <div class="qf-static-width-height-4">${w.emoji}</div>
      <div>
        <div class="qf-static-font-weight-font-size">${escHtml(w.role)} Service</div>
        <div class="qf-static-font-size-color-25">Nearest professional · ${escHtml(w.dist)} km radius</div>
        ${w.ea?'<span class="bdg bge qf-static-margin-top-display">🚨 Emergency Available</span>':''}
      </div>
      <div class="qf-static-margin-left-text-align">
  <div class="qf-static-display-justify-content-3">
    ${stars(w.rating)}
  </div>
  <span class="qf-static-font-size-color-26">
    🔒 Identity hidden
  </span>
</div>
    </div>`;

  const sel=document.getElementById('bkSvc');
  sel.innerHTML=w.svcs.map(s=>`<option value="${escHtml(s.p)}" data-sname="${escHtml(s.n)}" data-extra="${escHtml(s.x||0)}" data-max="${escHtml(s.m||1)}" data-sizes="${escHtml(s.z||0)}">${escHtml(s.n)} — ₹${escHtml(s.p)}</option>`).join('');
  if(sst.item){
    const kw=sst.item.toLowerCase();
    let best=-1, bscore=-1;
    for(let i=0;i<sel.options.length;i++){
      const sn=sel.options[i].dataset.sname.toLowerCase();
      const sc=sn===kw?4:sn.includes(kw)?3:sn.startsWith(kw)?2:sn.split(' ').some(w=>w.startsWith(kw))?1:0;
      if(sc>bscore){bscore=sc;best=i;}
    }
    if(best>=0&&bscore>0) sel.selectedIndex=best;
    if(sst.issue) document.getElementById('bkNotes').value=sst.issue;
  } else { document.getElementById('bkNotes').value=''; }

  const tg=document.getElementById('bkTimeGrp');
  if(e){ tg.style.display='none'; document.getElementById('bkTime').value=nowSlot(); }
  else { tg.style.display=''; buildSlots(); document.getElementById('bkTime').value=''; }

  const today=istDateStr();
  const maxDt=getIST(); maxDt.setDate(maxDt.getDate()+30);
  const maxStr=`${maxDt.getFullYear()}-${String(maxDt.getMonth()+1).padStart(2,'0')}-${String(maxDt.getDate()).padStart(2,'0')}`;
  document.getElementById('bkDate').min=today;
  document.getElementById('bkDate').max=maxStr;
  document.getElementById('bkDate').value='';
  document.getElementById('bkAddr').value='';
  await populateAreaDropdown();
  document.getElementById('bkAreaNote').textContent='';
  document.getElementById('bkNotice').innerHTML=e?`<div class="hnotice emerg"><span class="hi">🚨</span><div><strong>Emergency Hours Active (8:30 PM – 8:30 AM IST)</strong><br/>Professional dispatched immediately. Date and time are set to now automatically.</div></div>`:'';
  document.getElementById('bkRecurrence').value='';
  qfSyncRecurrence();
  setBkBtn(e); updatePrice(); goPage('booking');
}

/* Emergency bookings are always "now": lock the date to today's IST date.
   Normal bookings keep the date picker free. */
function syncBkDate(e){
  const d=document.getElementById('bkDate'), tag=document.getElementById('bkDateAuto');
  if(e){
    const t=istDateStr();
    d.min=t; d.max=t; d.value=t; d.disabled=true;
    d.classList.remove('err');
  } else {
    const max=getIST();
    max.setDate(max.getDate()+30);

    d.min=istDateStr();
    d.max=max.getFullYear()+'-'+
      String(max.getMonth()+1).padStart(2,'0')+'-'+
      String(max.getDate()).padStart(2,'0');

    d.disabled=false;

    if(d.value&&(d.value<d.min||d.value>d.max)) d.value='';
  }
  if(tag) tag.style.display=e?'':'none';
  qfSyncRecurrence();
}

function qfSyncRecurrence(){
  const select=document.getElementById('bkRecurrence');
  const note=document.getElementById('bkRecurrenceHint');

  if(!select||!note) return;

  const time=document.getElementById('bkTime').value;

  const preferred=Boolean(curW?.preference);
  const blocked=preferred || isEmerg() ||
    Boolean(time&&!inWork(time));

  if(blocked) select.value='';

  select.disabled=blocked;

  note.textContent=preferred ? 'Preferred professional requests are one-time only.' : blocked
    ? 'Repeat bookings are unavailable during emergency hours.'
    : '';
}

function setBkBtn(e){
  const b=document.getElementById('bkBtn');
  b.innerHTML=e?'<svg class="ic" aria-hidden="true"><use href="#i-alert"/></svg> Request Emergency Quotations':'<svg class="ic" aria-hidden="true"><use href="#i-req"/></svg> Request Quotations';
  b.className=`btn ${e?'be':'bp'} bfull blg`;
}

/* ── AREA DROPDOWN (area-based assignment) ───────────────────
   Populates from the areas table — no external geocoding API.
   Selected area's lat/lng drive Haversine-based worker matching. */
async function populateAreaDropdown(preserveSelection=false){
  const sel=document.getElementById('bkArea');
  const note=document.getElementById('bkAreaLoadStatus');
  const retry=document.getElementById('bkAreaRetry');

  const previous=preserveSelection?sel.value:'';

  sel.disabled=true;
  retry.style.display='none';

  sel.replaceChildren(new Option('Loading areas…',''));
  note.textContent='Loading service areas…';

  const areas=await loadAreas();

  if(!areas.length){
    sel.replaceChildren(
      new Option(
        AREAS_LOAD_FAILED
          ? 'Could not load areas'
          : 'No service areas available',
        ''
      )
    );

    note.textContent=AREAS_LOAD_FAILED
      ? 'Could not load service areas. Please retry.'
      : 'No service areas are currently configured.';

    retry.style.display='inline-flex';
    return;
  }

  sel.replaceChildren(
    new Option('Select your area…','')
  );

  areas.forEach(a=>{
    sel.add(new Option(String(a.name),String(a.id)));
  });

  if(areas.some(a=>String(a.id)===previous)){
    sel.value=previous;
  }

  sel.disabled=false;
  note.textContent='';
  sel.classList.remove('err');
}

let _areaAvailabilityTimer=null;
let _areaAvailabilityVersion=0;
let _areaAvailabilityPending=false;

let _areaAvailabilityKey='';
let _areaAvailabilityEmptyCount=0;
let _areaAvailabilityEmptySince=null;

let _areaAvailabilityPendingSince=0;
let _areaAvailabilityLastStartAt=0;
let _areaAvailabilityQuickTimer=null;

const AREA_AVAILABILITY_REFRESH_MS=10000;
const AREA_AVAILABILITY_CONFIRM_MS=30000;
const AREA_AVAILABILITY_PENDING_MAX_MS=12000;
const AREA_AVAILABILITY_MIN_GAP_MS=3000;
const AREA_AVAILABILITY_EMPTY_RECHECK_MS=5000;
const AREA_AVAILABILITY_EMPTY_FAST_WINDOW_MS=60000;

function isBookingPageActive(){
  return document.getElementById('page-booking')
    ?.classList.contains('on')===true;
}

function _clearAreaAvailabilityQuickTimer(){
  if(_areaAvailabilityQuickTimer!==null){
    clearTimeout(_areaAvailabilityQuickTimer);
    _areaAvailabilityQuickTimer=null;
  }
}

/* A request that never settles must not block refreshes forever. */
function _isAreaAvailabilityPending(){
  if(!_areaAvailabilityPending) return false;

  if(
    Date.now()-_areaAvailabilityPendingSince>=
    AREA_AVAILABILITY_PENDING_MAX_MS
  ){
    _areaAvailabilityVersion++;
    _areaAvailabilityPending=false;
    _areaAvailabilityPendingSince=0;
    return false;
  }

  return true;
}

/* While no professional is visible yet, recheck sooner than the regular
   10 s cycle (for a bounded time) so availability turns green as soon as
   a worker's fresh GPS is published. */
function _scheduleAreaAvailabilityQuickRecheck(){
  if(_areaAvailabilityQuickTimer!==null) return;

  _areaAvailabilityQuickTimer=setTimeout(()=>{
    _areaAvailabilityQuickTimer=null;

    if(!isBookingPageActive() || document.hidden) return;

    const sel=document.getElementById('bkArea');

    if(sel?.value && curW?.role){
      void onAreaChange(true);
    }
  },AREA_AVAILABILITY_EMPTY_RECHECK_MS);
}

function stopAreaAvailabilityRefresh(){
  if(_areaAvailabilityTimer!==null){
    clearInterval(_areaAvailabilityTimer);
    _areaAvailabilityTimer=null;
  }

  _clearAreaAvailabilityQuickTimer();

  _areaAvailabilityVersion++;
  _areaAvailabilityPending=false;
  _areaAvailabilityPendingSince=0;
  _areaAvailabilityLastStartAt=0;

  _areaAvailabilityKey='';
  _areaAvailabilityEmptyCount=0;
  _areaAvailabilityEmptySince=null;
}

function startAreaAvailabilityRefresh(){
  stopAreaAvailabilityRefresh();

  void onAreaChange();

  _areaAvailabilityTimer=setInterval(()=>{
    if(!isBookingPageActive()){
      stopAreaAvailabilityRefresh();
      return;
    }

    if(document.hidden || _isAreaAvailabilityPending()) return;

    const sel=document.getElementById('bkArea');

    if(sel?.value && curW?.role){
      void onAreaChange(true);
    }
  },AREA_AVAILABILITY_REFRESH_MS);
}

async function onAreaChange(background=false){
  const sel=document.getElementById('bkArea');
  const note=document.getElementById('bkAreaNote');

  if(!sel || !note || !isBookingPageActive()) return;

  /* Availability text is intentionally not shown (distances are shown with
     the quotations). Keep the note empty and skip the background RPC
     polling. Set to true to bring the note and its rechecks back. */
  const AREA_NOTE_ENABLED=false;

  if(!AREA_NOTE_ENABLED){
    note.textContent='';
    return;
  }

  const areaId=sel.value;
  const role=curW?.role;
  const emergencyOnly=isEmerg();

  const availabilityKey=JSON.stringify([
    areaId,
    role,
    emergencyOnly
  ]);

  const contextChanged=
    availabilityKey!==_areaAvailabilityKey;

  /* Background refreshes (timer, focus, visibility, online) never overlap
     an in-flight request and are de-duplicated when events arrive in a
     burst. Only the availability note is ever written — the booking form
     fields are never touched. */
  if(background && !contextChanged){
    if(_isAreaAvailabilityPending()) return;

    if(
      Date.now()-_areaAvailabilityLastStartAt<
      AREA_AVAILABILITY_MIN_GAP_MS
    ) return;
  }

  const version=++_areaAvailabilityVersion;

  if(contextChanged){
    _areaAvailabilityKey=availabilityKey;
    _areaAvailabilityEmptyCount=0;
    _areaAvailabilityEmptySince=null;
    _clearAreaAvailabilityQuickTimer();
  }

  if(!areaId || !role){
    _areaAvailabilityPending=false;
    _areaAvailabilityPendingSince=0;
    _areaAvailabilityEmptyCount=0;
    _areaAvailabilityEmptySince=null;
    note.textContent='';
    return;
  }

  const isCurrent=()=>
    version===_areaAvailabilityVersion &&
    isBookingPageActive() &&
    sel.value===areaId &&
    curW?.role===role &&
    isEmerg()===emergencyOnly;

  _areaAvailabilityPending=true;
  _areaAvailabilityPendingSince=Date.now();
  _areaAvailabilityLastStartAt=Date.now();
  _clearAreaAvailabilityQuickTimer();

  if(!background || contextChanged || !note.textContent){
    note.textContent='Finding nearby professionals…';
  }

  try{
    const areas=await Promise.race([
      loadAreas(),
      new Promise((_,reject)=>setTimeout(
        ()=>reject(new Error('Service areas request timed out')),
        8000
      ))
    ]);

    if(!isCurrent()) return;
    if(AREAS_LOAD_FAILED) throw new Error('Service areas could not be loaded');

    const area=areas.find(
      a=>String(a.id)===String(areaId)
    );

    if(!area || area.lat==null || area.lng==null){
      _areaAvailabilityEmptyCount=0;
      _areaAvailabilityEmptySince=null;

      note.innerHTML='<span class="qf-static-color">⚠️ This area has no coordinates configured — booking cannot be matched.</span>';

      return;
    }

    const {data,error}=await sb.rpc(
      'get_customer_area_worker_distances',
      {
        p_area_id:area.id,
        p_role:role,
        p_emergency_only:emergencyOnly
      }
    ).abortSignal(AbortSignal.timeout(8000));

    if(!isCurrent()) return;

    if(error) throw error;

    if(!Array.isArray(data)){
      throw new Error('Invalid availability response');
    }

    const eligible=data
      .filter(row=>row.distance_km!=null)
      .map(row=>Number(row.distance_km))
      .filter(km=>Number.isFinite(km) && km>=0)
      .sort((a,b)=>a-b);

    if(eligible.length){
      _areaAvailabilityEmptyCount=0;
      _areaAvailabilityEmptySince=null;

      note.innerHTML=`<span class="qf-static-color-2">✔ ${eligible.length} professional${eligible.length>1?'s':''} available near ${escHtml(area.name)} (nearest ${eligible[0].toFixed(1)} km)</span>`;

      return;
    }

    if(_areaAvailabilityEmptySince===null){
      _areaAvailabilityEmptySince=Date.now();
    }

    _areaAvailabilityEmptyCount=Math.min(
      _areaAvailabilityEmptyCount+1,
      2
    );

    const emptyDuration=
      Date.now()-_areaAvailabilityEmptySince;

    /* Keep rechecking quickly (bounded) while nobody is visible, so a
       worker whose GPS has just been published appears promptly. */
    if(emptyDuration<AREA_AVAILABILITY_EMPTY_FAST_WINDOW_MS){
      _scheduleAreaAvailabilityQuickRecheck();
    }

    if(
      emptyDuration<AREA_AVAILABILITY_CONFIRM_MS ||
      _areaAvailabilityEmptyCount<2
    ){
      note.textContent=
        'Checking for available professionals. You can continue filling your request.';

      return;
    }

    /* No blocking "unavailable" message: distances are shown with the
       quotations. The background recheck keeps running silently. */
    note.textContent='';

  }catch(error){
    if(!isCurrent()) return;

    _areaAvailabilityEmptyCount=0;
    _areaAvailabilityEmptySince=null;

    console.error(
      'Area availability check:',
      error?.message||error
    );

    note.textContent=
      'Unable to verify availability right now. Retrying automatically…';

  }finally{
    if(version===_areaAvailabilityVersion){
      _areaAvailabilityPending=false;
      _areaAvailabilityPendingSince=0;
    }
  }
}

function refreshAreaAvailabilityOnReturn(){
  if(!document.hidden && isBookingPageActive()){
    void onAreaChange(true);
  }
}

document.addEventListener(
  'visibilitychange',
  refreshAreaAvailabilityOnReturn
);

window.addEventListener(
  'focus',
  refreshAreaAvailabilityOnReturn
);

window.addEventListener(
  'online',
  refreshAreaAvailabilityOnReturn
);

function buildSlots(){
  const sel=document.getElementById('bkTime');
  const dateVal=document.getElementById('bkDate').value;
  const ist=getIST(), isToday=(dateVal===istDateStr()), nowMins=ist.getHours()*60+ist.getMinutes();
  sel.innerHTML='<option value="">Select time…</option>';
  const startMins=WS_H*60+WS_M, endMins=WE_H*60+WE_M;
  for(let t=startMins;t<endMins;t+=15){
    if(isToday&&t<=nowMins) continue;
    const h=Math.floor(t/60), m=t%60;
    const hh=String(h).padStart(2,'0'), mm=String(m).padStart(2,'0');
    sel.innerHTML+=`<option value="${hh}:${mm}">${fmt12(`${hh}:${mm}`)}</option>`;
  }
  if(isToday&&sel.options.length===1) sel.innerHTML='<option value="">No more slots today — pick tomorrow</option>';
}

function onDateChange(){
  if(!isEmerg()){
    buildSlots();
    document.getElementById('bkNotice').innerHTML='';
  }

  qfSyncRecurrence();
}

function onTimeChange(){
  qfSyncRecurrence();

  if(isEmerg()) return;
  const t=document.getElementById('bkTime').value, el=document.getElementById('bkNotice');
  if(!t){el.innerHTML='';return;}
  el.innerHTML=!inWork(t)
    ?`<div class="hnotice emerg"><span class="hi">🚨</span><div><strong>Outside working hours (8:30 AM – 8:30 PM)</strong><br/>Request goes to 24/7 emergency professionals only.</div></div>`
    :`<div class="hnotice normal"><span class="hi">🕙</span><div>Working hours: <strong>8:30 AM – 8:30 PM</strong>. Slot is within working hours.</div></div>`;
}

/* Phase 7: fixed QuickCoins redemption tiers — MUST exactly mirror
   quickcoins_redemption_value() server-side. This list is display/UI
   only; the server independently recomputes and enforces the
   discount from coins_redeemed via that function, never trusting
   whatever the client sends. */
const REDEMPTION_TIERS = [
  {coins:1000, discount:200},
  {coins:500,  discount:75},
  {coins:250,  discount:30},
  {coins:100,  discount:10}
];

async function _getMyQuickCoinsBalance(){
  const {data:{session}} = await sb.auth.getSession();
  if(!session?.user) return 0;
  const {data} = await sb.from('users').select('quickcoins_balance').eq('id',session.user.id).single();
  return data?.quickcoins_balance || 0;
}

async function _populateRedeemDropdown(){
  const sel=document.getElementById('bkRedeem');
  if(!sel) return;
  const balance=await _getMyQuickCoinsBalance();
  const eligible=REDEMPTION_TIERS.filter(t=>t.coins<=balance);
  sel.innerHTML='<option value="0">Don\'t redeem coins</option>'+
    eligible.map(t=>`<option value="${t.coins}">${t.coins} coins → ₹${t.discount} off</option>`).join('');
  if(!eligible.length){
    sel.innerHTML+=`<option value="0" disabled>Not enough coins (balance: ${balance})</option>`;
  }
}

/* Phase 2D.1: resolves whether the logged-in user holds an active,
   unexpired, unused-up Service Pass for the current booking's
   category. Read by initiateBooking() at click time. No new columns:
   reads only status/visits_remaining/expiry_date/campaign_id from the
   existing user_passes table, and service from the existing campaigns
   table. */
let activeServicePass = null;

async function _checkActivePassForService(category){
  const {data:{session}} = await sb.auth.getSession();
  if(!session?.user || !category) return null;

  const nowIso = new Date().toISOString();
  const {data, error} = await sb.from('user_passes')
    .select('*')
    .eq('user_id', session.user.id)
    .eq('status', 'active')
    .gt('visits_remaining', 0)
    .gt('expiry_date', nowIso);
  if(error || !data || !data.length) return null;

  const campaignIds = [...new Set(data.map(p=>p.campaign_id))];
  const {data:campaignRows} = await sb.from('campaigns').select('id,service').in('id', campaignIds);
  const serviceById = {};
  (campaignRows||[]).forEach(c=>{ serviceById[c.id] = c.service; });

  return data.find(p => String(serviceById[p.campaign_id]||'').toLowerCase() === category.toLowerCase()) || null;
}

async function updatePrice(){
  document.getElementById('bkQtyGrp').style.display='none';
  document.getElementById('bkSizeGrp').style.display='none';
  document.getElementById('bkRedeemGrp').style.display='none';
  document.getElementById('pDiscountRow').style.display='none';
  document.getElementById('pPayMethodRow').style.display='none';

  document.getElementById('pSvc').textContent=
    document.getElementById('bkCategory').value || '—';

  document.getElementById('pBase').textContent='Awaiting quotations';
  document.getElementById('pTotal').textContent='To be decided';

  activeServicePass=null;
}

async function updateLegacyPrice(){
  const sel=document.getElementById('bkSvc'), opt=sel.options[sel.selectedIndex];
  syncQtyGroup();
  syncSizeGroup();
  const fixedBase=parseInt(sel.value)||0;
  const e=isEmerg();
  const qty=getQty(), extraUnit=parseInt(opt?.dataset.extra)||0, size=getSize();
  /* Same formula is applied in _initiateBookingInner() before storing,
     and re-checked by the database against service_catalog. */
  const base=fixedBase?calcBase(fixedBase,extraUnit,qty,e,size):0;
  document.getElementById('pSvc').textContent=opt?opt.dataset.sname+(qty>1?` × ${qty}`:'')+(size==='small'?' · Small job':size==='large'?' · Large job':''):'—';
  activeServicePass = base ? await _checkActivePassForService(curW.role) : null;
  const payRow = document.getElementById('pPayMethodRow');
  const payVal = document.getElementById('pPayMethod');
  const redeemGrp = document.getElementById('bkRedeemGrp');
  const discountRow = document.getElementById('pDiscountRow');

  if(activeServicePass){
    /* Phase 7: redemption and a service pass are mutually exclusive —
       same rule the server enforces. */
    if(redeemGrp) redeemGrp.style.display='none';
    if(discountRow) discountRow.style.display='none';
    document.getElementById('pBase').textContent = '₹0 — Covered by Service Pass';
    document.getElementById('pTotal').textContent = '₹0';
    if(payRow){ payRow.style.display=''; payVal.textContent='⚡ Service Pass'; }
    return;
  }

  if(payRow) payRow.style.display='none';
  if(redeemGrp){
    redeemGrp.style.display='';
    if(!redeemGrp.dataset.loaded){ await _populateRedeemDropdown(); redeemGrp.dataset.loaded='1'; }
  }

  const redeemSel=document.getElementById('bkRedeem');
  const coinsRedeemed=base?(parseInt(redeemSel?.value)||0):0;
  const tier=REDEMPTION_TIERS.find(t=>t.coins===coinsRedeemed);
  const discount=tier?tier.discount:0;
  const total=Math.max(0, base-discount);

  if(discount>0 && discountRow){
    discountRow.style.display='';
    document.getElementById('pDiscount').textContent=`− ₹${discount}`;
  } else if(discountRow){
    discountRow.style.display='none';
  }

  document.getElementById('pBase').textContent=base?`₹${base}${e?` (incl. ${PRICING.emerg}× emergency)`:''}`:'—';
  document.getElementById('pTotal').textContent=base?`₹${total}`:'—';
}

/* ── ADDRESS CLEANING & GEOCODING (Phase 4.2) ────────────────
   Strips flat/wing/house/room/apartment identifiers so only the
   building/society name, landmark, road, area and city reach the
   geocoder. Flat numbers add noise and break address geocoding. */
function cleanAddressForGeocoding(raw){
  const FLAT_WORDS=/^(flat|apt|apartment|room|unit|door|house)\b/i;
  const WING_SUFFIX=/\s+(wing|floor|flr)$/i; // strips a trailing "wing"/"floor" word, e.g. "1301/B wing" -> "1301/B"
  const FLAT_PATTERN=/^[A-Za-z]{0,3}[-\/]?\d+[-\/]?[A-Za-z]{0,3}$/; // matches BOTH "B-1301" and "1301/B" style flat numbers
  return raw
    .split(',')
    .map(p=>p.trim())
    .filter(p=>{
      if(!p) return false;
      if(FLAT_WORDS.test(p)) return false;
      const stripped=p.replace(WING_SUFFIX,'').trim();
      if(/\d/.test(stripped) && FLAT_PATTERN.test(stripped)) return false;
      return true;
    })
    .join(', ');
}

/* Confirms a locality string mentions the selected area. Used against
   the geocoder's own suburb/neighbourhood field first; only falls
   back to checking the cleaned address text if the geocoder returned
   no locality at all. */
function addressMatchesArea(localityOrAddr, areaName){
  if(!areaName) return false;
  const norm=s=>s.toLowerCase().replace(/[^a-z0-9 ]/g,'').trim();
  return norm(localityOrAddr).includes(norm(areaName));
}

/* Geocodes the cleaned address via Nominatim (OpenStreetMap) — no
   API key required. Returns coordinates AND the locality/suburb/
   neighbourhood from the SAME successful response, so area
   validation never triggers a second lookup on a hit.
   Nominatim does strict matching: an unrecognized building/society
   name anywhere in the query commonly returns zero results for the
   whole query, even when the road/area/city portion is valid. On a
   zero-result response only, this retries with the leading (most
   specific, most likely-unrecognized) segment dropped, one at a
   time, until it finds a match or runs out of segments. */
async function geocodeAddress(cleanedAddr){
  async function tryQuery(q){
    const url=`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&addressdetails=1&q=${encodeURIComponent(q)}`;
    let res;
    try{
      res=await fetch(url,{headers:{'Accept':'application/json'}});
    }catch(networkErr){
      console.error('[geocode] 4. fetch failed before a response was received (network/CORS block):', networkErr);
      return null;
    }
    const rawText=await res.text();
    if(!res.ok){
      console.error('[geocode] request rejected by Nominatim, status', res.status);
      return null;
    }
    let data;
    try{
      data=JSON.parse(rawText);
    }catch(parseErr){
      console.error('[geocode] response was not valid JSON:', parseErr);
      return null;
    }
    if(!Array.isArray(data)||!data.length) return null;
    const lat=parseFloat(data[0].lat), lng=parseFloat(data[0].lon);
    if(!isFinite(lat)||!isFinite(lng)){
      console.error('[geocode] result had non-numeric lat/lng:', data[0].lat, data[0].lon);
      return null;
    }
    const a=data[0].address||{};
    /* Combine every locality-ish field instead of picking just one.
       Nominatim's suburb/neighbourhood ordering isn't consistent
       across areas — e.g. this exact response has neighbourhood
       "Tilak Nagar" AND suburb "Chheda Nagar" for the same point.
       Picking only the first non-null field can silently discard the
       one that actually matches the selected area. addressMatchesArea
       does a substring check, so handing it the combined string still
       matches correctly against any one of these fields. */
    const locality=[a.neighbourhood,a.suburb,a.locality,a.city_district,a.quarter,a.city]
      .filter(Boolean).join(' ');
    return {lat,lng,locality: locality || null};
  }

  const parts=cleanedAddr.split(',').map(p=>p.trim()).filter(Boolean);
  for(let i=0;i<Math.max(parts.length-1,1);i++){
    const attempt=parts.slice(i).join(', ');
    const result=await tryQuery(attempt);
    if(result) return result;
  }
  console.warn('[geocode] Nominatim returned zero results for every fallback attempt');
  return null;
}

/* Phase 5.3.6: _geoapifyReverseGeocode moved to js/common/maps.js */

/* ── PHASE 4.6: PERMANENT CUSTOMER LOCATION PINNING ──────────
   Exact-string match against users.saved_address decides whether to
   offer reuse or go straight to the map picker. Nothing here touches
   booking creation itself — it only resolves pendBk.customerLat/
   customerLng before _continueAfterPin() runs the exact payment/pass
   logic that already existed. */
async function _resolveCustomerPin(addr, areaId, geo){
  const {data:{session}} = await sb.auth.getSession();
  let saved = null;
  if(session?.user){
    const {data:u} = await sb.from('users')
      .select('saved_address,saved_area_id,saved_lat,saved_lng')
      .eq('id', session.user.id).single();
    saved = u || null;
  }

  const exactMatch = !!(saved && saved.saved_address != null
    && saved.saved_address === addr
    && saved.saved_lat != null && saved.saved_lng != null);

  if(exactMatch){
    _showReusePinDialog(addr, areaId, geo, saved);
  } else {
    _openPinPicker(addr, areaId, geo, saved);
  }
}

function _showReusePinDialog(addr, areaId, geo, saved){
  document.getElementById('reusePinModal').classList.add('on');
  document.getElementById('reusePinYes').onclick = ()=>{
    closeModal('reusePinModal');
    pendBk.customerLat = saved.saved_lat;
    pendBk.customerLng = saved.saved_lng;
    _continueAfterPin();
  };
  document.getElementById('reusePinAgain').onclick = ()=>{
    closeModal('reusePinModal');
    _openPinPicker(addr, areaId, geo, saved);
  };
}

let _customerLeafletPromise = null;

function _loadCustomerLeaflet(){
  if(_customerLeafletPromise){
    return _customerLeafletPromise;
  }

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/assets/vendor/leaflet-1.9.4/leaflet.css';
  css.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
  css.crossOrigin = 'anonymous';

  const script = document.createElement('script');
  script.src = '/assets/vendor/leaflet-1.9.4/leaflet.js';
  script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
  script.crossOrigin = 'anonymous';

  function loadAsset(el){
    return new Promise((resolve,reject)=>{
      el.onload = resolve;
      el.onerror = ()=>{
        reject(new Error('Unable to load map resources.'));
      };
      document.head.appendChild(el);
    });
  }

  _customerLeafletPromise = Promise.allSettled([
    loadAsset(css),
    loadAsset(script)
  ]).then(results=>{
    if(results.some(r=>r.status==='rejected') || !window.L){
      throw new Error('Unable to load Leaflet.');
    }

    return window.L;
  }).catch(err=>{
    css.remove();
    script.remove();
    _customerLeafletPromise = null;
    throw err;
  });

  return _customerLeafletPromise;
}

let _pinMap = null, _pinMarker = null;
async function _openPinPicker(addr, areaId, geo, saved){
  try{
    await _loadCustomerLeaflet();
  }catch(err){
    console.error('Location map loading failed:', err);
    showToast('Unable to load the map. Please try again.');
    return;
  }

  document.getElementById('pinLocationModal').classList.add('on');
  const startLat = geo?.lat ?? saved?.saved_lat;
  const startLng = geo?.lng ?? saved?.saved_lng;

  setTimeout(()=>{
    const mapEl = document.getElementById('pinMapEl');
    if(_pinMap){ _pinMap.remove(); _pinMap = null; }
    _pinMap = L.map(mapEl, {
  zoomControl:true,
  attributionControl:true,
  zoomSnap:0.5
}).setView([startLat, startLng], 18);

L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom:19,
  className:'qf-map-tiles',
  attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(_pinMap);
    _pinMarker = L.marker([startLat, startLng], { draggable:true }).addTo(_pinMap);
    _pinMarker.on('dragend', ()=>{});
    _pinMap.on('click', (ev)=>{
      _pinMarker.setLatLng(ev.latlng);
    });
    setTimeout(()=>{ _pinMap.invalidateSize(); }, CONSTANTS.MAP_INVALIDATE_DELAY_MS);
  }, 30);

  document.getElementById('confirmPinBtn').onclick = async ()=>{
    const ll = _pinMarker.getLatLng();
    const {data:{session}} = await sb.auth.getSession();
    if(session?.user){
      await sb.from('users').update({
        saved_address: addr,
        saved_area_id: areaId,
        saved_lat: ll.lat,
        saved_lng: ll.lng
      }).eq('id', session.user.id);
    }
    pendBk.customerLat = ll.lat;
    pendBk.customerLng = ll.lng;
    closeModal('pinLocationModal');
    _continueAfterPin();
  };
}

/* ── INITIATE BOOKING ─────────────────────────────────────── */
async function initiateBooking(){
  if(!requireCustomer()) return;
  if(
    _quotationCheckoutPreparing ||
    _quotationBookingConfirming ||
    document.getElementById('payModal')
      ?.classList.contains('on')
  ){
    showToast(
      '⚠️ Please complete or close your current checkout first.'
    );

    return;
  }

  pendingQuotationCheckout=null;
  const btn = document.getElementById('bkBtn');
  if(btn.disabled) return; /* guard against double-submit while the async flow below is in progress */
  btn.disabled = true;
  try{
    saveBookingDraft();
    await _initiateBookingInner();
  } finally {
    btn.disabled = false;
  }
}

async function _initiateBookingInner(){
  if(!curW?.role||(isEmerg()&&!EROLES.includes(curW.role))){
    showToast('Choose a service marked 24/7 during emergency hours.');
    return;
  }
  const date=isEmerg()?istDateStr():document.getElementById('bkDate').value;
  const addr=document.getElementById('bkAddr').value.trim();
  const areaId=document.getElementById('bkArea').value;
  const e=isEmerg();
  let time=document.getElementById('bkTime').value;
  if(e) time=nowSlot();

  if(
    (e || (time&&!inWork(time))) &&
    !EROLES.includes(curW?.role)
  ){
    showToast(
      'Choose a service marked 24/7 during emergency hours.'
    );
    return;
  }

  qfSyncRecurrence();

  const problemDescription=document.getElementById('bkNotes').value.trim();

  let ok=true;
  if(!date){markErr('bkDate');ok=false;}
  if(!e&&date&&(!time||(date===istDateStr()&&
      Number(time.split(':')[0])*60+Number(time.split(':')[1])<=getIST().getHours()*60+getIST().getMinutes()))){
    buildSlots();
    markErr('bkTime');
    showToast('Choose an available time slot. Your previous slot may have expired.');
    return;
  }
  if(!addr){markErr('bkAddr');ok=false;}
  if(!areaId){markErr('bkArea');ok=false;}

  if(problemDescription.length<5 || problemDescription.length>1000){
    markErr('bkNotes');
    showToast('⚠️ Please describe your problem in 5–1000 characters.');
    return;
  }

  const cleaningRequest=qfCleaningRequest(curW.role,
    document.getElementById('bkCleaningWorkload').value,
    document.getElementById('bkCleaningAreas').value,problemDescription,
    ...['bkCleaningBathrooms','bkCleaningHall','bkCleaningKitchen'].map(id=>document.getElementById(id).value));
  if(!cleaningRequest.ok){
    markErr(cleaningRequest.field);showToast(cleaningRequest.error);return;
  }
  const utensilRequest=qfUtensilRequest(
    curW.role,
    document.getElementById('bkUtensilWorkload').value,
    document.getElementById('bkUtensilPeople').value,
    cleaningRequest.notes,
    document.getElementById('bkHhWork').value,
    document.getElementById('bkClothesCount').value
  );

  if(!utensilRequest.ok){
    markErr(utensilRequest.field);
    showToast(utensilRequest.error);
    return;
  }

  if(!ok){showToast('⚠️ Please fill in all required fields');return;}

  /* Phase 4.2: clear any previous inline address/area warning before
     re-validating this attempt. */
  const addrAreaWarn=document.getElementById('bkAddrAreaWarn');
  if(addrAreaWarn) addrAreaWarn.textContent='';

  /* Area-based assignment validation — block booking if no eligible
     worker exists within radius/MAX_ASSIGN_KM before a booking is even
     created. This is enforced again server-side in onAccepted(). */
  const areas=await loadAreas();
  if(AREAS_LOAD_FAILED){
    showToast('Could not load service areas. Please try again.');
    return;
  }
  const area=areas.find(a=>String(a.id)===String(areaId));
  if(!area || area.lat==null || area.lng==null){
    showToast('⚠️ Selected area has no coordinates — cannot validate assignment.');
    return;
  }
  /* Requests can remain open while eligible professionals
     become available and submit quotations. Worker eligibility
     will be enforced by the quotation backend. */

  /* Phase 4.2: clean the address, then run ONE geocode call. Locality
     validation and coordinates both come from that same response —
     no second Nominatim lookup. Either failure blocks the payment
     popup with an inline message; no alert(). */
  const cleanedAddr=cleanAddressForGeocoding(addr);
  let geo=await geocodeAddress(cleanedAddr);
  if(!geo){
    /* The geocoder doesn't know this building/society name. The selected
       area already has coordinates, and the next step is a map where the
       customer drags the pin to their exact building, so start that map at
       the area's centre instead of blocking the booking. */
    geo={ lat:area.lat, lng:area.lng, locality:area.name };
    showToast('📍 We couldn\'t pinpoint your building automatically. Please drag the pin to your exact location on the next screen.');
  }
  const areaMatches = geo.locality
    ? addressMatchesArea(geo.locality, area.name)
    : addressMatchesArea(cleanedAddr, area.name);
  if(!areaMatches){
    if(addrAreaWarn) addrAreaWarn.textContent='⚠️ This address does not belong to the selected area. Please choose the correct area.';
    markErr('bkAddr');
    return;
  }

  /* Phase 4.6: customerLat/customerLng are resolved AFTER this point
     — by _resolveCustomerPin() below — from the customer's permanent
     building pin, not directly from the area-level geocode. geo is
     passed through only to seed the map picker's initial center. */
  /* QuickCoins and QuickPass benefits will be applied
     during final quotation confirmation. */

  pendBk={
    isServiceRequest:true,
    preference:curW.preference||null,
    workerRole:curW.role,
    workerEmoji:curW.emoji,
    service:curW.role,
    date,
    time,
    address:addr,
    notes:utensilRequest.notes,
    isEmergency:EROLES.includes(curW.role)&&(e||!inWork(time)),
    areaId,
    areaName:area.name,
    areaLat:area.lat,
    areaLng:area.lng,
    customerLat:null,
    customerLng:null,
    recurrence:(curW.preference||e||!inWork(time))
      ? null
      : (document.getElementById('bkRecurrence')?.value || null)
  };

  await _resolveCustomerPin(addr, areaId, geo);
}

/* Phase 4.6: everything below is UNCHANGED from what used to run
   immediately after pendBk was built — only WHEN it runs has moved,
   to after pendBk.customerLat/customerLng are set by the pin flow. */
function _continueAfterPin(){
  if(pendBk?.isServiceRequest){
    return _submitServiceRequest();
  }
  /* Phase 2D.1: pass-covered booking — skip the payment screen
     entirely and go straight to the existing broadcast flow.
     basePrice is left exactly as calculated above (the true service
     price), so whatever the existing system derives worker earning
     from is completely unaffected. Only price and paymentMethod are
     overridden — no new booking fields, no schema changes, no visit
     deduction here. */
  if(activeServicePass){
    pendBk.price = 0;
    pendBk.passUsed = true;
    pendBk.passId = activeServicePass.id;
    paymentMethod = 'Service Pass';
    startBroadcast();
    return;
  }

  paymentMethod=null;
  qfSyncPaymentChoice(null);
  document.getElementById('gpaySection').style.display='none';
  document.getElementById('cashSection').style.display='none';
  document.getElementById('gpayOk').classList.remove('on');
  document.getElementById('cashAmt').textContent=`₹${pendBk.price}`;
  document.getElementById('payModal').classList.add('on');
  document.getElementById('pGpay').focus();
}

let _requestSubmitting=false;

async function _submitServiceRequest(){
  if(_requestSubmitting || !pendBk?.isServiceRequest) return;

  const request=pendBk;

  if(Boolean(request.isEmergency)!==isEmerg()||
     (isEmerg()&&request.date!==istDateStr())){
    showToast('Service hours changed. Review the booking date and time, then try again.');
    qfSyncBookingShift(isEmerg());
    return;
  }

  const draftUserId=CURRENT_SESSION?.user?.id;
  const btn=document.getElementById('bkBtn');

  if(
    request.customerLat==null ||
    request.customerLng==null
  ){
    showToast('⚠️ Please confirm your location.');
    return;
  }

  _requestSubmitting=true;
  if(btn){
    btn.disabled=true;
    btn.textContent='Submitting request...';
  }

  try{
    if(request.preference && (
       request.preference.userId!==draftUserId ||
       request.preference.is_emergency!==request.isEmergency
    )){
      throw new Error(
        'Service hours or account changed. Reopen the completed booking and try again.'
      );
    }

    const params={
      p_category:request.workerRole,
      p_description:request.notes,
      p_date:request.date,
      p_time:request.time,
      p_address:request.address,
      p_area_id:Number(request.areaId),
      p_customer_lat:request.customerLat,
      p_customer_lng:request.customerLng,
      p_is_emergency:request.isEmergency,
      p_payment_method:null,
      p_recurrence:request.isEmergency
        ? null
        : (request.recurrence || null)
    };

    if(request.preference){
      delete params.p_payment_method;
      delete params.p_recurrence;

      params.p_booking_id=request.preference.bookingId;
      params.p_expected_fee=request.preference.preference_fee;
    }

    const {data:result,error}=await sb.rpc(
      request.preference?'post_preferred_request':'post_request',
      params
    );

    if(error){
      throw error;
    }

    if(!result?.success){
      throw new Error(
        result?.error || 'Unable to submit service request.'
      );
    }

    const failedPhotos=await qfUploadRequestPhotos(result.id,Array.from(document.getElementById("qfProblemPhotos")?.files||[]));
    const video=document.getElementById("qfProblemVideo")?.files?.[0];
    if(video) showToast("Uploading video, please wait...");
    const failedVideo=await qfUploadRequestVideo(result.id,video);
    if(failedVideo) showToast("Request submitted, but the video did not upload.");
    qfPickPhotos(null); clearBookingDraft(request.workerRole,draftUserId);

    if(_bookingDraftCategory===request.workerRole){
      _bookingDraftCategory=null;
    }

    pendBk=null;
    showToast('✅ Request submitted successfully!'); if(failedPhotos) showToast("Request submitted, but some photos did not upload.");
    document.getElementById('bkNotes').value='';
    qfSyncUtensilFields(request.workerRole,true);
    goPage('requests');
  }catch(err){
    window.QFSound?.feedback('error');
    console.error('[QuickFix] Request submission failed:',err);
    showToast(
      '⚠️ '+(err.message || 'Unable to submit request.')
    );
  }finally{
    _requestSubmitting=false;

    if(btn){
      btn.disabled=false;
      setBkBtn(isEmerg());
    }
  }
}

/* ── PAYMENT ──────────────────────────────────────────────── */
function qfSyncPaymentChoice(method){
  [['pGpay','gpay'],['pCash','cash']].forEach(([id,value])=>{
    const button=document.getElementById(id);
    const selected=value===method;

    button.classList.toggle('sel',selected);

    button.setAttribute(
      'aria-pressed',
      String(selected)
    );
  });
}

function selectPay(m){
  if(m!=='gpay' && m!=='cash') return;

  paymentMethod=m;
  qfSyncPaymentChoice(m);
  stopPoll(); document.getElementById('gpaySection').style.display='none'; document.getElementById('cashSection').style.display=''; document.getElementById('cashLbl').textContent=m==='gpay'?'GPay amount (pay after work):':'Simulated cash amount:'; }

function startPoll(){
  stopPoll(); pollCnt=0;
  let qrSecs=CONSTANTS.QR_PAYMENT_EXPIRY_SECONDS;
  document.getElementById('qrExpiry').style.display='';

  document.getElementById('qrExpiry').innerHTML=
    'Payment session expires in <span id="qrCountdown"></span>';

  document.getElementById('qrCountdown').textContent=
    Math.floor(qrSecs/60)+':'+String(qrSecs%60).padStart(2,'0');
  qrInt=setInterval(()=>{
    qrSecs--;
    const mn=Math.floor(qrSecs/60), sc=qrSecs%60;
    document.getElementById('qrCountdown').textContent=`${mn}:${String(sc).padStart(2,'0')}`;
    if(qrSecs<=0){ clearInterval(qrInt); stopPoll(); window.QFSound?.feedback('error'); document.getElementById('qrExpiry').textContent='❌ QR expired — please try again'; }
  },1000);
  const booking=pendBk;
  const currentPoll=setInterval(async()=>{
    if(
      pollInt!==currentPoll ||
      pendBk!==booking ||
      paymentMethod!=='gpay' ||
      !document.getElementById('payModal')
        ?.classList.contains('on')
    ){
      clearInterval(currentPoll);
      if(pollInt===currentPoll){
        stopPoll();
      }

      return;
    }

    pollCnt++;
    if(pollCnt>POLL_MAX){
      stopPoll();
      window.QFSound?.feedback('error');
      showToast(
        '⚠️ Payment timeout. Try again or choose Cash.'
      );

      return;
    }

    const paid=await checkPayStatus();
    if(
      pollInt!==currentPoll ||
      pendBk!==booking ||
      paymentMethod!=='gpay' ||
      !document.getElementById('payModal')
        ?.classList.contains('on')
    ) return;

    if(paid){
      stopPoll();
      onPayOk();
    }
  },POLL_MS);

  pollInt=currentPoll;
}

function stopPoll(){ clearInterval(pollInt); pollInt=null; pollCnt=0; clearInterval(qrInt); qrInt=null; }
async function checkPayStatus(){ return pollCnt*POLL_MS>=CONSTANTS.DEMO_BOOKING_PAYMENT_DELAY_MS; }
function onPayOk(){
  const booking=pendBk;
  const modal=document.getElementById('payModal');
  if(
    !booking ||
    !modal?.classList.contains('on') ||
    paymentMethod!=='gpay'
  ) return;

  document.getElementById('gpayOk').classList.add('on');
  setTimeout(()=>{
    if(
      pendBk!==booking ||
      !modal.classList.contains('on') ||
      paymentMethod!=='gpay'
    ) return;

    closeModal('payModal');
    startBroadcast();
  },CONSTANTS.GPAY_CONFIRM_REDIRECT_DELAY_MS);
}

function onCashConfirm(){
  if(
    !pendBk ||
    !['cash','gpay'].includes(paymentMethod) ||
    !document.getElementById('payModal')
      ?.classList.contains('on')
  ) return;

  stopPoll();
  closeModal('payModal');
  startBroadcast();
}

function drawQR(amount){
  qfDemoQR('qrCont',amount+'rs','Service Booking');
}

/* ── BROADCAST ────────────────────────────────────────────── */
async function startBroadcast(){
  if(pendBk?.isQuotationCheckout){
    if(
      !pendingQuotationCheckout ||
      pendingQuotationCheckout.quoteId!==pendBk.quoteId ||
      pendingQuotationCheckout.userId!==CURRENT_SESSION?.user?.id
    ){
      showToast(
        '⚠️ Checkout expired. Please reopen your quotation.'
      );

      pendBk=null;
      return;
    }

    await confirmQuotationBooking(paymentMethod);
    return;
  }

  if(pendBk)showToast('Please select a professional quotation before booking.');
  pendBk=null;
}
function updateAcc(){
  const mn=Math.floor(accLeft/60), sc=accLeft%60;
  document.getElementById('acceptTimer').textContent=`${mn}:${String(sc).padStart(2,'0')}`;
  document.getElementById('acceptBar').style.width=((accLeft/CONSTANTS.WORKER_ACCEPT_TIMEOUT_SECONDS)*100)+'%';
}

/* ── ON ACCEPTED ──────────────────────────────────────────── */
async function onAccepted(){
  try {
    const bkBase = pendBk._bk;
    const nearest = {
      id:        bkBase.worker_id    || bkBase.workerId,
      name:      bkBase.worker_name  || bkBase.workerName,
      phone:     bkBase.worker_phone || bkBase.workerPhone,
      role:      bkBase.worker_role  || bkBase.workerRole,
      emoji:     bkBase.worker_emoji || bkBase.workerEmoji || '🔧',
      kmDist:    bkBase.worker_dist  || bkBase.workerDist || 0
    };

    const arrivalOtp   = bkBase.arrivalOtp || bkBase.arrival_otp;
    const advance      = bkBase.isAdvance ?? bkBase.is_advance ?? false;

    /* Fix: the worker has ALREADY written worker_id/status/accepted_at
       to this row — RLS scopes that write to auth.uid() = worker_id.
       Re-upserting the SAME row from the customer's session here never
       changed anything the customer is allowed to change, and whenever
       the live row had moved even slightly further than this stale
       poll snapshot, enforce_booking_update_boundaries() correctly
       rejected the write, DB.save() returned false, and this function
       returned BEFORE ever showing the Booking Summary modal.
       onAccepted() now only READS bkBase (already fetched by the poll)
       to build the display object — it never writes to bookings. */
    const bk = {
      ...bkBase,
      workerId: nearest.id,
      workerName: nearest.name,
      workerPhone: nearest.phone,
      workerRole: nearest.role,
      workerEmoji: nearest.emoji,
      workerDist: Number(nearest.kmDist || 0),
      status: bkBase.status,
      wStatus: bkBase.w_status || CONSTANTS.BOOKING_STATUS.ACCEPTED
    };

    const sf = fmt12(bk.time);
    const rf = revealAt(bk.time);
    const ico = document.getElementById('confIco');
    ico.textContent = advance ? '📅' : '✅';
    ico.style.background = advance ? '#fef3d0' : 'var(--teal-light)';
    ico.className = 'mico anim';

    document.getElementById('confTitle').textContent =
      advance ? 'Booking Scheduled!' : 'Professional Assigned!';

    document.getElementById('confDesc').innerHTML =
      advance
      ? `Your service is booked for <strong>${fmtDate(bk.date)} at ${sf}</strong>.<br/>Professional details & OTPs appear in My Bookings at <strong>${rf}</strong> (30 min before).`
      : `The nearest available professional accepted. Their details are now in My Bookings.`;

    const _totalDiscount = Number(bk.discount_amount||0) + Number(bk.milestone_discount||0);
    document.getElementById('confDet').innerHTML = `
      ${Number(bk.milestone_discount||0) > 0 ? `
        <div class="qf-static-background-border-2">
          🎉 Loyalty discount applied: ₹${escHtml(bk.milestone_discount)} on this booking.
        </div>` : ''}
      <div class="mrow">
        <span class="ml">Service</span>
        <span class="mv">${escHtml(bk.service)}</span>
      </div>

      <div class="mrow">
        <span class="ml">Date & Time</span>
        <span class="mv">${fmtDate(bk.date)} · ${sf}</span>
      </div>

      <div class="mrow qf-static-align-items">
        <span class="ml">Address</span>
        <span class="mv qf-static-max-width-text-align-2">
          ${escHtml(bk.address)}
        </span>
      </div>

      ${
        advance
        ? `
          <div class="mrow">
            <span class="ml">Professional</span>
            <span class="mv qf-static-color-font-style">
              🔒 Revealed at ${rf}
            </span>
          </div>

          <div class="mrow">
            <span class="ml">Phone</span>
            <span class="mv qf-static-color-font-style">
              🔒 Revealed at ${rf}
            </span>
          </div>
        `
        : `
          <div class="mrow">
            <span class="ml">Professional</span>
            <span class="mv">${escHtml(nearest.name)}</span>
          </div>

          <div class="mrow">
            <span class="ml">Phone</span>
            <span class="mv">${escHtml(nearest.phone)}</span>
          </div>

          <div class="mrow">
            <span class="ml">Distance</span>
            <span class="mv">${Number(nearest.kmDist || 0).toFixed(2)} km away</span>
          </div>
        `
      }

      <div class="mrow">
        <span class="ml">Payment</span>
        <span class="mv">
          ${paymentMethod === 'gpay' ? 'GPay - Yet to be paid' : paymentMethod === 'cash' ? 'Cash - Yet to be paid' : escHtml(String(paymentMethod||''))}
        </span>
      </div>

      ${_totalDiscount > 0 ? `
      <div class="mrow">
        <span class="ml">🪙 Discount</span>
        <span class="mv" style="color:var(--teal)">− ₹${_totalDiscount}</span>
      </div>` : ''}
      <div class="mrow">
        <span class="ml">Total</span>
        <span class="mv" style="color:var(--brand)">
          ₹${escHtml(bk.price)}
        </span>
      </div>
    `;

    document.getElementById('confOtps').innerHTML =
      advance
      ? `
        <div
          class="qf-static-background-border-3">

          <div class="qf-static-font-size-color-27">
            🔒 OTPs appear in My Bookings at <strong>${rf}</strong>
          </div>
        </div>
      `
      : `
        <div class="cotps">
          <div class="cotp">
            <div class="cotplbl">
              🚗 Arrival OTP
              <br>
              <span class="qf-static-font-size-opacity">
                Give to professional on arrival
              </span>
            </div>

            <div class="cotpcode">
              ${escHtml(arrivalOtp)}
            </div>
          </div>
        </div>
      `;

    document.getElementById('confirmModal').classList.add('on');
  } catch(err){
    console.error('onAccepted failed:', err);

    /* error details stay in the console above; customers never see a stack trace */

    showToast(
      '⚠️ Booking confirmation hit an error. Please try again.'
    );
  }
}

/* ── BOOKING TIMELINE ──────────────────────────────────────── */
/* Maps each real status value (as stored in DB) to a timeline step index.
   Steps 0-7 match the 8-step flow: Created → Assigned → Accepted →
   On The Way → Arrived → Started → Completed → Review.
   'Cancelled' is handled separately — it stops the timeline at whatever
   step it reached and marks that step red. */
const TL_STATUS_IDX = {
  'Pending':       0,   /* created, no worker yet */
  'Scheduled':     1,   /* advance booking, worker assigned */
  'Confirmed':     1,   /* worker assigned (non-advance) */
  'Accepted':      2,   /* worker accepted on their dashboard */
  'Worker on Way': 3,   /* user clicked Track */
  'Arrived':       4,   /* arrival OTP verified */
  /* No separate "Service Started" status exists — Arrived doubles as that */
  'Completed':     6,   /* completion OTP verified */
};

function fmtTlTs(iso){
  if(!iso) return '';
  try{
    return new Date(iso).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:'Asia/Kolkata'});
  }catch(e){ return ''; }
}

function buildTimeline(b){
  const cancelled = b.status === CONSTANTS.BOOKING_STATUS.CANCELLED;
  const activeIdx = cancelled
    ? (TL_STATUS_IDX[b.w_status||''] ?? TL_STATUS_IDX['Pending'])
    : (TL_STATUS_IDX[b.status] ?? 0);

  /* Timestamps available per step. We only have 4 real DB timestamps.
     created_at  → step 0 (created)
     created_at  → step 1 (assigned — same moment in this push model)
     accepted_at → step 2
     on_way_at   → step 3
     arrived_at  → step 4
     started_at  → step 5
     completed_at→ steps 6 and 7 */
  const ct = b.createdAt || b.created_at || null;
  const bkTimeLbl = b.date && b.time ? `${fmtDate(b.date)}, ${fmt12(b.time)}` : '';

  const steps = [
    { ico:'🟢', label:'Booking Created',   ts: fmtTlTs(ct) || bkTimeLbl },
    { ico:'👷', label:'Professional Assigned',   ts: fmtTlTs(ct) || bkTimeLbl },
    { ico:'👍', label:'Professional Accepted',   ts: fmtTlTs(b.accepted_at) },
    { ico:'🚗', label:'Professional On The Way', ts: fmtTlTs(b.on_way_at) },
    { ico:'📍', label:'Professional Arrived',    ts: fmtTlTs(b.arrived_at) },
    { ico:'🛠', label:'Service Started',   ts: fmtTlTs(b.started_at) },
    { ico:'✅', label:'Service Completed', ts: fmtTlTs(b.completed_at) },
    { ico:'⭐', label:'Review Submitted',  ts: fmtTlTs(b.completed_at) },
  ];

  /* If rated, step 7 is done; if completed but not rated, step 7 pending */
  const effectiveIdx = b.rated ? 7 : activeIdx;
  let html = '<div class="tl-body">';
  for(let i=0;i<steps.length;i++){
    const s = steps[i];
    const isDone      = !cancelled && i < effectiveIdx;
    const isActive    = !cancelled && i === effectiveIdx;
    const isCancelled = cancelled && i === effectiveIdx;
    const isPending   = (!isDone && !isActive && !isCancelled);

    /* Stop rendering pending steps after cancelled */
    if(cancelled && i > effectiveIdx) break;

    let dotCls = 'tl-dot';
    let labelCls = 'tl-label';
    let dotContent = '';

    if(isCancelled){
      dotCls += ' cancelled';
      labelCls += ' cancelled';
      /* Replace current step with cancel marker */
      html += `<div class="tl-step">
        <div class="${dotCls}"><span class="tl-ico">❌</span></div>
        <div class="tl-right">
          <div class="${labelCls}">Cancelled</div>
          ${s.ts?`<div class="tl-ts">${s.ts}</div>`:''}
        </div>
      </div>`;
      break;
    } else if(isDone){
      dotCls += ' done';
      dotContent = '<span class="tl-ico">✓</span>';
    } else if(isActive){
      dotCls += ' active';
      dotContent = `<span class="tl-ico">${s.ico}</span>`;
    } else {
      labelCls += ' pending';
    }

    const tsHtml = s.ts
      ? `<div class="tl-ts">${s.ts}</div>`
      : (isPending ? `<div class="tl-ts">—</div>` : '');

    html += `<div class="tl-step">
      <div class="${dotCls}">${dotContent}</div>
      <div class="tl-right">
        <div class="${labelCls}">${s.label}</div>
        ${tsHtml}
      </div>
    </div>`;
  }

  html += '</div>';
  return html;
}

function toggleTimeline(id){
  const btn  = document.getElementById('tl-btn-'+id);
  const wrap = document.getElementById('tl-wrap-'+id);
  if(!btn || !wrap) return;
  const opening = !wrap.classList.contains('open');
  wrap.classList.toggle('open', opening);
  btn.classList.toggle('open', opening);
  btn.innerHTML = opening
    ? 'Hide Timeline <span class="tl-arr">▼</span>'
    : 'View Timeline <span class="tl-arr">▼</span>';
  if(opening && !wrap.dataset.built){
    /* Content injected on first open to avoid blocking initial render */
    wrap.dataset.built = '1';
  }
}

/* ── LIVE WORKER TRACKING (Leaflet + OpenStreetMap) ───────────
   No polling timers of its own, no extra Supabase channels.
   updateTrackingMaps() is called by renderBookings() after every
   refresh — that is the only update mechanism.

   Phase 2 additions:
   - Fixed green customer marker, resolved from AREAS_CACHE via
     booking.areaId only (no geolocation, no geocoding).
   - Blue route line between worker and customer, drawn via OSRM,
     falling back to a dashed straight line if OSRM fails.
   - map.fitBounds() is called exactly ONCE per map instance, at the
     end of _buildTrackingMap(). Nothing after that ever moves the
     camera — updateTrackingMaps() only moves the worker marker and
     refreshes the route geometry. */
/* Phase 5.3.3: TRACKING_ZOOM now comes from js/common/config.js
   (CONFIG.TRACKING_ZOOM), loaded before this file. Previously
   duplicated as TRACK_CUSTOMER_ZOOM in worker-dashboard.html with
   the same value (15) and the same purpose. */

/* bookingId → { map, marker, customerMarker, routeLine, initialized, lastRouteFetch } */
const _trkState = {};

/* Renders inside the existing trk-slot box — same element the live map
   would otherwise occupy, so the container never resizes. Never touches
   Leaflet. Safe to call repeatedly; only writes if not already showing. */
function _showTrackingLockPlaceholder(b){
  const slot = document.getElementById('trk-slot-'+b.id);
  const msgEl = document.getElementById('trk-eta-'+b.id);
  if(!slot) return;
  if(!slot.querySelector('.trk-lock')){
    slot.innerHTML = `
      <div class="trk-lock qf-static-height-width">
        <div class="qf-static-font-size">🔒</div>
        <div class="qf-static-font-size-font-weight-9">Tracking unlocks<br>10 minutes before your booking.</div>
        <div class="qf-static-font-size-color-28">Unlocks at <strong>${revealAt(b.time)}</strong></div>
      </div>`;
  }
  if(msgEl) msgEl.textContent = 'Locked until '+revealAt(b.time);
}

function toggleTracking(bkId){
  const btn  = document.getElementById('trk-btn-'+bkId);
  const wrap = document.getElementById('trk-wrap-'+bkId);
  if(!btn || !wrap) return;
  const opening = !wrap.classList.contains('open');
  wrap.classList.toggle('open', opening);
  btn.classList.toggle('open', opening);
  btn.innerHTML = opening
    ? '📍 Track Professional <span class="trk-arr">▲</span>'
    : '📍 Track Professional <span class="trk-arr">▼</span>';
  if(opening){
    /* Build/reattach immediately — do not wait for the CSS panel
       transition. Leaflet can measure a fixed-height child even while
       the parent's max-height is still animating, so tiles start
       loading right away. invalidateSize() is called again once the
       transition genuinely ends, as a safety net in case sizing was
       off during the animation. */
    (async ()=>{
      if(_trkState[bkId]?.map){
        _reattachTrackingDom(bkId);
        _trkState[bkId].map.invalidateSize();
      } else {
        const trackingUser=CURRENT_SESSION?.user?.id;

        const fresh = normalizeBookings(await DB.bookings());

        if(CURRENT_SESSION?.user?.id!==trackingUser ||
           !isActivePage('bookings') ||
           qfBookingDetailId!==String(bkId) ||
           !document.getElementById('trk-wrap-'+bkId)?.classList.contains('open')) return;

        const booking = fresh.find(b => String(b.id) === String(bkId));

        _buildTrackingMap(booking);
      }
    })();

    const onTransitionEnd = (e)=>{
      if(e.target !== wrap || e.propertyName !== 'max-height') return;
      if(_trkState[bkId]?.map){
        try{ _trkState[bkId].map.invalidateSize(); }catch(err){}
      }
      wrap.removeEventListener('transitionend', onTransitionEnd);
    };
    wrap.addEventListener('transitionend', onTransitionEnd);
  }
}

/* Resolve a booking's customer destination.
   Prefers exact GPS captured at booking time; falls back to
   AREAS_CACHE when customer_lat/customer_lng are null. */
async function _resolveCustomerLatLng(b){
  if(b.customer_lat != null && b.customer_lng != null){
    return { lat:Number(b.customer_lat), lng:Number(b.customer_lng) };
  }
  if(b.areaId == null) return null;
  const areas = await loadAreas();
  const area = areas.find(a=>String(a.id)===String(b.areaId));
  if(!area || area.lat==null || area.lng==null) return null;
  return { lat:Number(area.lat), lng:Number(area.lng) };
}

/* Phase 5.3.6: _fetchRoadRoute, _fmtDistance, _fmtDuration,
   _metersBetween, _animateMarkerTo moved to js/common/maps.js */

/* Draws the Distance Remaining and ETA boxes. The ETA comes from the
   professional's live speed when enough GPS fixes are available (shown as
   "6 mins · 32 km/h"); otherwise it is the routing service's estimate.
   Display only: nothing is stored here. */
function _renderEtaPanel(bkId, distance, routeDuration){
  const distEl = document.getElementById('trk-dist-'+bkId);
  const timeEl = document.getElementById('trk-time-'+bkId);
  const st = _trkState[bkId];
  const eta = _etaFromSpeed(distance, st && st.speedTracker, routeDuration);
  if(distEl) distEl.textContent = _fmtDistance(distance);
  if(timeEl) timeEl.textContent = _fmtDuration(eta.seconds);

  const speedEl = document.getElementById('trk-speed-'+bkId);
  if(speedEl){
    const show=eta.live && st?.gpsFresh!==false;
    speedEl.hidden=!show;
    speedEl.textContent=show?Math.round(eta.speed*3.6)+' km/h':'';
  }
}

function _updateEtaPanel(bkId, distance, duration){
  _renderEtaPanel(bkId, distance, duration);
  const st = _trkState[bkId];
  if(st){ st.lastDistance = distance; st.lastDuration = duration; }
}

/* Draws the worker→customer line the first time, then only ever
   updates its points — the layer itself is never recreated.
   Throttled to one OSRM call per 8s per booking; marker still moves
   every tick regardless. Falls back to a dashed straight line. */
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

async function _drawOrUpdateRoute(bkId,workerPt,customerPt){
  const st=_trkState[bkId];
  if(!st||!st.map)return;

  st.qfLatestPoint=workerPt;

  function clear(){
    st.qfFullRoute=null;
    st.qfRouteProgress=0;
    st.routePt=null;
    st.routeLine?.setLatLngs([]);
    if(st.autoFollow&&st.customerMarker)
      _qfTrackingCamera(st.map,st.qfLatestPoint,st.customerMarker.getLatLng(),false,[]);
    _updateEtaPanel(bkId,null,null);
  }

  function trim(from){
    if(!st.qfFullRoute)return;

    const r=qfRemainingRoute(st.qfFullRoute,from,st.qfRouteProgress||0);

    if(!r||r.offset>35){
      clear();
      st.qfFastReroute=true;
      return false;
    }

    st.qfRouteProgress=r.progress;
    st.routePt=from;

    if(!st.routeLine&&r.points.length>=2){
      st.routeLine=L.polyline(r.points,{
        color:'#2563eb',
        weight:4,
        opacity:.85,
        lineCap:'round',
        lineJoin:'round'
      }).addTo(st.map);
    }else{
      st.routeLine?.setLatLngs(r.points);
    }
    if(st.autoFollow&&st.customerMarker)
      _qfTrackingCamera(st.map,from,st.customerMarker.getLatLng(),false,r.points);

    _updateEtaPanel(
      bkId,
      st.qfFullRoute.distance==null?null:Math.round(st.qfFullRoute.distance*r.ratio),
      st.qfFullRoute.duration==null?null:Math.round(st.qfFullRoute.duration*r.ratio)
    );
    return true;
  }

  trim(workerPt);

  const now=Date.now();

  if(st.gpsFresh===false){
    clear();
    st.qfFastReroute=false;
    return;
  }

  if(st.qfRoutePending){
    if(st.qfFastReroute&&!st.qfRequestDetour&&_metersBetween(st.lastWorkerPt,workerPt)>=15)
      st.qfRouteController?.abort();
    return;
  }
  if(now<(st.qfRetryAt||0)||now-(st.lastRouteFetch||0)<(st.qfFastReroute?1500:8000))return;
  if(st.qfFullRoute&&st.lastWorkerPt&&_metersBetween(st.lastWorkerPt,workerPt)<10)return;

  st.qfRoutePending=true;
  st.lastRouteFetch=now;
  st.lastWorkerPt=workerPt;
  const controller=new AbortController();
  st.qfRouteController=controller;
  st.qfRequestDetour=Boolean(st.qfFastReroute);

  try{
    const points=await _fetchRoadRoute(workerPt,customerPt,AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]));

    if(_trkState[bkId]!==st||!st.map||controller.signal.aborted)return;

    if(st.gpsFresh===false||!points||points.length<2){
      clear();
      st.qfRouteFailures=(st.qfRouteFailures||0)+1;
      st.qfRetryAt=Date.now()+Math.min(30000,3000*2**(st.qfRouteFailures-1));
      return;
    }
    st.qfRouteFailures=0;
    st.qfRetryAt=0;

    st.qfFullRoute=points;
    st.qfRouteProgress=0;
    const latest=st.qfLatestPoint;
    st.qfFastReroute=!trim(latest)&&_metersBetween(workerPt,latest)>=15;

  }catch(e){
    if(_trkState[bkId]===st&&!controller.signal.aborted)clear();
  }finally{
    st.qfRoutePending=false;
    st.qfRouteController=null;
  }
}

/* Only builds the map — never called unless panel is open.
   Called by toggleTracking and updateTrackingMaps (when panel is open). */
function _reattachTrackingDom(id){
  const st = _trkState[id];
  if(!st || !st.map || !st.container) return;
  const slot = document.getElementById('trk-slot-'+id);
  if(!slot) return;
  if(st.container.parentNode !== slot){
    slot.appendChild(st.container);
    try{ st.map.invalidateSize(); }catch(e){}
  }
  _updateEtaPanel(id, st.lastDistance ?? null, st.lastDuration ?? null);
}

/* 4.9.6: tear down a tracking map instance — Leaflet map, in-flight
   marker animation frame, and stored state. index.html currently has
   no function that ever removes a _trkState entry. */
function _destroyTrackingMap(bkId){
  const st = _trkState[bkId];
  if(!st) return;
  if(st.marker?._animFrame) cancelAnimationFrame(st.marker._animFrame);
  try{ if(st.map) st.map.remove(); }catch(e){}
  delete _trkState[bkId];
}

/* Validate booking GPS without falling back to registered location. */
const TRACKING_GPS_MAX_AGE_MS = 120000;

function _hasWorkerPoint(b){
  return !!b && b.worker_live_lat != null && b.worker_live_lng != null &&
    Number.isFinite(Number(b.worker_live_lat)) && Number.isFinite(Number(b.worker_live_lng));
}

function _lastKnownText(b){
  const mins = Math.round((Date.now() - Date.parse(b.worker_last_seen)) / 60000);
  return 'Last known location' + (mins >= 1 ? ', updated ' + mins + ' min ago' : '');
}

function _hasFreshWorkerGPS(b){
  if(
    !b ||
    b.worker_live_lat == null ||
    b.worker_live_lng == null ||
    !b.worker_last_seen
  ) return false;

  const lat = Number(b.worker_live_lat);
  const lng = Number(b.worker_live_lng);
  const timestamp = Date.parse(b.worker_last_seen);
  const age = Date.now() - timestamp;

  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Number.isFinite(timestamp) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    age >= -10000 &&
    age <= TRACKING_GPS_MAX_AGE_MS
  );
}

async function _buildTrackingMap(b){
  if(!b) return;

  const trackingUser=CURRENT_SESSION?.user?.id;

  const detailOpen=()=>trackingUser &&
    CURRENT_SESSION?.user?.id===trackingUser &&
    isActivePage('bookings') &&
    qfBookingDetailId===String(b.id) &&
    document.getElementById('trk-wrap-'+b.id)?.classList.contains('open');

  if(!detailOpen()) return;

  /* Tracking is a booking-sensitive feature too — never initialise
     Leaflet, never touch worker location, before the reveal window. */
  if(!shouldReveal(b)){
    _showTrackingLockPlaceholder(b);
    return;
  }

  if(_trkState[b.id]?.map){
    try{
      _trkState[b.id].map.invalidateSize();
    }catch(e){}
    return;
  }
  if(!_hasWorkerPoint(b)){
    const msgEl = document.getElementById('trk-eta-'+b.id);

    if(msgEl){
      msgEl.textContent = b.worker_last_seen
        ? 'Waiting for updated professional location...'
        : 'Waiting for professional location...';
    }

    return;
  }

  try{
    await _loadCustomerLeaflet();
  }catch(err){
    const msgEl = document.getElementById('trk-eta-'+b.id);

    if(msgEl){
      msgEl.textContent = 'Unable to load tracking map. Please try again.';
    }

    return;
  }

  if(!detailOpen() || !shouldReveal(b) || !_hasWorkerPoint(b)) return;
  if(_trkState[b.id]?.map) return;

  const lat = Number(b.worker_live_lat);
  const lng = Number(b.worker_live_lng);

  const slot = document.getElementById('trk-slot-'+b.id);
  if(!slot) return;

  slot.innerHTML = ''; /* clear the lock placeholder if it was showing */
  const mapEl = document.createElement('div');
  mapEl.className = 'trk-map qf-map-awaiting-tiles';
  mapEl.id = 'trk-map-live-'+b.id;
  slot.appendChild(mapEl);

  const map = L.map(mapEl, {
  zoomControl:true,
  attributionControl:true,
  zoomSnap:0.5
})
               .setView([lat, lng], CONFIG.TRACKING_ZOOM);

  const trackingTiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
  maxZoom:19,
  className:'qf-map-tiles',
  attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
});

  const finishInitialTiles = () => {
    clearTimeout(initialTilesTimer);

    mapEl.classList.remove(
      'qf-map-awaiting-tiles'
    );

    trackingTiles.off('load', finishInitialTiles);
    map.off('unload', finishInitialTiles);
  };

  const initialTilesTimer = setTimeout(
    finishInitialTiles, 10000
  );

  trackingTiles.once('load', finishInitialTiles);
  map.once('unload', finishInitialTiles);
  trackingTiles.addTo(map);

  const workerIcon = L.divIcon({
    className: "worker-marker",
    html: `
      <div style="
        width:22px;height:22px;border-radius:50%;
        background:#ff6b35;border:3px solid white;
        box-shadow:0 0 8px rgba(0,0,0,.35);
        display:flex;align-items:center;justify-content:center;
        font-size:12px;color:#fff;
      ">🔧</div>
    `,
    iconSize:[28,28],
    iconAnchor:[14,14]
  });

  const marker = L.marker([lat, lng],{ icon:workerIcon }).addTo(map);

  /* State exists BEFORE any await so a live update landing mid-flight
     never races an uninitialised entry, and can always move the marker.
     Requirement 6/8: autoFollow starts true; lastWorkerPt tracks the
     last coordinates a route was actually fetched for. */
  _trkState[b.id] = { map, marker, container:mapEl, customerMarker:null, routeLine:null, initialized:false, lastRouteFetch:0, autoFollow:true, lastWorkerPt:null, gpsFresh:_hasFreshWorkerGPS(b) };

  const msgEl = document.getElementById('trk-eta-'+b.id);
  if(msgEl) msgEl.textContent = '📍 Live professional location';

  /* Requirement 6: Uber-style auto-follow. Any user-initiated drag
     disables it and reveals a Re-center button; tapping the button
     re-enables it and pans back to the worker without touching zoom.
     Attached once here at map creation — never re-attached, so no
     duplicate listeners accumulate across updates. */
  const recenterBtn = document.createElement('button');
  recenterBtn.textContent = '⦿ Re-center';
  recenterBtn.type = 'button';
  recenterBtn.className = 'trk-recenter-btn';
  mapEl.style.position = 'relative';
  mapEl.appendChild(recenterBtn);
  _trkState[b.id].recenterBtn = recenterBtn;
  recenterBtn.addEventListener('click', ()=>{
    const st = _trkState[b.id];
    if(!st) return;
    st.autoFollow = true;
    recenterBtn.style.display = 'none';
    _qfTrackingCamera(map,st.marker.getLatLng(),st.customerMarker?.getLatLng(),true,
      (st.routeLine?.getLatLngs()||[]).map(pt=>[pt.lat,pt.lng]));
  });
  const cleanupGestures=_qfTrackingGestures(map,()=>{
    const st=_trkState[b.id];
    if(!st||!st.autoFollow)return;
    st.autoFollow=false;
    map.stop();
    recenterBtn.style.display='block';
  });
  map.once('unload',cleanupGestures);
  const routeTimer=setInterval(()=>{
    const st=_trkState[b.id];
    if(document.hidden||!st||st.map!==map||!st.gpsFresh||!st.qfFastReroute||
        !st.qfLatestPoint||!st.customerMarker||
        !document.getElementById('trk-wrap-'+b.id)?.classList.contains('open'))return;
    void _drawOrUpdateRoute(b.id,st.qfLatestPoint,st.customerMarker.getLatLng());
  },1000);
  map.once('unload',()=>{
    clearInterval(routeTimer);
    _trkState[b.id]?.qfRouteController?.abort();
  });

  setTimeout(()=>{ map.invalidateSize(); }, CONSTANTS.MAP_INVALIDATE_DELAY_MS);
  if(msgEl && !_hasFreshWorkerGPS(b)) msgEl.textContent = _lastKnownText(b);

  /* ── Customer marker + route + ONE-TIME overview fit ──────────
     Everything below runs once per map instance. Wrapped so a
     network hiccup here can never break tracking (fallback #8). */
  try{
    const customer = await _resolveCustomerLatLng(b);
    if(_trkState[b.id]?.map !== map) return; /* torn down while awaiting */

    if(!customer){
      /* No area on this booking — keep worker tracking working exactly
         as before, just centred on the worker. */
      _trkState[b.id].initialized = true;
      return;
    }

    const customerIcon = L.divIcon({
      className: "customer-marker",
      html: `
        <div style="
          width:20px;height:20px;border-radius:50%;
          background:#2f9e5c;border:3px solid white;
          box-shadow:0 0 8px rgba(0,0,0,.35);
          display:flex;align-items:center;justify-content:center;
          font-size:11px;color:#fff;
        ">🏠</div>
      `,
      iconSize:[26,26],
      iconAnchor:[13,13]
    });
    const customerMarker = L.marker([customer.lat, customer.lng], { icon:customerIcon }).addTo(map);
    _trkState[b.id].customerMarker = customerMarker;

    /* Phase 4.7: destination building name — resolved once via the
       same Geoapify reverse-geocoding call used in the pin picker,
       against the same stored customer_lat/customer_lng. The pin
       is fixed once confirmed, so this never needs to re-run. */
    _geoapifyReverseGeocode(customer.lat, customer.lng).then(name=>{
      const bEl = document.getElementById('trk-building-'+b.id);
      if(bEl) bEl.textContent = name ? '🏠 '+name : '';
    }).catch(()=>{});

    const st=_trkState[b.id];
    st.initialized=true;

    if(st.autoFollow){
      _qfTrackingCamera(map,st.marker.getLatLng(),customer,true);
    }

    await _drawOrUpdateRoute(b.id, {lat,lng}, customer);
  }catch(err){
    console.error('_buildTrackingMap overview failed (worker tracking continues):', err);
    if(_trkState[b.id]) _trkState[b.id].initialized = true;
  }
}

/* Called by renderBookings() after every re-render.
   - If panel is closed: store coords, build map only when user opens panel
   - If panel is open and map exists: move marker only
   - If panel is open and no map: build it now */
function updateTrackingMaps(bookingList){
  /* 4.9.6: destroy any tracking map whose booking has left the active
     statuses — covers Completed, Cancelled, Rejected, Expired, or any
     other terminal status, since it's driven by current status alone
     rather than by which exit path was taken. bookingList here is
     always the full set (renderBookings passes `all`), so this never
     misses a booking that's just off the current tab. */
  const _activeTrkIds = new Set(
    bookingList.filter(b=>[CONSTANTS.BOOKING_STATUS.ACCEPTED,CONSTANTS.BOOKING_STATUS.WORKER_ON_WAY].includes(b.status)).map(b=>String(b.id))
  );
  Object.keys(_trkState).forEach(id=>{
    if(!_activeTrkIds.has(String(id))) _destroyTrackingMap(id);
  });

  bookingList.forEach(b=>{
    if(![CONSTANTS.BOOKING_STATUS.ACCEPTED,CONSTANTS.BOOKING_STATUS.WORKER_ON_WAY].includes(b.status)) return;

    if(!shouldReveal(b)){
      _showTrackingLockPlaceholder(b);
      return; /* never reach coordinate/map logic before reveal */
    }

    const lat = b.worker_live_lat != null ? Number(b.worker_live_lat) : null;
    const lng = b.worker_live_lng != null ? Number(b.worker_live_lng) : null;
    const hasFreshGPS = _hasFreshWorkerGPS(b);
    if(_trkState[b.id]) _trkState[b.id].gpsFresh = hasFreshGPS;
    const msgEl = document.getElementById('trk-eta-'+b.id);
    const wrap  = document.getElementById('trk-wrap-'+b.id);
    const isOpen = wrap?.classList.contains('open');

    if(!hasFreshGPS){
      const tracking=_trkState[b.id];
      if(tracking){tracking.qfFullRoute=null;tracking.qfRouteProgress=0;tracking.routeLine?.setLatLngs([]);tracking.lastDistance=null;tracking.lastDuration=null;}
      if(msgEl){
        msgEl.textContent = b.worker_last_seen
          ? '⚠️ Professional location outdated. Waiting for update...'
          : 'Waiting for professional location...';
      }

      const distEl = document.getElementById('trk-dist-'+b.id);
      const timeEl = document.getElementById('trk-time-'+b.id);

      if(distEl) distEl.textContent = '--';
      if(timeEl) timeEl.textContent = '--';
      const speedEl=document.getElementById('trk-speed-'+b.id);
      if(speedEl){
        speedEl.hidden=true;
        speedEl.textContent='';
      }

      if(_hasWorkerPoint(b)){
        if(msgEl) msgEl.textContent = _lastKnownText(b);
        if(isOpen && !_trkState[b.id]?.map) _buildTrackingMap(b);
      }

      // Keep the last known map position, but do not label it live.
      // Resume normal tracking when a fresh GPS fix arrives.
      return;
    }

    if(_trkState[b.id]?.map){
      /* Map exists — move marker, never recreate */
      const st = _trkState[b.id];
      /* Requirement 5: glide, don't jump. Requirement 7: panTo never
         changes zoom, so the user's zoom level is always preserved. */
      _animateMarkerTo(st.marker, lat, lng, 900);
      if(st.autoFollow && isOpen){
        _qfTrackingCamera(st.map,{lat,lng},st.customerMarker?.getLatLng());
      }
      /* Live speed: every NEW GPS fix (worker_last_seen changes) updates the
         speed estimate, then distance and ETA are recomputed. Between route
         refreshes the distance is reduced by the straight-line progress made
         since the last route fetch. Polls that return the same fix are
         ignored by the tracker. */
      if(!st.speedTracker) st.speedTracker = _newSpeedTracker();
      _feedSpeedSample(st.speedTracker, {lat, lng}, Date.parse(b.worker_last_seen));
      if(st.lastDistance != null && st.routePt){
        const _left = Math.max(0, st.lastDistance - _metersBetween(st.routePt, {lat, lng}));
        _renderEtaPanel(b.id, _left, st.lastDuration);
      }
      if(msgEl) msgEl.textContent = '📍 Live professional location';
      /* Phase 4.4/4.7: refresh the road route on every live GPS fix,
         but _drawOrUpdateRoute now skips the Geoapify call itself if
         the worker hasn't actually moved (Requirement 8) — this call
         stays unconditional so the marker/ETA path is untouched.
         Reuses the existing routeLine (setLatLngs only — never
         recreated). Fire-and-forget: _drawOrUpdateRoute already
         guards against races if the map is torn down mid-request,
         and never draws a straight/dashed fallback. Customer marker
         is never moved. */
      if(st.customerMarker){
        const c = st.customerMarker.getLatLng();
        _drawOrUpdateRoute(b.id, {lat, lng}, {lat:c.lat, lng:c.lng});
      }
      return;
    }

    /* No map yet — only build if panel is open (has real dimensions) */
    if(isOpen){
      _buildTrackingMap(b);
    } else {
      /* Panel closed — update message, map will be built when user opens */
      if(msgEl) msgEl.textContent = '📍 Live professional location';
    }
  });
}

/* ── MY BOOKINGS ──────────────────────────────────────────── */
let customerRequests=[];
let qfExpiredRequests=[];
let customerQuotes=[];
let quotationWorkers=new Map();
let quotationDistances=new Map();

let _customerNegotiationSoundChannel=null;
const _customerHeardNegotiationEvents=new Set();



let qfQuoteAudioUser=null;
let qfQuoteAudioSnapshot=null;

function qfIncomingQuoteSound(userId,quoteId,amount,round){
  if(!userId || !quoteId) return;

  if(CURRENT_SESSION?.user?.id!==userId) return;

  if(!Number.isFinite(Number(amount))) return;

  window.QFSound?.notifyQuote(
    'customer:quote-incoming:'+
    userId+':'+quoteId+':'+
    Number(amount)+':'+Number(round||0)
  );
}

function qfObserveCustomerQuotes(userId,rows){
  if(!userId ||
     CURRENT_SESSION?.user?.id!==userId){
    return;
  }

  const current=new Map();

  for(const quote of rows||[]){
    if(!quote?.id) continue;

    current.set(String(quote.id),{
      status:quote.status,
      amount:Number(quote.amount),
      round:Number(quote.round||0)
    });
  }

  if(qfQuoteAudioUser===userId &&
     qfQuoteAudioSnapshot){

    for(const [id,state] of current){
      if(state.status!=='quoted') continue;

      const previous=qfQuoteAudioSnapshot.get(id);

      const changed=!previous ||
        previous.status!=='quoted' ||
        previous.amount!==state.amount ||
        previous.round!==state.round;

      if(changed){
        qfIncomingQuoteSound(
          userId,id,state.amount,state.round
        );
      }
    }
  }

  qfQuoteAudioUser=userId;
  qfQuoteAudioSnapshot=current;
}

function startCustomerNegotiationSounds(){
  const userId=CURRENT_SESSION?.user?.id;

  if(!userId || _customerNegotiationSoundChannel) return;

  const channel=sb.channel(
    'customer-negotiation-sounds-'+userId
  );

  _customerNegotiationSoundChannel=channel;

  channel.on(
    'postgres_changes',
    {
      event:'INSERT',
      schema:'public',
      table:'quote_negotiation_history'
    },
    payload=>{
      if(_customerNegotiationSoundChannel!==channel) return;
      if(CURRENT_SESSION?.user?.id!==userId) return;

      const event=payload.new;

      if(event?.sender_role!=='worker') return;

      if(![
        'initial_quote',
        'updated_quote',
        'revised_quote',
        'offer_accepted',
        'offer_declined',
        'quote_withdrawn'
      ].includes(event.action)) return;

      if(event.id==null) return;

      const eventId=String(event.id);

      if(_customerHeardNegotiationEvents.has(eventId)) return;

      _customerHeardNegotiationEvents.add(eventId);

      try{
        if([
          'initial_quote',
          'updated_quote',
          'revised_quote'
        ].includes(event.action)){

          qfIncomingQuoteSound(
            userId,
            event.quote_id,
            event.amount,
            event.round
          );

        }else if(event.action==='offer_accepted'){

          qfQuoteAgreedSound(
            userId,
            event.quote_id,
            event.amount,
            event.round
          );

        }else{

          window.QFSound?.notifyQuote(
            'customer:negotiation:'+userId+':'+eventId
          );

        }
      }catch(err){
        console.warn(
          '[QuickFix] Negotiation sound:',err
        );
      }
    }
  ).subscribe();
}

function stopCustomerNegotiationSounds(){
  qfQuoteAudioUser=null;
  qfQuoteAudioSnapshot=null;

  const channel=_customerNegotiationSoundChannel;
  _customerNegotiationSoundChannel=null;
  _customerHeardNegotiationEvents.clear();

  if(channel){
    sb.removeChannel(channel).catch(err=>{
      console.warn(
        '[QuickFix] Negotiation sound unsubscribe:',err
      );
    });
  }
}

const quotationRouteCache=new Map();
const quotationRouteLoading=new Set();
const QUOTATION_ROUTE_CACHE_MS=60*1000;
let _customerRequestsLoading=false;
let _customerQuotationChannel=null;
let _customerQuotationChannelUser=null;
let _customerQuotationRefreshTimer=null;
let _customerQuotationFallbackTimer=null;

let _customerQuotationGeneration=0;
let _customerQuotationRefreshing=false;

function startCustomerQuotationFallback(){
  if(_customerQuotationFallbackTimer!==null) return;

  _customerQuotationFallbackTimer=setInterval(()=>{
    if(
      document.hidden ||
      !navigator.onLine ||
      !CURRENT_SESSION?.user?.id ||
      !document.getElementById('page-requests')
        ?.classList.contains('on')
    ) return;

    if(!_customerQuotationChannel){
      startCustomerQuotationRealtime();
    }

    scheduleCustomerQuotationRefresh();
  },30000);
}

function scheduleCustomerQuotationRefresh(){
  if(
    !_customerQuotationChannel ||
    !navigator.onLine
  ) return;
  clearTimeout(_customerQuotationRefreshTimer);
  const generation=_customerQuotationGeneration;
  const userId=CURRENT_SESSION?.user?.id;

  const isCurrent=()=>
    generation===_customerQuotationGeneration &&
    Boolean(userId) &&
    CURRENT_SESSION?.user?.id===userId &&
    Boolean(_customerQuotationChannel) &&
    document.getElementById('page-requests')
      ?.classList.contains('on');
  _customerQuotationRefreshTimer=setTimeout(async ()=>{
    _customerQuotationRefreshTimer=null;
    if(!isCurrent()) return;
    if(
      _customerQuotationRefreshing ||
      _customerRequestsLoading ||
      _customerCounterSubmitting ||
      _customerQuoteActionPending
    ){
      scheduleCustomerQuotationRefresh();
      return;
    }

    _customerQuotationRefreshing=true;
    try{
      const modal=document.getElementById(
        'customerNegotiationModal'
      );

      const quoteId=modal?.classList.contains('on')
        ? activeCustomerQuoteId
        : null;
      await loadCustomerRequests();
      if(!isCurrent()) return;
      if(
        quoteId &&
        activeCustomerQuoteId===quoteId &&
        modal?.classList.contains('on')
      ){
        if(
          _customerCounterSubmitting ||
          _customerQuoteActionPending
        ){
          scheduleCustomerQuotationRefresh();
          return;
        }

        await negotiateCustomerQuote(
          quoteId,
          null,
          null,
          true
        );
      }
    }catch(err){
      console.warn(
        '[QuickFix] Customer quotation refresh:',
        err
      );
    }finally{
      _customerQuotationRefreshing=false;
    }
  },300);
}
function stopCustomerQuotationRealtime(){
  quotationRouteCache.clear();
  _customerQuotationGeneration++;
  _customerNegotiationLoadVersion++;
  activeCustomerQuoteId=null;
  document.getElementById(
    'customerNegotiationModal'
  )?.classList.remove('on');

  clearTimeout(_customerQuotationRefreshTimer);
  _customerQuotationRefreshTimer=null;

  clearInterval(_customerQuotationFallbackTimer);
  _customerQuotationFallbackTimer=null;

  const channel=_customerQuotationChannel;
  _customerQuotationChannel=null;
  _customerQuotationChannelUser=null;

  if(channel){
    sb.removeChannel(channel).catch(err=>{
      console.warn(
        '[QuickFix] Customer quotation unsubscribe:',
        err
      );
    });
  }
}

function startCustomerQuotationRealtime(){
  const userId=CURRENT_SESSION?.user?.id;
  if(!userId) return;
  if(
    _customerQuotationChannel &&
    _customerQuotationChannelUser===userId
  ) return;

  stopCustomerQuotationRealtime();
  _customerQuotationChannelUser=userId;
  const channel=sb.channel(
    'customer-quotations-'+userId+
    '-'+_customerQuotationGeneration
  );

  _customerQuotationChannel=channel;
  const onQuotationChange=()=>{
    if(_customerQuotationChannel!==channel) return;
    if(CURRENT_SESSION?.user?.id!==userId) return;
    scheduleCustomerQuotationRefresh();
  };

  channel
    .on(
      'postgres_changes',
      {
        event:'INSERT',
        schema:'public',
        table:'quotes'
      },
      onQuotationChange
    )
    .on(
      'postgres_changes',
      {
        event:'UPDATE',
        schema:'public',
        table:'quotes'
      },
      onQuotationChange
    )
    .on(
      'postgres_changes',
      {
        event:'UPDATE',
        schema:'public',
        table:'service_requests',
        filter:`user_id=eq.${userId}`
      },
      onQuotationChange
    )
    .subscribe(status=>{
      if(status==='CLOSED'){
        if(_customerQuotationChannel!==channel) return;
        _customerQuotationChannel=null;
        _customerQuotationChannelUser=null;
        const generation=++_customerQuotationGeneration;
        setTimeout(()=>{
          if(generation!==_customerQuotationGeneration) return;
          if(CURRENT_SESSION?.user?.id!==userId) return;
          if(_customerQuotationChannel) return;
          if(!document.getElementById('page-requests')
            ?.classList.contains('on')) return;
          startCustomerQuotationRealtime();
        },2000);

        return;
      }

      if(_customerQuotationChannel!==channel) return;
      if(status==='SUBSCRIBED'){
        scheduleCustomerQuotationRefresh();
      }else if(
        status==='CHANNEL_ERROR' ||
        status==='TIMED_OUT'
      ){
        console.warn(
          '[QuickFix] Customer quotation realtime:',
          status
        );

        scheduleCustomerQuotationRefresh();
      }
    });

  startCustomerQuotationFallback();
}

function recoverCustomerDashboardSync(){
  if(
    document.hidden ||
    !navigator.onLine ||
    !CURRENT_SESSION?.user?.id
  ) return;

  if(
    document.getElementById('page-requests')
      ?.classList.contains('on')
  ){
    if(!_customerQuotationChannel){
      startCustomerQuotationRealtime();
    }

    scheduleCustomerQuotationRefresh();
  }

  if(
    document.getElementById('page-bookings')
      ?.classList.contains('on')
  ){
    refreshCustomerBookings(true);
  }
}

document.addEventListener(
  'visibilitychange',
  recoverCustomerDashboardSync
);

window.addEventListener(
  'online',
  recoverCustomerDashboardSync
);

async function loadCustomerRequests(){
  const list=document.getElementById('customerRequestList');
  if(!list || _customerRequestsLoading) return;
  _customerRequestsLoading=true;
  try{
    const {data:{session}}=await sb.auth.getSession();

    if(!session){
      list.textContent='Please log in to view your requests.';
      return;
    }

    const {data:requests,error:requestError}=await sb
      .rpc('get_customer_requests');
    if(requestError) throw requestError;
    const now=Date.now();
    customerRequests=(requests||[]).filter(r=>
      r.status==='open' &&
      new Date(r.expires_at).getTime()>now
    );
    qfExpiredRequests=(requests||[]).filter(r=>
      r.status==='expired'||
      (r.status==='open'&&r.expires_at&&new Date(r.expires_at).getTime()<=now)
    );
    customerQuotes=[];
    quotationWorkers=new Map();
    quotationDistances=new Map();

    if(customerRequests.length){
      const requestIds=customerRequests.map(r=>r.id);

      const {data:quotes,error:quoteError}=await sb
        .from('quotes')
        .select('*')
        .in('request_id',requestIds)
        .in('status',['quoted','countered','agreed'])
        .order('amount',{ascending:true});
      if(quoteError) throw quoteError;
      customerQuotes=quotes||[];
      if(customerQuotes.length){
        try{
          const {data:distances,error:distanceError}=await sb.rpc(
            'get_customer_quote_distances'
          );

          if(distanceError) throw distanceError;
          quotationDistances=new Map(
            (distances||[]).map(d=>[
              d.quote_id,
              d.distance_km
            ])
          );
        }catch(err){
          console.warn(
            '[QuickFix] Quotation distances:',
            err
          );
        }
      }

      const workerIds=[
        ...new Set(customerQuotes.map(q=>q.worker_id))
      ];

      if(workerIds.length){
        const {data:workers,error:workerError}=await sb.rpc(
          'get_customer_worker_profiles',
          {
            p_worker_ids:workerIds,
            p_available_only:false
          }
        );

        if(workerError) throw workerError; const {data:statsRows,error:statsError}=await sb.rpc("get_customer_worker_stats",{p_worker_ids:workerIds}); if(statsError) console.warn("[QuickFix] Quotation ratings:",statsError.message); quotationStats=new Map((statsRows||[]).map(s=>[s.worker_id,s]));
        quotationWorkers=new Map(
          (workers||[]).map(w=>[w.id,w])
        );
      }
    }

    if(CURRENT_SESSION?.user?.id!==session.user.id) return;

    qfObserveCustomerQuotes(
      session.user.id,
      customerQuotes
    );

    renderCustomerRequests();
  }catch(err){
    console.error('[QuickFix] Customer requests:',err);

    list.innerHTML=`
      <div class="empty">
        <h3>Unable to load service requests</h3>
        <p>${escHtml(err.message||'Please try again.')}</p>
      </div>`;
  }finally{
    _customerRequestsLoading=false;
  }
}

function renderCustomerRequests(){
  const list=document.getElementById('customerRequestList');
  if(!list) return;

  const expandedQuotes=new Set(
    [...list.querySelectorAll('.quotation-card[open]')]
      .map(el=>el.dataset.quoteId)
  );

  const expandedBreakdowns=new Set(
    [...list.querySelectorAll('.quotation-cost-breakdown[open]')]
      .map(el=>el.closest('.quotation-card')?.dataset.quoteId)
      .filter(Boolean)
  );

  const activeElement=document.activeElement;
  const focusedQuote=list.contains(activeElement)
    ? activeElement.closest('.quotation-card')?.dataset.quoteId
    : null;

  const focusedControl=focusedQuote
    ? [...activeElement.classList].find(cls=>
        [
          'quotation-card-header',
          'quotation-breakdown-toggle',
          'quotation-route-btn',
          'quotation-accept-btn',
          'quotation-negotiate-btn',
          'quotation-decline-btn',
          'quotation-checkout-btn',
          'negotiation-view-btn',
          'negotiation-decline-btn'
        ].includes(cls)
      )
    : null;

  const expiredOpen=Boolean(list.querySelector('.qf-expired-requests[open]'));
  if(!customerRequests.length){
    list.innerHTML=`
      <div class="empty">
        <div class="emptyico qf-service-icon"><svg class="ic" aria-hidden="true"><use href="#i-req"/></svg></div>
        <h3>No active service requests</h3>
        <p>Your open requests will appear here.</p>
      </div>`+qfExpiredRequestHtml(expiredOpen);
    return;
  }

  list.innerHTML=customerRequests.map(r=>{
    const quotes=customerQuotes.filter(
      q=>q.request_id===r.id
    );

    return `
      <div class="csec qf-static-margin-bottom-4">

        <div class="qf-static-display-justify-content-4">
          <strong>${escHtml(r.category)}</strong>

          <span class="qf-static-color-font-size-5">
            ${r.is_emergency?'🚨 Emergency':'🟢 Open Request'}
          </span>
        </div>

        ${r.preference_fallback_at && !r.preferred_worker_id ? `
          <p class="qf-static-font-size-color-5" role="status"><strong>Request forwarded to eligible professionals.</strong> No preference fee applies.</p>
        `:''}
        ${r.preferred_worker_id?`
          <p class="qf-static-font-size-color-5">
            <strong>Preferred professional only</strong>
            · ₹${Number(r.preference_fee)} preference fee
          </p>
          <button type="button" class="btn bo qf-preferred-request-fallback" onclick="qfPreferredFallback(${escHtml(JSON.stringify(r.id))})">
            Cancel and use any professional
          </button>
        `:''}
        <p class="qf-static-white-space-overflow-wrap">${escHtml(r.description_original||'')}</p>

        <p class="qf-static-font-size-color-5">
          📅 ${escHtml(r.scheduled_date?fmtDate(r.scheduled_date):'—')}
          · 🕒 ${escHtml(r.scheduled_time?fmt12(r.scheduled_time):'—')}
        </p>

        <div class="qf-static-border-top-margin-top">

          <strong>
            Received Quotations (${quotes.length})
          </strong>

          ${quotes.length
            ? `
              <div class="quotation-grid">
                ${quotes.map((q,i)=>renderCustomerQuote(
                  r,
                  q,
                  i+1,
                  expandedQuotes.has(String(q.id)),
                  expandedBreakdowns.has(String(q.id))
                )).join('')}
              </div>
            `
            : `
              <div class="qf-static-padding-text-align-2">
                ⏳ Waiting for professionals to submit quotations…
              </div>
            `
          }

        </div>
      </div>`;
  }).join('');

  list.insertAdjacentHTML('beforeend',qfExpiredRequestHtml(expiredOpen));
  if(focusedQuote && focusedControl && !document.hidden){
    const card=[...list.querySelectorAll('.quotation-card')]
      .find(el=>el.dataset.quoteId===focusedQuote);

    const control=card?.querySelector('.'+focusedControl);

    if(control && !control.disabled){
      control.focus({preventScroll:true});
    }
  }
}


const qfPreferredCancelling=new Set();

async function qfPreferredFallback(id){

  const r=customerRequests.find(
    item=>item.id===id && item.preferred_worker_id
  );

  const uid=CURRENT_SESSION?.user?.id;

  if(!r||!uid||qfPreferredCancelling.has(id)) return;

  qfPreferredCancelling.add(id);

  try{
    if(!await showConfirm(
      'Cancel this preferred request and start a new request to nearby professionals?',
      {
        title:'Change professional preference',
        okText:'Cancel and continue'
      }
    ))return;

    if(CURRENT_SESSION?.user?.id!==uid)return;

    const {data,error}=await sb.rpc(
      'cancel_request',
      {p_request_id:id}
    );

    if(error||!data?.success){
      throw new Error(
        data?.error||error?.message||'Unable to cancel request.'
      );
    }

    if(CURRENT_SESSION?.user?.id!==uid)return;

    await loadCustomerRequests();
    await openBookingForRole(r.category);

  }catch(error){
    showToast(error.message);
  }finally{
    qfPreferredCancelling.delete(id);
  }
}

function renderQuotationRouteDetails(quote){
  const quoteId=escHtml(JSON.stringify(quote.id));
  const cached=quotationRouteCache.get(quote.id);
  const validCache=
    cached &&
    cached.userId===CURRENT_SESSION?.user?.id &&
    Date.now()-cached.timestamp<QUOTATION_ROUTE_CACHE_MS;
  if(validCache){
    return `
      <div class="quotation-route-details">

        <div class="quotation-road-distance">
          🛣️ Road distance:
          ${_fmtDistance(cached.distance)}
        </div>

        <div class="quotation-eta">
          ⏱️ Estimated travel time:
          ${escHtml(_fmtDuration(cached.duration))}
        </div>

        <p class="quotation-route-note">
          Estimate from the professional's location when checked.
          Actual arrival time may vary as the professional moves.
        </p>

      </div>
    `;
  }

  const loading=quotationRouteLoading.has(quote.id);
  return `
    <div class="quotation-route-details">

      <button
        type="button"
        class="btn quotation-route-btn"
        ${loading?'disabled':''}
        onclick="loadCustomerQuotationRoute(
          ${quoteId},
          this
        )">

        ${loading
          ? '⏳ Calculating route...'
          : '🛣️ Check Road Distance & ETA'}

      </button>

    </div>
  `;
}

async function loadCustomerQuotationRoute(quoteId,btn){
  const userId=CURRENT_SESSION?.user?.id;
  if(!userId) return;
  if(quotationRouteLoading.has(quoteId)) return;
  const quote=customerQuotes.find(
    q=>q.id===quoteId
  );

  if(
    !quote ||
    !['quoted','countered','agreed'].includes(quote.status)
  ){
    showToast('⚠️ Quotation no longer available.');
    return;
  }

  const cached=quotationRouteCache.get(quoteId);
  if(
    cached &&
    cached.userId===userId &&
    Date.now()-cached.timestamp<QUOTATION_ROUTE_CACHE_MS
  ){
    renderCustomerRequests();
    return;
  }

  quotationRouteLoading.add(quoteId);
  if(btn){
    btn.disabled=true;
    btn.textContent='⏳ Calculating route...';
  }

  try{
    const {
      data:{session},
      error:sessionError
    }=await sb.auth.getSession();

    if(sessionError) throw sessionError;
    if(
      !session?.access_token ||
      session.user?.id!==userId ||
      CURRENT_SESSION?.user?.id!==userId
    ) return;

    const routeUrl=
      `${SUPABASE_URL}/functions/v1/geoapify-proxy`+
      `?type=quotation-routing`+
      `&quote_id=${encodeURIComponent(quoteId)}`;

    const response=await fetch(
      routeUrl,
      {
        headers:{
          Authorization:`Bearer ${session.access_token}`
        },
        cache:'no-store'
      }
    );

    if(!response.ok){
      throw new Error(
        'Quotation route is unavailable.'
      );
    }

    const route=await response.json();
    if(CURRENT_SESSION?.user?.id!==userId) return;
    if(
      !route ||
      typeof route.distance!=='number' ||
      typeof route.duration!=='number' ||
      !Number.isFinite(route.distance) ||
      !Number.isFinite(route.duration) ||
      route.distance<0 ||
      route.duration<0
    ){
      throw new Error(
        'Road distance or travel time is unavailable.'
      );
    }

    if(!customerQuotes.some(
      q=>q.id===quoteId &&
      ['quoted','countered','agreed'].includes(q.status)
    )) return;

    quotationRouteCache.set(
      quoteId,
      {
        userId,
        distance:route.distance,
        duration:route.duration,
        timestamp:Date.now()
      }
    );
  }catch(err){
    console.warn(
      '[QuickFix] Quotation route:',
      err
    );

    if(CURRENT_SESSION?.user?.id===userId){
      showToast(
        '⚠️ Route unavailable. Approximate distance is still available.'
      );
    }
  }finally{
    quotationRouteLoading.delete(quoteId);
    if(btn){
      btn.disabled=false;
      btn.textContent='🛣️ Check Road Distance & ETA';
    }

    if(
      CURRENT_SESSION?.user?.id===userId &&
      document.getElementById('page-requests')
        ?.classList.contains('on')
    ){
      renderCustomerRequests();
    }
  }
}

// QuickFix V2 quotation pricing.
function qfPricingV2(amount,emergency){
    const q=Number(amount);
    if(!Number.isSafeInteger(q)||q<1||q>100000)throw Error('Invalid quotation.');
    const a=emergency?85:90,b=emergency?85:87,c=emergency?80:85;
    const l1=200*a/100,l2=l1+300*b/100;
    const base=Math.round(q<=l1?q*100/a:q<=l2?200+(q-l1)*100/b:500+(q-l2)*100/c);
    const fee=base-q;
    const f1=200*(100-a)/100,f2=300*(100-b)/100;
    const platformFee=Math.round((Math.min(fee,f1)*60+Math.min(Math.max(fee-f1,0),f2)*65+Math.max(fee-f1-f2,0)*70)/100);
    return {quotation:q,base,platformFee,convenienceFee:fee-platformFee,workerEarning:q,totalFee:fee};
}

function qfQuoteBase(amount,isEmergency){
    return qfPricingV2(amount,isEmergency).base;
}

function qfV2QuoteRows(quote,amount){
    const b=quote?.breakdown;
    if(!b)return [];

    const v=[
        Number(b.labour||0),
        Number(b.parts||0)+Number(b.material||0),
        Number(b.other||0)
    ];

    if(!v.every(n=>Number.isSafeInteger(n)&&n>=0)||
        v.reduce((a,b)=>a+b,0)!==Number(quote.amount))return [];

    const rows=[
        ['Labour',v[0]],
        ['Parts & material',v[1]],
        ['Other',v[2]]
    ];

    const discount=Number(quote.amount)-Number(amount);
    if(discount>0)rows.push(['Negotiation discount',-discount]);

    return rows;
}

function qfV2Money(n){
    return (n<0?'-':'')+'\u20B9'+Math.abs(Number(n));
}

function qfV2Row(label,value){
    return '<div class="quotation-cost-row'+(/^(Platform fee|Convenience fee|Preferred professional fee)$/.test(label)?' qf-quote-fee':'')+'"><span>'+escHtml(label)+'</span><strong>'+escHtml(qfV2Money(value))+'</strong></div>';
}

const qfDisplayQuoteCache=new Map();
function qfV2BookingDetails(b){
    if(Number(b.qf_pricing_version)!==2||
       ['Cancelled','Rejected'].includes(b.status)||
       !Number(b.worker_earning)||b.workload_revision?.state==='approved')return '';

    const p=qfPricingV2(Number(b.worker_earning),Boolean(b.is_emergency));

    const rows=[
        '<div class="qf-quote-heading"><strong>Quotation</strong><strong>'+qfV2Money(p.quotation)+'</strong></div>',
        (b.qfDisplayQuote?'<div class="qf-quote-items">'+qfV2QuoteRows(b.qfDisplayQuote,p.quotation).map(([label,value])=>qfV2Row(label,value)).join('')+'</div>':''),
        qfV2Row('Platform fee',p.platformFee),
        qfV2Row('Convenience fee',p.convenienceFee)
    ];

    if(Number(b.preference_fee)>0)
        rows.push(qfV2Row('Preferred professional fee',Number(b.preference_fee)));

    if(Number(b.discount_amount)>0)
        rows.push(qfV2Row('QuickCoins discount',-Number(b.discount_amount)));

    if(Number(b.milestone_discount)>0)
        rows.push(qfV2Row('Loyalty discount',-Number(b.milestone_discount)));

    if(b.pass_used)
        rows.push('<div class="quotation-cost-row">QuickPass: Booking covered</div>');

    rows.push('<div class="quotation-cost-row quotation-cost-total"><strong>Net payable</strong><strong>'+qfV2Money(Number(b.price))+'</strong></div>');

    return '<details class="quotation-cost-breakdown qf-quote-price-card qf-quote-v2-flat qf-final-quote" data-qf-price="'+escHtml(String(b.id))+'"><summary class="quotation-breakdown-toggle">'+(b.status==='Completed'?'Final quote':'Price details')+'<strong>'+qfV2Money(Number(b.price))+'</strong></summary><div class="quotation-cost-content">'+rows.join('')+'</div></details>';
}

function qfQuotePriceMoney(value){
  return Number.isFinite(value)&&value>=0
    ? '\u20B9'+value.toLocaleString('en-IN',{minimumFractionDigits:Number.isInteger(value)?0:2,maximumFractionDigits:2})
    : '\u2014';
}

var quotationStats=new Map(); function qfQuoteRating(request,quote){ const s=quotationStats.get(quote.worker_id); if(!s) return "<div class=\"qf-rating\">Rating unavailable</div>"; const count=Number(s.review_count)||0; const score=Number(s.rating)||0; const jobs=Number(s.completed_jobs)||0; const stars=Math.max(0,Math.min(5,Math.round(score))); const level=count===0?["New","is-new"]:score>=4.5?["Excellent","is-excellent"]:score>=4?["Very good","is-good"]:score>=3?["Average","is-average"]:score>=2?["Below average","is-poor"]:["Poor","is-poor"]; const others=customerQuotes.filter(q=>q.request_id===request.id); const best=Math.max(0,...others.map(q=>{ const o=quotationStats.get(q.worker_id); return o&&Number(o.review_count)>0?Number(o.rating):0; })); const top=others.length>1&&count>0&&score>=4&&score===best; return "<div class=\"qf-rating\">"+(count?"<span class=\"qf-rating-stars\" aria-hidden=\"true\">"+"\u2605".repeat(stars)+"\u2606".repeat(5-stars)+"</span><strong>"+score.toFixed(1)+" / 5</strong>":"")+"<span class=\"qf-rating-tag "+level[1]+"\">"+level[0]+"</span>"+(top?"<span class=\"qf-rating-tag is-top\">Top rated here</span>":"")+"<span>"+(count?count+(count===1?" review":" reviews"):"No reviews yet")+" \u00B7 "+jobs+(jobs===1?" job":" jobs")+" completed</span></div>"; } function renderCustomerQuote(
  request,
  quote,
  position,
  expanded=false,
  breakdownExpanded=false
){
  const worker=quotationWorkers.get(quote.worker_id)||{};

  const quotedAmount=Number(
    quote.status==='agreed'
      ? quote.agreed_amount
      : quote.amount
  );

  const priceV2=qfPricingV2(quotedAmount,request.is_emergency);
  const base=priceV2.base;

  const preferenceFee=Number(request.preference_fee||0);
  const total=base+preferenceFee;

  const quoteStatusLabel={
    agreed:'✓ Price Agreed',
    countered:'💬 Negotiating',
    quoted:Number(quote.round)>0?'Revised Quote':'New Quote',
    withdrawn:'Withdrawn',
    declined:'Declined'
  }[quote.status]||String(quote.status||'Quotation');

  return `
  <div class="quotation-card qf-quote-shell" data-quote-id="${escHtml(String(quote.id))}">
    <details
      class="quotation-card qf-quote-inner"
      data-quote-id="${escHtml(String(quote.id))}"
      name="request-quotes-${escHtml(String(request.id))}"
      ${expanded?'open':''}>

      <summary class="quotation-card-header">

        <div class="quotation-summary-top">
          <span class="quotation-card-label">
            Quotation ${position}
          </span>

          <span class="quotation-summary-total">
            <small>Estimated total</small>
            <strong class="quotation-card-price">
              ₹${total}
            </strong>
          </span>
        </div>

        <div class="quotation-summary-info">

        ${qfQuoteRating(request,quote)}

        <div>
          🛠️ ${worker.exp!=null && String(worker.exp).trim()
            ? escHtml(
                /^\d+(\.\d+)?$/.test(String(worker.exp).trim())
                  ? String(worker.exp).trim()+' years'
                  : String(worker.exp).trim()
              )+' experience'
            : 'Experience unavailable'}
        </div>

        <div class="quotation-distance">
          📍 ${
            quotationDistances.get(quote.id)!=null &&
            Number.isFinite(
              Number(quotationDistances.get(quote.id))
            )
              ? Number(
                  quotationDistances.get(quote.id)
                ).toFixed(1)+' km away (approx.)'
              : 'Distance unavailable'
          }
        </div>

        </div>

        <div class="quotation-summary-bottom">
          <span class="quotation-summary-status ${
            quote.status==='agreed'?'is-agreed':''
          }">
            ${escHtml(quoteStatusLabel)}
          </span>

          <span class="quotation-expand-label">
            Details
          </span>
        </div>

      </summary>

      <div class="quotation-expanded-content">

        <div class="quotation-cost-breakdown qf-quote-price-card qf-quote-v2-flat">
        <div class="quotation-cost-content">
          <div class="qf-quote-price-head">
            <span class="qf-quote-price-label"><strong>Quotation</strong></span>
            <strong class="qf-quote-price-value">${qfQuotePriceMoney(quotedAmount)}</strong>
          </div>
          <div class="qf-quote-v2-items">
            ${qfV2QuoteRows(quote,quotedAmount).map(([label,value])=>qfV2Row(label,value)).join('')}
          </div>
          ${qfV2Row('Platform fee',priceV2.platformFee)}
  ${qfV2Row('Convenience fee',priceV2.convenienceFee)}
  ${preferenceFee?qfV2Row('Preferred professional fee',preferenceFee):''}
  <div class="quotation-cost-row quotation-cost-total"><strong>Net payable</strong><strong>${qfQuotePriceMoney(total)}</strong></div>
  <div class="qf-included-benefits"><strong>Included benefits</strong><ul>
  <li>7-day service warranty on eligible bookings</li><li>Customer complaint support</li><li>OTP-verified job completion</li></ul></div>
<small class="qf-quote-price-note">Eligible discounts and benefits are applied at checkout.</small>
        </div>
      </div>
      <div class="quotation-card-info">${renderQuotationRouteDetails(quote)}</div>

      </div>
    </details>
    <div class="quotation-expanded-content qf-quote-always-actions">
      ${quote.status==='agreed'?`
        <div class="negotiation-agreed">

          <div class="quotation-agreed-heading">
            <strong>✓ Price Agreed</strong>
            <span>₹${total}</span>
          </div>

          <p class="quotation-agreed-note">
            Agreed quotation: ₹${Number(quote.agreed_amount)}
            · Checkout pending
          </p>

          <button
            type="button"
            class="btn bp quotation-checkout-btn"
            onclick="openQuotationCheckout(
              ${escHtml(JSON.stringify(quote.id))},
              this
            )">
            <span>Proceed to Checkout</span>
            <svg class="qf-quote-checkout-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14m-7-7 7 7-7 7"/></svg>
          </button>
          <div class="qf-quote-checkout-note">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/></svg>
            <span>Review final amount at checkout</span>
          </div>

          <button
            type="button"
            class="btn bo negotiation-view-btn"
            onclick="negotiateCustomerQuote(
              ${escHtml(JSON.stringify(quote.id))},
              ${Number(quote.agreed_amount)},
              this
            )">
            💬 View Negotiation
          </button>

          <button
            type="button"
            class="btn bo negotiation-decline-btn"
            onclick="declineCustomerQuote(
              ${escHtml(JSON.stringify(quote.id))},
              this
            )">
            ✕ Decline
          </button>

        </div>
      `:''}

      ${quote.status==='countered'?`
        <div class="negotiation-waiting">

          <p>
            Your counter offer:
            <strong>₹${Number(quote.customer_offer)}</strong>
          </p>

          <p>
            ⏳ Awaiting professional's response
          </p>

          <button
            type="button"
            class="btn bp negotiation-view-btn"
            onclick="negotiateCustomerQuote(
              ${escHtml(JSON.stringify(quote.id))},
              ${Number(quote.amount)},
              this
            )">
            💬 View Negotiation
          </button>

        </div>
      `:''}

      ${quote.status==='quoted'?`
        <div class="quotation-card-actions">

          <button
            type="button"
            class="btn bp quotation-accept-btn"
            onclick="acceptCustomerQuote(${escHtml(JSON.stringify(quote.id))},${Number(quote.amount)},this)">
            ✓ Accept Quote
          </button>

          ${Number(quote.round)<3 && Number(quote.amount)>1?`
            <button
              type="button"
              class="btn bo quotation-negotiate-btn"
              onclick="negotiateCustomerQuote(${escHtml(JSON.stringify(quote.id))},${Number(quote.amount)},this)">
              💬 Negotiate
            </button>
          `:''}

          <button
            type="button"
            class="btn bo quotation-decline-btn"
            onclick="declineCustomerQuote(${escHtml(JSON.stringify(quote.id))},this)">
            ✕ Decline
          </button>

        </div>
      `:''}

      </div>
    </div>`;
}

/* CUSTOMER QUOTATION NEGOTIATION */

let _customerQuoteActionPending=false;
let _quotationCheckoutPreparing=false;
let pendingQuotationCheckout=null;
let _quotationBookingConfirming=false;

async function continueQuotationCheckout(checkout){
  if(!checkout) return;
  if(CURRENT_SESSION?.user?.id!==checkout.userId){
    return;
  }

  if(_quotationBookingConfirming) return;
  stopPoll();
  closeModal('customerNegotiationModal');
  activeCustomerQuoteId=null;
  ++_customerNegotiationLoadVersion;
  pendingQuotationCheckout=checkout;
  if(checkout.price===0){
    await confirmQuotationBooking(
      checkout.passUsed
        ? 'Service Pass'
        : 'QuickCoins'
    );

    return;
  }

  pendBk={
    ...checkout,
    isQuotationCheckout:true,
    isServiceRequest:false,
    service:checkout.workerRole
  };

  paymentMethod='cash';
  document.getElementById(
    'gpayOk'
  ).classList.remove('on');

  document.getElementById(
    'cashAmt'
  ).textContent=`₹${checkout.price}`;

  document.getElementById(
    'payModal'
  ).classList.add('on');

  selectPay('cash');
  document.getElementById('pCash').focus();
}


function clearQuotationResult(){
  const modal=document.getElementById('quoteResultModal');
  if(!modal || modal.open) return;
  clearTimeout(modal._qfConfirmTimer);
  modal.classList.remove('qf-confirming');
  document.getElementById('quoteResultDetails').replaceChildren();
  document.getElementById('quoteResultMessage').textContent='';
}

function closeQuotationResult(destination){
  const modal=document.getElementById('quoteResultModal');

  if(modal?.open) modal.close();

  clearQuotationResult();

  if(destination) goPage(destination);
}

function showQuotationResult(checkout,result,method,outcome){
  if(CURRENT_SESSION?.user?.id!==checkout.userId) return;

  const modal=document.getElementById('quoteResultModal');
  const details=document.getElementById('quoteResultDetails');
  const title=document.getElementById('quoteResultTitle');
  const message=document.getElementById('quoteResultMessage');

  const confirmed=outcome==='success';
  const candidate=result?.booking;

  const booking=confirmed && candidate &&
    candidate.user_id===checkout.userId &&
    String(candidate.id)===String(result.booking_id)
      ? candidate : null;

  const hasExisting=confirmed &&
    result?.already_booked===true;

  details.replaceChildren();
  details.hidden=!confirmed;
  modal.dataset.outcome=outcome;

  title.textContent=confirmed
    ? (hasExisting?'Existing Booking':'Booking Summary')
    : (outcome==='failure'
        ? 'Booking Not Confirmed'
        : 'Confirmation Not Verified');

  message.textContent=confirmed
    ? 'Your booking details are below. Press Continue to open My Bookings.'
    : (outcome==='failure'
        ? 'The server could not confirm this booking. Check My Bookings before trying again.'
        : 'We could not verify the result. Check My Bookings before trying again to avoid duplicate bookings.');

  const add=(label,value)=>{
    if(value===null || value===undefined || value==='') return;

    const row=document.createElement('div');
    row.className='mrow';
    row.dataset.summaryField=label;

    const left=document.createElement('span');
    left.className='ml';
    left.textContent=label;

    const right=document.createElement('span');
    right.className='mv';
    right.textContent=String(value);
    right.title=String(value);

    row.append(left,right);
    details.append(row);
  };

  const money=(value)=>{
    if(value===null || value===undefined || value==='') return null;

    const amount=Number(value);

    return Number.isFinite(amount) && amount>=0
      ? '\u20B9'+amount.toLocaleString(
          'en-IN',{maximumFractionDigits:2}
        )
      : null;
  };

  if(confirmed){
    add('Booking ID',result.booking_id);
    add('Status',booking?.status);
    add('Service',booking?.service??checkout.workerRole);
    add('Job description',booking?.notes??checkout.notes);

    const date=booking?.date||checkout.date;
    const time=booking?.time||checkout.time;

    add(
      'Date and time',
      [
        date?fmtDate(date):'',
        time?fmt12(time):''
      ].filter(Boolean).join(' | ')
    );

    add('Address',booking?.address??checkout.address);

    const allowedName=booking &&
      booking.is_advance===false &&
      [
        'Accepted',
        'Confirmed',
        'Worker on Way',
        'Arrived',
        'Scheduled',
        'Completed'
      ].includes(booking.status);

    add(
      'Professional',
      allowedName && booking.worker_name
        ? booking.worker_name
        : 'See My Bookings'
    );

    const payment=booking?.payment_method??
      (!hasExisting?method:null);

    add(
      'Payment method',
      ({
        cash:'Cash - Yet to be paid',gpay:'GPay - Yet to be paid',
        'Service Pass':'QuickPass',
        QuickCoins:'QuickCoins'
      })[payment]??payment
    );

    if(!hasExisting){
      add('Quotation',money(result.agreed_amount??checkout.agreedAmount));
      for(const [label,value] of checkout.quoteBreakdown||[])add(label,qfV2Money(value));
      add('Platform fee',money(result.platform_fee??checkout.platformFee));
      add('Convenience fee',money(result.convenience_fee??checkout.convenienceFee));

      if(Number(booking?.preference_fee||0)>0) add('Preferred professional fee',money(booking.preference_fee));
    }

    if(booking?.pass_used===true || result.pass_used===true){
      add('QuickPass','Booking covered');
    }

    if(Number(booking?.coins_redeemed||0)>0){
      add('QuickCoins redeemed',booking.coins_redeemed);
    }

    if(Number(result.discount_amount??booking?.discount_amount)>0){
      add(
        'QuickCoins discount',
        money(result.discount_amount??booking?.discount_amount)
      );
    }

    if(Number(result.milestone_discount??booking?.milestone_discount)>0){
      add(
        'Loyalty discount',
        money(result.milestone_discount??booking?.milestone_discount)
      );
    }


    add(
      'Net payable',
      money(result.final_price??booking?.price)??'See My Bookings'
    );
  }

  const symbol=modal.querySelector('svg');
  symbol.replaceWith(symbol.cloneNode(true));

  clearTimeout(modal._qfConfirmTimer);

  const animate=confirmed&&!hasExisting&&Boolean(result?.booking_id)&&
    ['cash','gpay'].includes(String(method).toLowerCase());

  modal.classList.toggle('qf-confirming',animate);

  if(!modal.open)modal.showModal();

  if(animate)window.QFSound?.notifyQuote('booking-confirmed:'+String(result.booking_id));

  if(animate)modal._qfConfirmTimer=setTimeout(()=>{
    modal.classList.remove('qf-confirming');

    if(CURRENT_SESSION?.user?.id!==checkout.userId){
        if(modal.open)modal.close();
        return;
    }

    document.getElementById('quoteResultContinue')?.focus();

  },matchMedia('(prefers-reduced-motion: reduce)').matches?350:2350);
}

async function confirmQuotationBooking(method){
  if(_quotationBookingConfirming) return;
  const checkout=pendingQuotationCheckout;
  if(!checkout) return;
  if(CURRENT_SESSION?.user?.id!==checkout.userId){
    return;
  }

  _quotationBookingConfirming=true;
  let confirmedResult=null;
  let serverRejected=false;
  stopPoll();
  try{
    const {data:result,error}=await sb.rpc(
      'qf_confirm_quote_booking_loyalty_v2',
      {
        p_quote_id:checkout.quoteId,
        p_expected_amount:checkout.agreedAmount,
        p_payment_method:method==='QuickCoins'?'cash':method,
        p_expected_total:checkout.expectedTotalBeforeLoyalty,
        p_pass_id:checkout.passId||null,
        p_coins_redeemed:checkout.coinsRedeemed||0,
        p_expected_loyalty:checkout.loyaltyDiscount||0
      }
    );

    if(error) throw error;
    if(result?.success!==true){
      serverRejected=result?.success===false;
      throw new Error(
        result?.error ||
        'Unable to confirm booking.'
      );
    }

    confirmedResult=result;
    pendingQuotationCheckout=null;
    pendBk=null;
    quotationRouteCache.delete(checkout.quoteId);
    activeCustomerQuoteId=null;
    ++_customerNegotiationLoadVersion;

    closeModal('payModal');
    closeModal('customerNegotiationModal');

    if(CURRENT_SESSION?.user?.id!==checkout.userId){
      return;
    }

    customerRequests=customerRequests.filter(
      r=>r.id!==checkout.requestId
    );

    customerQuotes=customerQuotes.filter(
      q=>q.request_id!==checkout.requestId
    );

    showQuotationResult(checkout,result,method,'success');

    if(result.booking_id && !result.already_booked){
      playNotifySound(
        'customer:booking:'+
        checkout.userId+':'+result.booking_id+':accepted'
      );
    }

  }catch(err){
    console.error('[QuickFix] Confirm quotation booking:',err);

    const staleLoyalty=String(err?.message||'').includes(
      'Loyalty discount has changed'
    );

    closeModal('payModal');
    pendingQuotationCheckout=null;
    pendBk=null;

    if(CURRENT_SESSION?.user?.id!==checkout.userId) return;

    if(staleLoyalty&&!confirmedResult){
      showToast('Loyalty balance changed. Please reopen checkout to review the updated amount.');
      return;
    }

    if(confirmedResult){
      try{
        showQuotationResult(
          checkout,confirmedResult,method,'success'
        );
      }catch(displayError){
        console.error('[QuickFix] Summary display:',displayError);

        await showAlert(
          'Your booking has been confirmed. Press Continue to view My Bookings.',
          {
            title:'Booking Confirmed!',
            okText:'Continue',
            icon:'check'
          }
        );

        if(CURRENT_SESSION?.user?.id===checkout.userId){
          goPage('bookings');
        }
      }
    }else{
      window.QFSound?.feedback('error');

      try{
        showQuotationResult(
          checkout,null,method,
          serverRejected?'failure':'uncertain'
        );
      }catch(displayError){
        await showAlert(
          'Check My Bookings before trying again.',
          {
            title:'Confirmation Not Verified',
            okText:'Continue'
          }
        );

        if(CURRENT_SESSION?.user?.id===checkout.userId){
          goPage('bookings');
        }
      }
    }
  }finally{
    _quotationBookingConfirming=false;
  }
}

async function getEligibleQuotationPass(checkout){
  const {data:passes,error:passError}=await sb
    .from('user_passes')
    .select('*')
    .eq('user_id',checkout.userId)
    .eq('status','active')
    .gt('visits_remaining',0)
    .gt('expiry_date',new Date().toISOString())
    .order('expiry_date',{ascending:true});
  if(passError) throw passError;
  if(!passes?.length) return null;
  const campaignIds=[
    ...new Set(passes.map(p=>p.campaign_id))
  ];

  const {data:campaigns,error:campaignError}=await sb
    .from('campaigns')
    .select('id,service')
    .in('id',campaignIds);
  if(campaignError) throw campaignError;
  const campaignMap=new Map(
    (campaigns||[]).map(c=>[c.id,c])
  );

  for(const pass of passes){
    const campaign=campaignMap.get(pass.campaign_id);
    if(!campaign) continue;
    if(
      String(campaign.service||'').toLowerCase()!==
      String(checkout.workerRole||'').toLowerCase()
    ) continue;

    if(
      checkout.isEmergency &&
      !pass.emergency_included
    ) continue;

    const {count,error:bookingError}=await sb
      .from('bookings')
      .select('id',{count:'exact',head:true})
      .eq('user_id',checkout.userId)
      .eq('pass_id',pass.id)
      .not('status','in','("Cancelled","Rejected")')
      .eq('pass_consumed',false)
      .eq('pass_visit_consumed',false);
    if(bookingError) throw bookingError;
    if(Number(count||0)>=Number(pass.visits_remaining)){
      continue;
    }

    return {
      ...pass,
      priority_booking:Boolean(pass.priority_booking)
    };
  }

  return null;
}

async function prepareQuotationBenefits(checkout){
  const pass=checkout.preferenceFee?null:await getEligibleQuotationPass(checkout);
  if(CURRENT_SESSION?.user?.id!==checkout.userId){
    return null;
  }

  if(pass){
    return {
      ...checkout,
      passUsed:true,
      passId:pass.id,
      priorityBooking:pass.priority_booking,
      coinsRedeemed:0,
      discountAmount:0,
      price:0,
      paymentMethod:'Service Pass'
    };
  }

  const balance=await _getMyQuickCoinsBalance();
  if(CURRENT_SESSION?.user?.id!==checkout.userId){
    return null;
  }

  const eligibleTiers=REDEMPTION_TIERS.filter(
    tier=>tier.coins<=balance &&
    tier.discount<=checkout.subtotal-(checkout.preferenceFee||0)
  );

  let selectedTier=null;
  for(const tier of eligibleTiers){
    const redeem=await showConfirm(
      'Available QuickCoins: '+balance+
      '\nRedeem '+tier.coins+' coins'+
      ' for ₹'+tier.discount+' off?'+
      '\nAmount after redemption: ₹'+
      (checkout.subtotal-tier.discount),
      {
        title:'Redeem QuickCoins',
        okText:'Redeem '+tier.coins+' Coins'
      }
    );

    if(CURRENT_SESSION?.user?.id!==checkout.userId){
      return null;
    }

    if(redeem){
      selectedTier=tier;
      break;
    }
  }

  const coinsRedeemed=selectedTier?.coins||0;
  const discountAmount=selectedTier?.discount||0;

  return {
    ...checkout,
    passUsed:false,
    passId:null,
    priorityBooking:false,
    coinsRedeemed,
    discountAmount,
    price:Math.max(
      0,
      checkout.subtotal-discountAmount
    ),
    paymentMethod:null
  };
}

async function openQuotationCheckout(quoteId,btn){
  if(
    _quotationCheckoutPreparing ||
    _quotationBookingConfirming ||
    _customerQuoteActionPending ||
    _customerCounterSubmitting ||
    _requestSubmitting ||
    document.getElementById('bkBtn')?.disabled ||
    document.getElementById('pinLocationModal')
      ?.classList.contains('on') ||
    document.getElementById('reusePinModal')
      ?.classList.contains('on') ||
    document.getElementById('payModal')
      ?.classList.contains('on')
  ) return;

  const userId=CURRENT_SESSION?.user?.id;
  if(!userId) return;
  _quotationCheckoutPreparing=true;
  pendingQuotationCheckout=null;
  if(btn) btn.disabled=true;
  try{
    const {data:quote,error:quoteError}=await sb
      .from('quotes')
      .select('*')
      .eq('id',quoteId)
      .single();
    if(quoteError) throw quoteError;
    if(
      !quote ||
      quote.status!=='agreed' ||
      !Number.isInteger(Number(quote.agreed_amount)) ||
      Number(quote.agreed_amount)<=0
    ){
      throw new Error(
        'This quotation is no longer available for checkout.'
      );
    }

    const {data:requests,error:requestError}=await sb.rpc(
      'get_customer_requests'
    );

    if(requestError) throw requestError;
    const request=(requests||[]).find(
      r=>r.id===quote.request_id &&
      r.user_id===userId &&
      r.status==='open' &&
      new Date(r.expires_at).getTime()>Date.now()
    );

    if(!request){
      throw new Error(
        'This service request has expired or is no longer open.'
      );
    }

    if(CURRENT_SESSION?.user?.id!==userId) return;
    const agreedAmount=Number(quote.agreed_amount);
    const basePrice=qfQuoteBase(agreedAmount,request.is_emergency);

    const preferenceFee=Number(request.preference_fee||0);
    const worker=quotationWorkers.get(
      quote.worker_id
    )||{};

    const checkout={
      ...qfPricingV2(agreedAmount,request.is_emergency),
      quoteBreakdown:qfV2QuoteRows(quote,agreedAmount),
      userId,
      quoteId:quote.id,
      requestId:request.id,
      workerId:quote.worker_id,
      workerName:request.preferred_worker_id ? (worker.name||'Preferred Professional') : 'Selected Professional',
      workerRole:request.category,
      agreedAmount,
      basePrice,
      preferenceFee,
      subtotal:basePrice+preferenceFee,
      isEmergency:Boolean(request.is_emergency),
      date:request.scheduled_date,
      time:request.scheduled_time,
      address:request.address,
      notes:request.description_original,
      areaId:request.area_id,
      customerLat:request.customer_lat,
      customerLng:request.customer_lng
    };

    const prepared=await prepareQuotationBenefits(
      checkout
    );

    if(!prepared) return;
    if(CURRENT_SESSION?.user?.id!==userId) return;
    const {data:loyaltyPreview,error:loyaltyError}=await sb.rpc(
      'qf_loyalty_preview_v2',{
        p_quote_id:prepared.quoteId,
        p_pass_id:prepared.passId||null,
        p_coins_redeemed:prepared.coinsRedeemed||0
      }
    );

    if(loyaltyError) throw loyaltyError;

    if(loyaltyPreview?.success!==true || Number(loyaltyPreview.pricing_version)!==2 || Number(loyaltyPreview.platform_fee)!==prepared.platformFee || Number(loyaltyPreview.convenience_fee)!==prepared.convenienceFee){
      throw new Error('Unable to verify loyalty discount.');
    }

    if(CURRENT_SESSION?.user?.id!==userId) return;

    const expectedBeforeLoyalty=Number(loyaltyPreview.expected_total_before_loyalty);
    const loyaltyDiscount=Number(loyaltyPreview.loyalty_discount);
    const finalPrice=Number(loyaltyPreview.final_price);

    if(
      !Number.isSafeInteger(expectedBeforeLoyalty) ||
      !Number.isSafeInteger(loyaltyDiscount) ||
      !Number.isSafeInteger(finalPrice) ||
      loyaltyDiscount<0 ||
      finalPrice<0 ||
      expectedBeforeLoyalty!==Number(prepared.price) ||
      finalPrice!==expectedBeforeLoyalty-loyaltyDiscount
    ){
      throw new Error('Checkout pricing changed. Please reopen checkout.');
    }

    prepared.expectedTotalBeforeLoyalty=expectedBeforeLoyalty;
    prepared.loyaltyDiscount=loyaltyDiscount;
    prepared.loyaltyBalance=Number(loyaltyPreview.loyalty_balance||0);
    prepared.remainingLoyaltyBalance=Number(loyaltyPreview.remaining_balance||0);
    prepared.price=finalPrice;

    const summary=[
      'Professional: '+prepared.workerName,
      'Quotation: ₹'+prepared.agreedAmount
    ];

    for(const [label,value] of prepared.quoteBreakdown||[])summary.push(label+': '+qfV2Money(value));
    summary.push('Platform fee: '+qfV2Money(prepared.platformFee));
    summary.push('Convenience fee: '+qfV2Money(prepared.convenienceFee));

    if(prepared.preferenceFee) summary.push('Preferred professional fee: ₹'+prepared.preferenceFee);

    if(prepared.passUsed){
      summary.push(
        'QuickPass: Full booking coverage'
      );
    }else if(prepared.coinsRedeemed>0){
      summary.push(
        'QuickCoins redeemed: '+
        prepared.coinsRedeemed
      );

      summary.push(
        'QuickCoins discount: −₹'+
        prepared.discountAmount
      );
    }

    summary.push(
      'Net payable: ₹'+prepared.price
    );

    if(prepared.loyaltyDiscount>0){
      summary.splice(
        summary.length-1,
        0,
        'Loyalty Discount: -\u20B9'+prepared.loyaltyDiscount,
        'Remaining loyalty balance: \u20B9'+prepared.remainingLoyaltyBalance
      );
    }

    const finalConfirmed=await showConfirm(
      summary.join('\n'),
      {
        title:'Checkout Summary',
        okText:prepared.price===0?'Confirm Booking':'Continue to Payment'
      }
    );

    if(!finalConfirmed) return;
    if(CURRENT_SESSION?.user?.id!==userId) return;
    pendingQuotationCheckout=prepared;

    await continueQuotationCheckout(prepared);
  }catch(err){
    window.QFSound?.feedback('error');
    console.error(
      '[QuickFix] Prepare quotation checkout:',
      err
    );

    showToast(
      '⚠️ '+(
        err.message ||
        'Unable to prepare checkout.'
      )
    );

    await loadCustomerRequests();
  }finally{
    _quotationCheckoutPreparing=false;
    if(btn) btn.disabled=false;
  }
}



function qfQuoteAgreedSound(userId,quoteId,amount,round){
  if(!userId || !quoteId) return;

  try{
    window.QFSound?.notifyQuote(
      'customer:quote-agreed:'+
      userId+':'+quoteId+':'+
      Number(amount)+':'+Number(round||0)
    );
  }catch(err){
    console.warn('[QuickFix] Agreement sound:',err);
  }
}

async function acceptCustomerQuote(
  quoteId,
  expectedAmount,
  btn
){
  if(
    _customerQuoteActionPending ||
    _customerCounterSubmitting
  ) return;

  const quote=customerQuotes.find(
    q=>q.id===quoteId
  );

  if(!quote || quote.status!=='quoted'){
    showToast('⚠️ Quotation no longer available.');
    return;
  }

  _customerQuoteActionPending=true;
  if(btn) btn.disabled=true;
  try{
    const confirmed=await showConfirm(
      'Accept ₹'+expectedAmount+
      ' as the base service price? Your booking will only be confirmed after checkout.',
      {
        title:'Accept Quotation',
        okText:'Accept Quote'
      }
    );

    if(!confirmed) return;
    const {data:result,error}=await sb.rpc(
      'accept_quote',{
        p_quote_id:quoteId,
        p_expected_amount:expectedAmount
      }
    );

    if(error) throw error;
    if(!result?.success){
      throw new Error(
        result?.error || 'Unable to accept quotation.'
      );
    }

    customerQuotes=customerQuotes.map(q=>
      q.id===quoteId
        ? {
            ...q,
            status:'agreed',
            agreed_amount:expectedAmount
          }
        : q
    );

    ++_customerNegotiationLoadVersion;
    qfQuoteAgreedSound(
      CURRENT_SESSION?.user?.id,
      quoteId,
      result.agreed_amount??expectedAmount,
      result.round??quote.round
    );
    showToast(
      '✅ Price agreed! Complete checkout to confirm your booking.'
    );

    renderCustomerRequests();
    await loadCustomerRequests();
    const modal=document.getElementById(
      'customerNegotiationModal'
    );

    if(
      activeCustomerQuoteId===quoteId &&
      modal?.classList.contains('on')
    ){
      await negotiateCustomerQuote(
        quoteId,
        null,
        null,
        true
      );
    }

    scheduleCustomerQuotationRefresh();
  }catch(err){
    window.QFSound?.feedback('error');
    console.error(
      '[QuickFix] Accept quotation:',
      err
    );

    showToast(
      '⚠️ '+(err.message||'Unable to accept quotation.')
    );

    await loadCustomerRequests();
  }finally{
    _customerQuoteActionPending=false;
    if(btn) btn.disabled=false;
  }
}

async function declineCustomerQuote(quoteId,btn){
  if(
    _customerQuoteActionPending ||
    _customerCounterSubmitting
  ) return;

  const quote=customerQuotes.find(
    q=>q.id===quoteId
  );

  if(
    !quote ||
    !['quoted','countered','agreed'].includes(quote.status)
  ){
    showToast('⚠️ Quotation no longer available.');
    return;
  }

  _customerQuoteActionPending=true;
  if(btn) btn.disabled=true;
  try{
    const confirmed=await showConfirm(
      'Decline this professional’s quotation? Other quotations for this request will remain unaffected.',
      {
        title:'Decline Quotation',
        okText:'Decline'
      }
    );

    if(!confirmed) return;
    const {data:result,error}=await sb.rpc(
      'customer_decline_quote',{
        p_quote_id:quoteId
      }
    );

    if(error) throw error;
    if(!result?.success){
      throw new Error(
        result?.error || 'Unable to decline quotation.'
      );
    }

    showToast('✅ Quotation declined.');
    const modal=document.getElementById(
      'customerNegotiationModal'
    );

    if(activeCustomerQuoteId===quoteId){
      modal?.classList.remove('on');
      activeCustomerQuoteId=null;
      ++_customerNegotiationLoadVersion;
    }

    await loadCustomerRequests();
  }catch(err){
    window.QFSound?.feedback('error');
    console.error(
      '[QuickFix] Decline quotation:',
      err
    );

    showToast(
      '⚠️ '+(err.message||'Unable to decline quotation.')
    );

    await loadCustomerRequests();
  }finally{
    _customerQuoteActionPending=false;
    if(btn) btn.disabled=false;
  }
}

let activeCustomerQuoteId=null;
let _customerNegotiationLoadVersion=0;

async function negotiateCustomerQuote(
  quoteId,
  amount,
  btn,
  liveRefresh=false
){
  const fetchVersion=++_customerNegotiationLoadVersion;
  if(btn) btn.disabled=true;
  let quote;
  try{
    const {data,error}=await sb
      .from('quotes')
      .select('*')
      .eq('id',quoteId)
      .single();
    if(error) throw error;
    if(fetchVersion!==_customerNegotiationLoadVersion){
      return;
    }

    if(liveRefresh){
      const currentModal=document.getElementById(
        'customerNegotiationModal'
      );

      if(
        activeCustomerQuoteId!==quoteId ||
        !currentModal?.classList.contains('on')
      ) return;
    }

    quote=data;
    if(!quote){
      throw new Error('Quotation no longer available.');
    }

    customerQuotes=customerQuotes.map(q=>
      q.id===quoteId ? quote : q
    );
  }catch(err){
    console.error(
      '[QuickFix] Fetch negotiation quotation:',
      err
    );

    if(
      !liveRefresh &&
      fetchVersion===_customerNegotiationLoadVersion
    ){
      showToast('⚠️ Quotation no longer available.');
    }

    return;
  }finally{
    if(btn) btn.disabled=false;
  }

  const modal=document.getElementById(
    'customerNegotiationModal'
  );

  const history=document.getElementById(
    'customerNegotiationHistory'
  );

  const actions=document.getElementById(
    'customerNegotiationActions'
  );

  if(!modal || !history || !actions){
    showToast('⚠️ Negotiation window unavailable.');
    return;
  }

  activeCustomerQuoteId=quoteId;
  const loadVersion=++_customerNegotiationLoadVersion;
  const worker=quotationWorkers.get(quote.worker_id)||{};
  document.getElementById(
    'negotiationWorkerName'
  ).textContent='Professional';

  document.getElementById(
    'negotiationWorkerSkill'
  ).textContent=
    (worker.skill||'Professional')+' · Price negotiation';

  document.getElementById(
    'negotiationCurrentAmount'
  ).textContent='₹'+Number(
    quote.agreed_amount ?? quote.amount
  );

  document.getElementById(
    'negotiationRound'
  ).textContent='Round '+Number(quote.round||0)+' / 3';

  const statusLabels={
    quoted:'Awaiting your response',
    countered:'Awaiting professional response',
    agreed:'Price agreed',
    accepted:'Booking confirmed',
    declined:'Quotation declined',
    withdrawn:'Quotation withdrawn'
  };

  document.getElementById(
    'negotiationStatus'
  ).textContent=statusLabels[quote.status]||quote.status;

  const previousInput=liveRefresh
    ? document.getElementById('customerCounterAmount')
    : null;
  const previousDraft=previousInput?.value ?? null;
  const previousMaximum=previousInput?.max ?? null;
  const previousMinimum=previousInput?.min ?? null;
  if(!liveRefresh){
    history.innerHTML=`
      <div class="negotiation-loading">
        ⏳ Loading negotiation history...
      </div>`;

    actions.innerHTML='';
  }

  modal.classList.add('on');
  if(btn) btn.disabled=true;
  try{
    const {data:events,error}=await sb
      .from('quote_negotiation_history')
      .select('id,sender_role,action,amount,round,created_at')
      .eq('quote_id',quoteId)
      .order('id',{ascending:true});
    if(error) throw error;
    if(
      loadVersion!==_customerNegotiationLoadVersion ||
      activeCustomerQuoteId!==quoteId ||
      !modal.classList.contains('on')
    ) return;

    renderCustomerNegotiationHistory(
      events||[],
      'Professional'
    );

    const previousCustomerOffer=(events||[])
      .slice()
      .reverse()
      .find(event=>
        event.sender_role==='customer' &&
        event.action==='counter_offer' &&
        event.amount!==null
      );

    renderCustomerNegotiationActions(
      quote,
      Number(previousCustomerOffer?.amount ?? 1)
    );
    if(liveRefresh && previousDraft!==null){
      const input=document.getElementById(
        'customerCounterAmount'
      );

      if(
        input &&
        input.max===previousMaximum &&
        input.min===previousMinimum &&
        quote.status==='quoted'
      ){
        input.value=previousDraft;
      }
    }
  }catch(err){
    console.error(
      '[QuickFix] Negotiation history:',
      err
    );

    if(loadVersion!==_customerNegotiationLoadVersion){
      return;
    }

    history.innerHTML=`
      <div class="qf-static-text-align-padding">
        Unable to load negotiation history.

        <p class="qf-static-font-size-margin-top-2">
          ${escHtml(err.message||'Please try again.')}
        </p>
      </div>`;
  }finally{
    if(btn) btn.disabled=false;
  }
}

let _customerCounterSubmitting=false;

function renderCustomerNegotiationActions(
  quote,
  previousCustomerOffer=1
){
  const actions=document.getElementById(
    'customerNegotiationActions'
  );

  if(!actions) return;
  const quoteId=escHtml(JSON.stringify(quote.id));
  const amount=Number(quote.amount);
  const round=Number(quote.round||0);

  const declineButton=`
    <button
      type="button"
      class="btn negotiation-decline-btn"
      onclick="declineCustomerQuote(${quoteId},this)">
      ✕ Decline Quotation
    </button>`;

  const acceptButton=`
    <button
      type="button"
      class="btn bp negotiation-accept-btn"
      onclick="acceptCustomerQuote(
        ${quoteId},
        ${amount},
        this
      )">
      ✓ Accept ₹${amount}
    </button>`;

  if(quote.status==='countered'){
    actions.innerHTML=`
      <div class="negotiation-waiting">

        <strong>
          ⏳ Waiting for professional's response
        </strong>

        <p>
          Your counter offer:
          ₹${Number(quote.customer_offer)}
        </p>

        <p>
          ${round>=3
            ? 'Final round — The professional must accept or decline your offer.'
            : 'The professional can accept, decline or revise the offer.'}
        </p>

      </div>

      ${declineButton}`;

    return;
  }

  if(quote.status==='agreed'){
    actions.innerHTML=`
      <div class="negotiation-agreed">

        <strong>✓ Price agreed</strong>

        <p>
          Agreed quotation:
          ₹${Number(quote.agreed_amount)}
        </p>

        <p>
          Complete checkout to confirm your booking.
        </p>

        <button
          type="button"
          class="btn bp quotation-checkout-btn"
          onclick="openQuotationCheckout(
            ${quoteId},
            this
          )">
          Proceed to Checkout
        </button>

      </div>

      ${declineButton}`;

    return;
  }

  if(quote.status!=='quoted'){
    actions.innerHTML=`
      <p class="negotiation-closed">
        This negotiation is no longer active.
      </p>`;

    return;
  }

  const fixed=qfV2QuoteRows(quote,Number(quote.amount))
    .filter(([label])=>label==='Labour'||label==='Other')
    .reduce((total,[,value])=>total+value,0);
  const minOffer=Math.max(1,previousCustomerOffer,fixed);
  const maxOffer=amount-1;
  const canCounter=
    round<3 &&
    minOffer<=maxOffer;
  actions.innerHTML=`

    <div class="customer-negotiation-response">

      ${canCounter ? `

        <form
          class="negotiation-counter-form"
          onsubmit="submitCustomerCounterOffer(
            ${quoteId},
            ${amount},
            this
          );return false;">

          <div class="fg">

            <label
              class="flabel"
              for="customerCounterAmount">
              Your counteroffer (₹)
            </label>

            <input
              type="number"
              class="finput negotiation-counter-input"
              id="customerCounterAmount"
              min="${minOffer}"
              max="${maxOffer}"
              step="1"
              placeholder="Enter your offer"
              aria-describedby="customerCounterRange"
              required
            />

            <p
              id="customerCounterRange"
              class="negotiation-limit">
              Allowed offer: ₹${minOffer} – ₹${maxOffer}
            </p>

          </div>

          <button
            type="submit"
            class="btn bp negotiation-send-btn">
            Send offer ➜
          </button>

        </form>

      ` : `

        <p class="negotiation-limit">
          ${round>=3
            ? 'Negotiation limit reached.'
            : 'No lower counter offer is available.'}
        </p>

      `}

      <div class="negotiation-decision-row">
        ${acceptButton}
        ${declineButton}
      </div>

    </div>`;
}

async function submitCustomerCounterOffer(
  quoteId,
  expectedAmount,
  form
){
  if(
    _customerCounterSubmitting ||
    _customerQuoteActionPending
  ) return;

  if(activeCustomerQuoteId!==quoteId) return;
  const quote=customerQuotes.find(
    q=>q.id===quoteId
  );

  if(!quote || quote.status!=='quoted'){
    showToast('⚠️ This quotation is no longer available.');
    return;
  }

  if(Number(quote.round)>=3){
    showToast('⚠️ Negotiation limit reached.');
    return;
  }

  const input=form.querySelector(
    '#customerCounterAmount'
  );

  const btn=form.querySelector(
    'button[type="submit"]'
  );

  const offer=Number(input?.value);
  const minOffer=Number(input?.min || 1);
  const maxOffer=expectedAmount-1;

  if(
    !Number.isInteger(offer) ||
    offer<minOffer ||
    offer>maxOffer
  ){
    showToast(
      '⚠️ Enter an offer between ₹'+
      minOffer+
      ' and ₹'+
      maxOffer+'.'
    );

    return;
  }

  _customerCounterSubmitting=true;
  if(btn){
    btn.disabled=true;
    btn.textContent='Sending...';
  }

  if(input) input.disabled=true;
  try{
    const {data:result,error}=await sb.rpc(
      'counter_quote',{
        p_quote_id:quoteId,
        p_offer:offer,
        p_expected_amount:expectedAmount
      }
    );

    if(error) throw error;
    if(!result?.success){
      throw new Error(
        result?.error || 'Unable to send counter offer.'
      );
    }

    customerQuotes=customerQuotes.map(q=>
      q.id===quoteId
        ? {
            ...q,
            status:'countered',
            customer_offer:offer,
            agreed_amount:null,
            round:Number(q.round||0)+1
          }
        : q
    );

    showToast('✅ Counter offer sent successfully!');
    renderCustomerRequests();
    const modal=document.getElementById(
      'customerNegotiationModal'
    );

    if(
      activeCustomerQuoteId===quoteId &&
      modal?.classList.contains('on')
    ){
      await negotiateCustomerQuote(
        quoteId,
        expectedAmount,
        null
      );
    }

    await loadCustomerRequests();
  }catch(err){
    window.QFSound?.feedback('error');
    console.error(
      '[QuickFix] Customer counter offer:',
      err
    );

    showToast(
      '⚠️ '+(err.message||'Unable to send counter offer.')
    );
  }finally{
    _customerCounterSubmitting=false;
    if(btn){
      btn.disabled=false;
      btn.textContent='💬 Send Counter Offer';
    }

    if(input) input.disabled=false;
  }
}

function renderCustomerNegotiationHistory(events,workerName){
  const history=document.getElementById(
    'customerNegotiationHistory'
  );

  if(!history) return;

  const version=_customerNegotiationLoadVersion;
  const quoteId=activeCustomerQuoteId;

  const current=()=>version===_customerNegotiationLoadVersion &&
    quoteId===activeCustomerQuoteId &&
    document.getElementById('customerNegotiationModal')?.classList.contains('on');

  if(!events.length){
    qfRenderScrollableHistory(history,`
      <div class="negotiation-empty">
        No negotiation history yet.
      </div>`,false,current);

    return;
  }

  const actionLabels={
    initial_quote:'Initial quotation',
    updated_quote:'Updated quotation',
    counter_offer:'Counteroffer',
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
      const isCustomer=event.sender_role==='customer';
      const isSystem=event.sender_role==='system';

      const sender=isCustomer
        ? 'You'
        : isSystem
          ? 'QuickFix'
          : workerName;

      const role=isSystem
        ? 'system'
        : isCustomer
          ? 'own'
          : 'other';

      const label=actionLabels[event.action]||event.action;

      const timestamp=qfNegotiationDate(event.created_at);

      const isAccepted=
        event.action==='offer_accepted' ||
        event.action==='booking_confirmed';

      const isLatest=index===events.length-1;

      return `
        <div class="negotiation-message negotiation-message-${role}">

          <div class="negotiation-bubble${isLatest?' negotiation-latest':''}${isAccepted?' negotiation-success':''}">

            <div class="negotiation-message-heading">
              <strong class="negotiation-sender">
                ${escHtml(sender)}
              </strong>

              <span class="negotiation-message-action">
                · ${isAccepted?'✓ ':''}${escHtml(label)}
              </span>
            </div>

            <div class="negotiation-message-detail">

              ${event.amount!=null?`
                <strong class="negotiation-message-amount">
                  ₹${Number(event.amount)}
                </strong>
              `:''}

              <span class="negotiation-message-time">
                ${escHtml(timestamp)}
              </span>

            </div>

          </div>

        </div>`;
    }).join('')}
  `;

  qfRenderScrollableHistory(history,markup,false,current);
}

const qfBookingPhotoCache = new Map();

async function qfSignedBookingPhoto(value, bookingId, kind, userId) {
  if (!value || !userId) return '';

  let path = String(value);

  try {
    if (/^https?:/i.test(path)) {
      const url = new URL(path);
      const prefix = '/storage/v1/object/public/booking-photos/';

      if (
        url.origin !== new URL(SUPABASE_URL).origin ||
        !url.pathname.startsWith(prefix)
      ) return '';

      path = decodeURIComponent(url.pathname.slice(prefix.length));
    }

    const expected = kind + '_' + String(bookingId) + '_';

    if (
      !path.startsWith(expected) ||
      !/^\d+\.(?:jpe?g|png)$/i.test(path.slice(expected.length))
    ) return '';

    const key = userId + ':' + path;
    const cached = qfBookingPhotoCache.get(key);

    if (cached && cached.expires > Date.now()) {
      return cached.promise;
    }

    const promise = (async () => {
      const {data,error} = await sb.storage
        .from('booking-photos')
        .createSignedUrl(path, 300);

      if (error || !data?.signedUrl) {
        throw error || new Error('Photo unavailable');
      }

      return data.signedUrl;
    })().catch(() => {
      qfBookingPhotoCache.delete(key);
      return '';
    });

    qfBookingPhotoCache.set(key, {
      promise,
      expires: Date.now() + 240000
    });

    return promise;

  } catch (_) {
    return '';
  }
}

/* Compact booking list: selected card still uses the original detail renderer. */

const qfBookingSkeletonHtml=document.getElementById('bkList').innerHTML;

function qfClearBookingHistoryDetail(){
  if(!history.state?.qfBookingDetail) return;

  const state={...history.state};
  delete state.qfBookingDetail;
  history.replaceState(state,'');
}

function qfSetBookingView(id){
  const next=id==null?null:String(id);

  if(qfBookingDetailId===next) return;

  document.getElementById('qfWarrantyPanel-customer')?.remove();
  qfBookingDetailId=next;
  ++qfBookingRenderVersion;

  Object.keys(_trkState).forEach(_destroyTrackingMap);

  document.getElementById('page-bookings')
    .toggleAttribute('data-qf-booking-detail',next!==null);

  document.getElementById('qfBookingDetailHeader').hidden=next===null;

  document.getElementById('bkList').innerHTML=qfBookingSkeletonHtml;
}

function qfResetBookingAccount(){
  qfSetBookingView(null);
  ++qfBookingRenderVersion;

  qfClearBookingHistoryDetail();

  qfBookingReturnId=null;
  qfBookingReturnScroll=0;
  qfBookingRestorePending=false;

  Object.keys(_trkState).forEach(_destroyTrackingMap);

  qfBookingPhotoCache.clear();
  window._bookingSnapshot=null;

  curTab='all';

  document.querySelectorAll('#page-bookings .tab')
    .forEach((b,i)=>b.classList.toggle('on',i===0));

  document.getElementById('bkList').innerHTML=qfBookingSkeletonHtml;
}

function qfOpenBookingDetail(id){
  if(!customerReady || !CURRENT_SESSION?.user || !isActivePage('bookings')) return;

  if(qfBookingDetailId!==null) return;

  qfBookingReturnScroll=window.scrollY;
  qfBookingReturnId=String(id);
  qfBookingRestorePending=false;

  history.pushState({
    ...history.state,
    qfCustomerPage:'bookings',
    qfBookingDetail:String(id)
  },'');

  qfSetBookingView(id);

  window.scrollTo({top:0,behavior:'instant'});

  document.querySelector('.qf-booking-back')
    .focus({preventScroll:true});

  void renderBookings();
}

function qfBackToBookings(){
  if(qfBookingDetailId===null) return;

  if(history.state?.qfBookingDetail===qfBookingDetailId){
    history.back();
    return;
  }

  qfBookingRestorePending=true;

  qfSetBookingView(null);
  void renderBookings();
}

function qfRestoreBookingListPosition(){
  if(!qfBookingRestorePending || qfBookingDetailId!==null) return;

  qfBookingRestorePending=false;

  const button=[
    ...document.querySelectorAll('#bkList [data-qf-booking-id]')
  ].find(el=>el.dataset.qfBookingId===qfBookingReturnId);

  button?.focus({preventScroll:true});

  window.scrollTo({
    top:qfBookingReturnScroll,
    behavior:'instant'
  });

  qfBookingReturnId=null;
  qfBookingReturnScroll=0;
}

const qfWorkloadActions=new Set();
function qfCustomerWorkloadPanel(b){
  const r=b.workload_revision;
  if(!r||(b.status==='Completed'&&r.state!=='approved')) return '';
  const finalOnly=r.state==='approved'&&b.status!=='Cancelled';
  const key=escHtml(JSON.stringify(String(b.id)));
  const id=escHtml(JSON.stringify(r.id));
  const pending=r.state==='pending'&&b.status==='Arrived';
  const cancelled=b.status==='Cancelled';
  const state=r.state==='pending'?'':'<span class="qf-price-state">'+escHtml(r.automatic_approval&&Number(r.new_price)<Number(r.old_price)?'Price reduced':r.state||'')+'</span>';
  const evidence=r.evidence_path?'<div class="bkacts"><button class="btn bo" onclick="qfViewPriceEvidence('+escHtml(JSON.stringify(r.evidence_path))+')">View supporting photo</button></div>':'';
  const validPrices=r.old_price!=null&&r.new_price!=null;
  let compensation='';
  if(cancelled){
    if(r.compensation_status==='pending_review'){
      compensation='<div class="cbox">Cancellation under admin review. No payment required right now.</div>';
    }else if(r.compensation_status==='fraud'||r.compensation_status==='not_applicable'){
      compensation='<div class="cbox">Cancellation charge: &#8377;0</div>';
    }else if(Number(r.visit_charge)===50){
      compensation='<div class="qf-price-row total"><span>'+(r.visit_paid_at?'Visit charge acknowledged':'Visit charge due')+'</span><span>&#8377;50</span></div>';
      if(!r.visit_paid_at&&r.compensation_status==='eligible'&&(b.payment_method||b.paymentMethod)==='gpay'){
        compensation+='<div class="bkacts"><button class="btn bp" onclick="qfPayVisitCharge('+key+')">Pay &#8377;50</button></div>';
      }else if(!r.visit_paid_at&&(b.payment_method||b.paymentMethod)==='cash'){
        compensation+='<p>Please pay the Rs 50 visit charge to the professional.</p>';
      }
    }
  }
  if(cancelled&&r.compensation_status){
    compensation+='<div class="bkacts"><button class="btn bo" onclick="qfCustomerJobFollowup('+key+')">Confirm service outcome</button></div>';
  }
  return '<details class="qf-price'+(finalOnly?' qf-final-quote':'')+'" data-qf-price="'+escHtml(String(b.id))+'"><summary><span>'+(finalOnly?'Final quote':'Price adjustment'+state)+'</span><strong>&#8377;'+Number(cancelled?(r.visit_charge||0):(r.new_price||0))+'</strong></summary>'+
    '<div class="qf-price-body"><p>'+escHtml(r.reason||'')+'</p>'+
    evidence+qfFpRows(r,'qf-price-row',finalOnly,b.is_emergency)+
    (validPrices?(!finalOnly?'<div class="qf-price-row"><span>Earlier estimate</span><span>&#8377;'+Number(r.old_price)+'</span></div>':'')+'<div class="qf-price-row total"><span>Net payable</span><span>&#8377;'+Number(r.new_price)+'</span></div>':'')+
    compensation+
    (pending?'<div class="bkacts"><button class="btn bp" onclick="qfRespondWorkload('+key+','+id+',true)">Review & approve</button><button class="btn bd" onclick="qfRespondWorkload('+key+','+id+',false)">Decline</button></div>':'')+'</div></details>';
}

const qfCustomerFollowupBusy=new Set();

async function qfCustomerJobFollowup(id){
  id=String(id);
  const uid=CURRENT_SESSION?.user?.id;

  if(!uid||qfCustomerFollowupBusy.has(id)) return;

  qfCustomerFollowupBusy.add(id);

  try{
    const {data:current,error}=await sb.rpc(
      'qf_my_job_watch_followup',
      {p_booking_id:id}
    );

    if(error) throw error;

    if(!current?.available){
      showToast('No follow-up required for this booking.');
      qfCustomerFollowupBusy.delete(id);
      return;
    }

    if(current.submitted){
      showToast('Your response has already been submitted.');
      qfCustomerFollowupBusy.delete(id);
      return;
    }

    const d=document.createElement('dialog');
    d.className='qffp';

    d.innerHTML=`
      <form class="qffp-body">
        <h2>Service Follow-up</h2>
        <p class="qffp-note">Was your service completed despite the cancellation?</p>

        <label for="qfCustomerOutcome">Service outcome</label>
        <select id="qfCustomerOutcome" class="negotiation-input" required>
          <option value="">Select an answer</option>
          <option value="yes">Yes, service was completed</option>
          <option value="no">No, service was not completed</option>
        </select>

        <label for="qfCustomerFollowupReason">Explain what happened</label>
        <textarea id="qfCustomerFollowupReason"
          minlength="5"
          maxlength="500"
          rows="3"
          required></textarea>

        <p class="qffp-note">Your response is private and will only be reviewed by authorized admins.</p>
        <p data-error role="alert"></p>

        <div class="qffp-acts">
          <button type="button" class="btn bo" data-close>Close</button>
          <button type="submit" class="btn bp">Submit Response</button>
        </div>
      </form>`;

    const form=d.querySelector('form');
    const submit=d.querySelector('[type="submit"]');
    const close=d.querySelector('[data-close]');

    close.onclick=()=>d.close();

    d.addEventListener('close',()=>{
      d.remove();
      qfCustomerFollowupBusy.delete(id);
    });

    form.onsubmit=async e=>{
      e.preventDefault();

      const outcome=d.querySelector('select').value;
      const reason=d.querySelector('textarea').value.trim();

      if(!['yes','no'].includes(outcome)||reason.length<5||reason.length>500){
        d.querySelector('[data-error]').textContent='Select an outcome and enter a valid explanation.';
        return;
      }

      if(CURRENT_SESSION?.user?.id!==uid){d.close();return;}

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
        await renderBookings();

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
    qfCustomerFollowupBusy.delete(id);
    showToast(e.message||'Unable to open follow-up.');
  }
}

async function qfViewPriceEvidence(path){
  try{
    const {data,error}=await sb.storage.from('qf-price-evidence').createSignedUrl(path,300);
    if(error||!data?.signedUrl) throw error||Error('Photo unavailable.');
    openPhotoLightbox(data.signedUrl);
  }catch(e){showToast(e.message||'Unable to open photo.');}
}

async function qfPayVisitCharge(id){
  const uid=CURRENT_SESSION?.user?.id;
  if(!uid||qfWorkloadActions.has(id)) return;
  qfWorkloadActions.add(id);
  try{
    const {data:b,error}=await sb.from('bookings').select('status,payment_method,workload_revision').eq('id',id).eq('user_id',uid).single();
    if(error) throw error;
    const r=b.workload_revision;
    if(b.status!=='Cancelled'||b.payment_method!=='gpay'||r?.compensation_status!=='eligible'||Number(r.visit_charge)!==50||r.visit_paid_at) throw Error('No visit charge is payable.');
    const d=document.createElement('dialog');
    d.className='qffp';
    d.innerHTML='<div class="qffp-body"></div>';
    const paid=await new Promise(resolve=>{
      let ok=false;
      d.addEventListener('close',()=>{d.remove();resolve(ok);});
      document.body.appendChild(d);
      d.showModal();
      qfPayQR(d,50,()=>{ok=true;d.close();});
    });
    if(!paid||CURRENT_SESSION?.user?.id!==uid) return;
    const result=await sb.rpc('qf_confirm_visit_charge',{p_booking_id:String(id)});
    if(result.error) throw result.error;
    showToast('Simulated visit charge payment confirmed.');
    await renderBookings();
  }catch(e){showToast(e.message||'Unable to confirm visit charge.');}
  finally{qfWorkloadActions.delete(id);}
}
async function qfRespondWorkload(id,revision,approve){
  const uid=CURRENT_SESSION?.user?.id;
  if(!uid||qfWorkloadActions.has(id)) return;
  qfWorkloadActions.add(id);
  try{
    const {data:b,error}=await sb.from('bookings').select('id,status,payment_method,workload_revision,qf_pricing_version').eq('id',id).eq('user_id',uid).single();
    if(error) throw error;
    const r=b.workload_revision;
    if(CURRENT_SESSION?.user?.id!==uid||b.status!=='Arrived'||r?.id!==revision||r.state!=='pending') throw Error('Final price is no longer pending.');

    const choice=await qfFinalPriceDialog(b,r,approve);
    if(!choice||CURRENT_SESSION?.user?.id!==uid) return;
    approve=choice.approve;
    const {data:result,error:rpcError}=await sb.rpc('qf_workload_revision',{p_booking_id:id,p_action:approve?'approve':'decline',p_revision_id:revision,p_reason:approve?null:choice.reason});
    if(rpcError) throw rpcError;
    if(CURRENT_SESSION?.user?.id===uid){
      showToast(approve?'Price increase approved.':result?.compensation_status==='pending_review'?'Booking cancelled. Case under admin review.':Number(result?.visit_charge)===50?'Booking cancelled. Rs 50 visit charge due.':'Booking cancelled. No visiting fee due.');
      await renderBookings();
    }
  }catch(e){showToast(e.message||'Unable to update revision.');}
  finally{qfWorkloadActions.delete(id);}
}

function qfCompactBookingCard(b){
  const S=CONSTANTS.BOOKING_STATUS;

  // Preserve the original professional identity reveal rule.
  const reveal=b.status===S.COMPLETED ||
    ([S.ACCEPTED,S.CONFIRMED,S.WORKER_ON_WAY,S.ARRIVED,S.SCHEDULED]
      .includes(b.status)&&shouldReveal(b));

  const service=b.service||b.workerRole||'Service';
  const name=reveal?(b.workerName||'Professional'):service;
  const photo=reveal&&b.workerPhotoUrl;

  const state=b.status===S.COMPLETED?'done':
    b.status===S.CANCELLED||b.status===S.REJECTED?'cancelled':
    [S.ACCEPTED,S.CONFIRMED,S.WORKER_ON_WAY,S.ARRIVED]
      .includes(b.status)?'active':'pending';

  return '<button type="button" class="qf-booking-preview" data-qf-booking-id="'+
    escHtml(String(b.id))+'">'+

    '<span class="qf-booking-preview-avatar" aria-hidden="true">'+
    (photo
      ? '<img src="'+escHtml(photo)+'" alt="" loading="lazy">'
      : escHtml(b.workerEmoji||'🔧'))+
    '</span>'+

    '<span class="qf-booking-preview-main">'+

      '<span class="qf-booking-preview-name">'+
        escHtml(name)+
      '</span>'+

      (reveal
        ? '<span class="qf-booking-preview-service">'+escHtml(service)+'</span>'
        : '')+

      '<span class="qf-booking-preview-date">'+
        escHtml(
          [b.date?fmtDate(b.date):'',b.time?fmt12(b.time):'']
            .filter(Boolean).join(' | ')
        )+
      '</span>'+

      '<span class="qf-booking-preview-status" data-state="'+state+'">'+
        escHtml(b.status===CONSTANTS.BOOKING_STATUS.ARRIVED&&b.workload_revision?.state==='pending'?'Approve price':b.status)+
      '</span>'+

    '</span>'+

    '<span class="qf-booking-preview-chevron" aria-hidden="true">&#8250;</span>'+

    '</button>';
}

document.getElementById('bkList').addEventListener('click',event=>{
  const card=event.target.closest('[data-qf-booking-id]');

  if(card) qfOpenBookingDetail(card.dataset.qfBookingId);
});

async function renderBookings(){
  if(qfBookingDetailId===null)document.getElementById('qfWarrantyPanel-customer')?.remove();
  if(!customerReady || !CURRENT_SESSION?.user || !isActivePage('bookings')) return;

  const renderVersion=++qfBookingRenderVersion;

  const stillCurrent=()=>renderVersion===qfBookingRenderVersion &&
    customerReady &&
    CURRENT_SESSION?.user?.id===bookingUser &&
    isActivePage('bookings');
  /* Remember which timelines are currently open so we can restore them
     after the list is rebuilt (polling wipes and recreates the DOM). */
  const openTls=new Set(
    [...document.querySelectorAll('.tl-wrap.open')]
      .map(el=>el.id.replace('tl-wrap-',''))
  );
  const openTrks=new Set(
    [...document.querySelectorAll('.trk-wrap.open')]
      .map(el=>el.id.replace('trk-wrap-',''))
  );
  const openPrices=new Set(
    [...document.querySelectorAll('[data-qf-price][open]')]
      .map(el=>el.dataset.qfPrice)
  );
  const bookingUser=CURRENT_SESSION?.user?.id;
  let all;
  try{
    all=normalizeBookings(await DB.bookings(true));
  }catch(err){
    console.warn('Booking load failed:',err);
    if(stillCurrent()){
      qfLoadError(document.getElementById('bkList'),'bookings',renderBookings);
    }
    return;
  }
  if(!stillCurrent()) return;

  /* Display any pending database-credited QuickCoins reward. */
  void checkQuickCoinsRewards();

  checkServicePassConsumption(all);
  // Recurring requests are generated by the database.
  let list=all;
  if(curTab==='upcoming') list=all.filter(b=>[CONSTANTS.BOOKING_STATUS.SCHEDULED,CONSTANTS.BOOKING_STATUS.CONFIRMED,CONSTANTS.BOOKING_STATUS.ACCEPTED,CONSTANTS.BOOKING_STATUS.WORKER_ON_WAY,CONSTANTS.BOOKING_STATUS.ARRIVED].includes(b.status));
  if(curTab==='completed') list=all.filter(b=>b.status===CONSTANTS.BOOKING_STATUS.COMPLETED);
  if(curTab==='cancelled') list=all.filter(b=>b.status===CONSTANTS.BOOKING_STATUS.CANCELLED);
  const c=document.getElementById('bkList');

  if(qfBookingDetailId!==null){
    const selected=all.find(b=>String(b.id)===qfBookingDetailId);

    if(selected){
      // Keep the selected detail open after a live status change.
      list=[selected];
    }else{
      qfSetBookingView(null);
      qfClearBookingHistoryDetail();
      qfBookingRestorePending=true;
    }
  }

  if(!list.length){
    c.innerHTML=`<div class="empty"><div class="emptyico qf-service-icon"><svg class="ic" aria-hidden="true"><use href="#i-cal"/></svg></div><h3>No bookings here</h3><p>Your bookings will appear here.</p>${curTab==='all'?`<button class="btn bp qf-static-margin-top-4" onclick="goPage('services')">Browse Services</button>`:''}</div>`;
    qfRestoreBookingListPosition();
    updateTrackingMaps(all);
    return;
  }

  if(qfBookingDetailId===null){
    const focusedId=document.activeElement?.dataset?.qfBookingId;

    c.innerHTML='<div class="qf-booking-preview-list">'+
      list.map(qfCompactBookingCard).join('')+'</div>';

    if(focusedId && !qfBookingRestorePending){
      [...c.querySelectorAll('[data-qf-booking-id]')]
        .find(el=>el.dataset.qfBookingId===focusedId)
        ?.focus({preventScroll:true});
    }

    qfRestoreBookingListPosition();
    updateTrackingMaps(all);
    return;
  }

  const photoUser = CURRENT_SESSION?.user?.id;
  const photoTab = curTab;

  list = await Promise.all(list.map(async b => {
    async function loadVideos(){
      try{
        const bucket=sb.storage.from('booking-videos');
        const {data,error}=await bucket.list(String(b.id));
        if(error||!data)return {};
        const videos={};
        await Promise.all(['arrival','completion'].map(async kind=>{
          const item=data.find(f=>new RegExp('^'+kind+'[.](mp4|webm|mov)$').test(f.name));
          if(!item)return;
          const result=await bucket.createSignedUrl(String(b.id)+'/'+item.name,300);
          if(!result.error&&result.data?.signedUrl)videos[kind]=result.data.signedUrl;
        }));
        return videos;
      }catch{return {};}
    }
    const [before, after, videos] = await Promise.all([
      qfSignedBookingPhoto(b.arrival_photo_url,b.id,'arrival',photoUser),
      qfSignedBookingPhoto(b.completion_photo_url,b.id,'completion',photoUser),
      loadVideos()
    ]);

    return {
      ...b,
      arrival_photo_url: before,
      completion_photo_url: after,
      qfBookingVideos: videos
    };
  }));

  if (
    !stillCurrent() ||
    CURRENT_SESSION?.user?.id !== photoUser ||
    curTab !== photoTab
  ) return;

  if(list.length===1&&Number(list[0].qf_pricing_version)===2&&list[0].workload_revision?.state!=='approved'){
    try{
      const booking=list[0];
      const cacheKey=bookingUser+':'+String(booking.id);
      if(qfDisplayQuoteCache.has(cacheKey)){
        booking.qfDisplayQuote=qfDisplayQuoteCache.get(cacheKey);
      }else{
        const {data:request,error:requestError}=await sb.from('service_requests')
          .select('accepted_quote_id').eq('user_id',bookingUser).eq('booking_id',String(booking.id)).abortSignal(AbortSignal.timeout(3500)).maybeSingle();
        if(!requestError&&request?.accepted_quote_id){
          const {data:quote,error:quoteError}=await sb.from('quotes')
            .select('amount,agreed_amount,breakdown').eq('id',request.accepted_quote_id).abortSignal(AbortSignal.timeout(3500)).maybeSingle();
          if(!quoteError&&quote){
            booking.qfDisplayQuote=quote;
            if(qfDisplayQuoteCache.size>=100)qfDisplayQuoteCache.clear();
            qfDisplayQuoteCache.set(cacheKey,quote);
          }
        }
      }
    }catch(e){console.warn('Quotation details unavailable',e);}
  }
  if(!stillCurrent()||curTab!==photoTab)return;
  let favouriteRows=null;
  if(list.some(b=>b.status===CONSTANTS.BOOKING_STATUS.COMPLETED&&b.worker_id)){
    try{favouriteRows=await qfFetchFavourites(bookingUser);}catch{}
  }
  if(!stillCurrent()||curTab!==photoTab) return;
  const sMap={Scheduled:'bgb',Confirmed:'bgbr','Worker on Way':'bga',Arrived:'bgt',Completed:'bgn',Cancelled:'bgr',Pending:'bgg'};
  c.innerHTML=`<div class="bklist">${list.map(b=>{
    const cls=sMap[b.status]||'bgg';
    /* ── SINGLE UNIFIED BOOKING-SENSITIVE REVEAL DECISION ──
       Phone, worker details, Arrival OTP entry, and (once it exists)
       profile photo all depend on this ONE flag. Do not add a
       separate status check for any of them. */
    const rev=shouldReveal(b);
    const show =
 b.status===CONSTANTS.BOOKING_STATUS.COMPLETED
  || ([CONSTANTS.BOOKING_STATUS.ACCEPTED,CONSTANTS.BOOKING_STATUS.CONFIRMED,CONSTANTS.BOOKING_STATUS.WORKER_ON_WAY,CONSTANTS.BOOKING_STATUS.ARRIVED,CONSTANTS.BOOKING_STATUS.SCHEDULED].includes(b.status)&&rev);
    const rf=b.isAdvance?revealAt(b.time):null;
    const paidDone=b.status===CONSTANTS.BOOKING_STATUS.COMPLETED||!!b.qf_paid_at;const payLabel=b.paymentMethod==='gpay'?(paidDone?'GPay (Paid)':'GPay (Yet to be paid)'):b.paymentMethod==='cash'?(paidDone?'Cash (Paid)':'Cash (Yet to be paid)'):escHtml(String(b.paymentMethod||''));
    /* Once the worker has physically arrived (Arrival OTP verified),
       there's nothing left to call about before the job starts — hide
       the Call Worker action but keep showing who the worker is. */
    const canCallWorker = ![CONSTANTS.BOOKING_STATUS.ARRIVED, CONSTANTS.BOOKING_STATUS.COMPLETED].includes(b.status);
    const contactHtml = show
  ? `
    <div class="cbox qf-static-display-align-items-7">
      ${b.workerPhotoUrl?`<img src="${escHtml(b.workerPhotoUrl)}" alt="Professional profile photo" onclick="openPhotoLightbox(${escHtml(JSON.stringify(b.workerPhotoUrl))})" class="qf-static-width-height-5">`:''}
      <span class="qf-static-flex">
        <strong>👤 ${escHtml(b.workerName)}</strong>
      </span>
      ${canCallWorker ? `<a href="tel:${escHtml(b.workerPhone)}" class="btn bt qf-static-font-size-padding-3">📞 Call Professional</a>` : ''}
    </div>`
  : b.isAdvance
    ? `
      <div class="qf-static-background-border-4">
          🔒 Professional details revealed at
          <strong>${rf}</strong>
      </div>`
    : '';
    const otpHtml=show?(()=>{
      /* Sequential OTP: never show both at once.
         arrival_otp is nulled after verification; completion_otp only exists after Arrived. */
      if(qfAwaitingPay(b)){
        return '<div class="cbox">Work done? Pay to see your completion OTP.<div class="bkacts"><button class="btn bp" onclick="qfPayBooking('+escHtml(JSON.stringify(String(b.id)))+')">Pay &#8377;'+Number(b.price)+'</button></div></div>';
      }
      if(b.status===CONSTANTS.BOOKING_STATUS.ARRIVED&&b.completion_otp&&b.workload_revision?.state!=='pending'){
        return `<div class="otppair qf-static-grid-template-columns">
          <div class="otpbox c2"><div class="otplbl">Completion OTP</div><div class="otpcode c2">${escHtml(b.completion_otp)}</div><div class="qf-static-font-size-color-32">Share this OTP only after the service is completed. Complete through QuickFix to receive 7-day rework protection for eligible service issues.</div></div></div>`;
      }
            if(b.status===CONSTANTS.BOOKING_STATUS.ARRIVED&&!b.completion_otp&&!b.workload_revision){
        return '<div class="cbox">Completion OTP will appear when the booking is ready for completion.</div>';
      }
      if([CONSTANTS.BOOKING_STATUS.ACCEPTED,CONSTANTS.BOOKING_STATUS.CONFIRMED,CONSTANTS.BOOKING_STATUS.WORKER_ON_WAY].includes(b.status)&&b.arrival_otp){
        return `<div class="otppair qf-static-grid-template-columns">
          <div class="otpbox"><div class="otplbl">🚗 Arrival OTP</div><div class="otpcode">${escHtml(b.arrival_otp)}</div><div class="otp-note">Share with professional on arrival</div></div></div>`;
      }
      return '';
   })():'';
    const payHtml=(show||b.status===CONSTANTS.BOOKING_STATUS.SCHEDULED)?`<div style="font-size:.72rem;color:var(--text2);margin-top:.3rem">${payLabel}</div>`:'';
    const schedNote=b.status===CONSTANTS.BOOKING_STATUS.SCHEDULED&&!rev?`<div class="qf-static-font-size-color-33">📅 Scheduled for ${fmt12(b.time)} · Professional assigned</div>`:'';
    const trackBtn='';
    const compBtn='';
    const canCancel=['Pending','Scheduled','Confirmed','Accepted','Worker on Way'].includes(b.status)&&!b.arrived_at&&!b.qf_paid_at;
    const cancelBtn=canCancel
      ?`<div><button class="btn bd qf-static-font-size-padding-4" onclick="cancelBk(${escHtml(JSON.stringify(b.id))})">Cancel</button><div class="qf-static-font-size-color-34">Free cancellation before Arrival OTP</div></div>`
      :'';
    const favouriteBtn=b.status===CONSTANTS.BOOKING_STATUS.COMPLETED && b.worker_id
      ? qfFavouriteHeart(b.id,favouriteRows?.some(f=>f.worker_id===b.worker_id)===true,favouriteRows===null)
      : '';

    const bookAgainBtn=b.status===CONSTANTS.BOOKING_STATUS.CANCELLED?`<button class="btn bp qf-static-font-size-padding-4" onclick="goPage('services')">🔄 Book Again</button>`:'';
    const rateBtn=b.status===CONSTANTS.BOOKING_STATUS.COMPLETED&&!b.rated?`<button class="btn qf-rate-action qf-static-font-size-padding-5" onclick="openReview(${escHtml(JSON.stringify(String(b.id)))})">⭐ Rate</button>`:'';
    const disputeBtn=b.status===CONSTANTS.BOOKING_STATUS.COMPLETED?`<button class="btn bo qf-static-font-size-padding-4" onclick="openDisputeModal(${escHtml(JSON.stringify(String(b.id)))})">⚠️ Report Issue</button>`:'';
    const photosHtml = (b.arrival_photo_url||b.completion_photo_url||Object.keys(b.qfBookingVideos||{}).length) ?
      `<button type="button" class="btn bo" style="width:100%;margin:.6rem 0;display:flex;justify-content:space-between;align-items:center" onclick="qfOpenServiceMedia(this)">
        <span>View Service Media</span><span aria-hidden="true">&#8250;</span>
      </button>
      <template>
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start">
    ${[['Before',b.arrival_photo_url,b.qfBookingVideos?.arrival],['After',b.completion_photo_url,b.qfBookingVideos?.completion]].map(([label,photo,video])=>`
      <section style="min-width:0;display:flex;flex-direction:column;gap:8px">
        <strong style="display:block;text-align:center;background:var(--surface2);color:var(--brand);padding:10px 4px;border-radius:9px;font-size:.85rem">${label} Service</strong>
        ${photo?`<img src="${escHtml(photo)}" alt="${label} service photo" style="display:block;width:100%;aspect-ratio:4/3;object-fit:contain;background:var(--surface2);border-radius:10px">`:`<div style="aspect-ratio:4/3;background:var(--surface2);border-radius:10px;display:grid;place-items:center;color:var(--text2);font-size:.75rem">No photo</div>`}
        <div style="text-align:center;font-size:.75rem;color:var(--text2)">Photo</div>
        ${video?`<video controls playsinline preload="metadata" src="${escHtml(video)}" style="display:block;width:100%;aspect-ratio:4/3;object-fit:contain;border-radius:10px;background:#111"></video>`:`<div style="aspect-ratio:4/3;background:var(--surface2);border-radius:10px;display:grid;place-items:center;color:var(--text2);font-size:.75rem">No video</div>`}
        <div style="text-align:center;font-size:.75rem;color:var(--text2)">Video</div>
      </section>`).join('')}
  </div>
</template>`:'';

    return `<div class="bkitem ${
      b.status===CONSTANTS.BOOKING_STATUS.COMPLETED
        ? 'bkitem-completed'
        : ''
    }">
      <div class="bkico">${escHtml(b.workerEmoji)}</div>
      <div class="bkdet">
        <div class="bktit">${escHtml(b.service)}
          ${b.isEmergency?'&nbsp;<span class="bdg bge">🚨 Emergency</span>':''}
          ${b.isAdvance&&b.status===CONSTANTS.BOOKING_STATUS.SCHEDULED?'&nbsp;<span class="bdg bgb">📅 Advance</span>':''}

        </div>
        <div class="bkmeta">
          ${String(b.workerRole||'').trim().toLowerCase()!==String(b.service||'').trim().toLowerCase()
            ? `<span>${escHtml(b.workerRole)}</span>`
            : ''}
          <span>${fmtDate(b.date)} · ${fmt12(b.time)}</span>
          <span class="bk-price">₹${escHtml(b.status==='Cancelled'?Number(b.workload_revision?.visit_charge||0):b.price)}</span>
        </div>
        ${schedNote}
        ${contactHtml||otpHtml?`
          <div class="bk-info-grid">
            ${contactHtml}${otpHtml}
          </div>
        `:''}
        ${Number(b.preference_fee||0)>0?`<div class="qf-static-font-size-color-32">Preferred professional fee: ₹${Number(b.preference_fee)}</div>`: ''}
        ${b.status==="Completed"?`
          <div class="qf-completed-payment-card" style="background:var(--surface2);border:1px solid var(--border);border-radius:14px;padding:.75rem .95rem;margin:.15rem 0;display:flex;flex-direction:column;gap:0">
            <style>
              .qf-completed-payment-card>.qf-final-quote{margin:0!important;padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important}
              .qf-completed-payment-card>.qf-final-quote>summary{padding:.2rem 0!important;margin:0!important;min-height:28px;font-size:.88rem}
              .qf-completed-payment-card>.qf-final-quote>summary>strong{font-size:1.12rem;color:var(--brand)}
            </style>
            ${qfV2BookingDetails(b)}
            ${qfCustomerWorkloadPanel(b)}
            <div style="display:flex;align-items:center;justify-content:space-between;gap:.6rem;border-top:1px solid var(--border);padding-top:.65rem;margin-top:.55rem;font-size:.8rem">
              <span style="color:var(--text2)">Payment method</span>
              <strong style="color:var(--text);font-weight:600;text-align:right">${payLabel}</strong>
            </div>
          </div>`:
          `${qfV2BookingDetails(b)}${qfCustomerWorkloadPanel(b)}${payHtml}`}
        ${Number(b.milestone_discount||0)>0&&!['Cancelled','Rejected'].includes(b.status)
          ? '<div class="qf-static-font-size-color-32">Loyalty Discount: -\u20B9'+Number(b.milestone_discount)+'</div>'
          : ''}
        ${b.workload_revision?.state==='approved'&&Number(b.workload_revision?.loyalty_credit_released||0)>0&&!['Cancelled','Rejected'].includes(b.status)
          ? '<div class="qf-static-font-size-color-32">Loyalty credit returned: \u20B9'+Number(b.workload_revision.loyalty_credit_released)+'</div>'
          : ''}
        ${photosHtml}
        <div class="bk-action-row">
          <div class="bkacts">${trackBtn}${compBtn}${cancelBtn}${bookAgainBtn}${rateBtn}${disputeBtn}</div>

          <button class="tl-toggle" id="tl-btn-${escHtml(b.id)}" onclick="toggleTimeline(${escHtml(JSON.stringify(String(b.id)))})">View Timeline <span class="tl-arr">▼</span></button>
          ${[CONSTANTS.BOOKING_STATUS.ACCEPTED,CONSTANTS.BOOKING_STATUS.WORKER_ON_WAY].includes(b.status)?`
            <button class="trk-toggle" id="trk-btn-${escHtml(b.id)}" onclick="toggleTracking(${escHtml(JSON.stringify(String(b.id)))})">📍 Track Professional <span class="trk-arr">▼</span></button>
          `:''}
        </div>

        <div class="tl-wrap" id="tl-wrap-${escHtml(b.id)}">${buildTimeline(b)}</div>

        ${[CONSTANTS.BOOKING_STATUS.ACCEPTED,CONSTANTS.BOOKING_STATUS.WORKER_ON_WAY].includes(b.status)?`
        <div class="trk-wrap" id="trk-wrap-${escHtml(b.id)}">
          <div class="trk-body">
            <div class="trk-map" id="trk-slot-${escHtml(b.id)}"></div>
            <div class="trk-meta" id="trk-meta-${escHtml(b.id)}"><span class="trk-dot"></span><span id="trk-eta-${escHtml(b.id)}">Waiting for professional location...</span></div>
            <div id="trk-building-${escHtml(b.id)}" class="qf-static-font-size-font-weight-11"></div>
            <div class="trk-eta-panel qf-static-display-gap-7 qf-trk-eta-stack" id="trk-etapanel-${escHtml(b.id)}">
              <span>🚗 Distance Remaining<br><b id="trk-dist-${escHtml(b.id)}">--</b></span>
              <span>⏱ ETA<br><b id="trk-time-${escHtml(b.id)}">--</b><small class="qf-trk-speed" id="trk-speed-${escHtml(b.id)}" hidden></small></span>
            </div>
          </div>
        </div>`:''}
      </div>
      <div class="bkst${favouriteBtn ? ' qf-favourite-top' : ''}"><span class="bdg ${cls}">${escHtml(b.status)}</span>${favouriteBtn}</div>
    </div>`;
  }).join('')}</div>`;
  const warrantyBooking=list.find(b=>String(b.id)===qfBookingDetailId && b.status==='Completed');
  if(warrantyBooking){
    qfMountWarranty('customer',bookingUser,c.querySelector('.bkitem-completed .bkdet'),'append',String(warrantyBooking.id));
  }else{
    document.getElementById('qfWarrantyPanel-customer')?.remove();
  }

  qfApplyFavouritePulse();
  document.querySelectorAll('[data-qf-price]').forEach(el=>{
    if(openPrices.has(el.dataset.qfPrice)) el.open=true;
  });
  /* Restore any timelines that were open before the re-render */
  openTls.forEach(id=>{
    const wrap=document.getElementById('tl-wrap-'+id);
    const btn=document.getElementById('tl-btn-'+id);
    if(wrap&&btn){
      wrap.classList.add('open');
      btn.classList.add('open');
      btn.innerHTML='Hide Timeline <span class="tl-arr">▼</span>';
    }
  });
  /* Restore open tracking panels after re-render.
   The booking cards were rebuilt with innerHTML, so any previous
   Leaflet map belongs to the OLD DOM node. Destroy it and rebuild
   the map on the NEW container. */
openTrks.forEach(id=>{
  const wrap=document.getElementById('trk-wrap-'+id);
  const btn=document.getElementById('trk-btn-'+id);
  if(!wrap || !btn) return;
  wrap.classList.add('open');
  btn.classList.add('open');
  btn.innerHTML='📍 Track Professional <span class="trk-arr">▲</span>';

  const booking = all.find(b => String(b.id) === String(id));
  if(!booking) return;

  if(_trkState[id]?.map){
    _reattachTrackingDom(id);
  } else {
    setTimeout(()=>{
      if(stillCurrent() &&
         document.getElementById('trk-wrap-'+id)?.classList.contains('open')){
        _buildTrackingMap(booking);
      }
    }, CONSTANTS.TRACKING_MAP_BUILD_DELAY_MS);
  }
});
  /* Pass full booking list so active bookings are always tracked
     regardless of which tab the user is currently viewing */
  updateTrackingMaps(all);
}

const qfCancelInFlight = new Set();

async function cancelBk(id){
  const bookingId = String(id);

  if(qfCancelInFlight.has(bookingId)) return;

  qfCancelInFlight.add(bookingId);

  try {
    const {data,error} = await sb.rpc('cancel_booking_by_customer',{
      p_booking_id: bookingId
    });

    if(error || !data?.success){
      showToast('⚠️ ' + (data?.error || 'Could not cancel booking.'));
      await renderBookings();
      return;
    }

    showToast('🗑 Booking cancelled');
    await renderBookings();

  } catch(error){
    console.error('cancelBk:',error);
    showToast('⚠️ Could not cancel booking. Please try again.');
  } finally {
    qfCancelInFlight.delete(bookingId);
  }
}
let qfClearHistoryPending = false;

function clearHistory(){
  if(qfClearHistoryPending || !requireCustomer()) return;
  document.getElementById('clrModal').classList.add('on');
}

async function clrConfirmed(){
  if(qfClearHistoryPending || !requireCustomer()) return;

  const userId = CURRENT_SESSION.user.id;
  const confirmBtn = document.getElementById('clearHistoryConfirm');
  const cancelBtn = document.getElementById('clearHistoryCancel');

  qfClearHistoryPending = true;
  confirmBtn.disabled = true;
  cancelBtn.disabled = true;
  confirmBtn.textContent = 'Clearing...';

  try{
    const count = await DB.clearAll(userId);

    if(CURRENT_SESSION?.user?.id !== userId) return;

    closeModal('clrModal');
    curTab = 'all';
    document.querySelectorAll('#page-bookings .tab')
      .forEach((b,i)=>b.classList.toggle('on',i===0));

    showToast(count > 0
      ? 'Booking history cleared'
      : 'No eligible booking history to clear');

    window._bookingSnapshot = null;

    try{
      await renderBookings();
    }catch(refreshError){
      console.error('Booking refresh:',refreshError);
      showToast('History updated. Refresh to see your bookings.');
    }
  }catch(error){
    console.error('clearHistory:',error);

    if(CURRENT_SESSION?.user?.id === userId){
      closeModal('clrModal');
      showToast('Could not clear booking history. Please try again.');
    }
  }finally{
    qfClearHistoryPending = false;
    confirmBtn.disabled = false;
    cancelBtn.disabled = false;
    confirmBtn.textContent = 'Clear History';
  }
}
function switchTab(tab,btn){
  curTab=tab; document.querySelectorAll('#page-bookings .tab').forEach(b=>b.classList.remove('on'));
  btn.classList.add('on'); renderBookings();
}

/* ── ARRIVAL TIMER ────────────────────────────────────────── */
async function openArrival(bkId){
  const all=await DB.bookings(); const b=all.find(x=>x.id===bkId); if(!b) return;
  /* Phase 6.2 — status/'Worker on Way' and on_way_at are no longer
     written from the customer client. That transition is worker/
     backend-owned; the database now rejects this write from a
     customer session regardless. This view is informational tracking
     only — it no longer changes booking state. */
  pendBkId=bkId; arrExt=false; arrLeft=CONSTANTS.ARRIVAL_TIMEOUT_SECONDS;
  document.getElementById('arrOtpShow').textContent=b.arrivalOtp||'——';
  document.getElementById('arrivalModal').classList.add('on');
  startArr(); renderBookings();
}
function startArr(){
  clearInterval(arrInt); updateArr();
  arrInt=setInterval(()=>{ arrLeft--; updateArr(); if(arrLeft<=0){ clearInterval(arrInt); closeModal('arrivalModal'); if(!arrExt) document.getElementById('notArrivedModal').classList.add('on'); else autoCancel(); } },1000);
}
function updateArr(){
  const tot=arrExt?CONSTANTS.ARRIVAL_EXTENDED_TIMEOUT_SECONDS:CONSTANTS.ARRIVAL_TIMEOUT_SECONDS, mn=Math.floor(arrLeft/60), sc=arrLeft%60;
  document.getElementById('arrivalTimer').textContent=`${mn}:${String(sc).padStart(2,'0')}`;
  document.getElementById('arrivalBar').style.width=((arrLeft/tot)*100)+'%';
}
function extendTimer(){
  closeModal('notArrivedModal'); arrExt=true; arrLeft=CONSTANTS.ARRIVAL_EXTENDED_TIMEOUT_SECONDS;
  document.getElementById('arrivalModal').classList.add('on'); startArr(); showToast('⏱ Extended by 5 minutes');
}
async function autoCancel(){
  closeModal('notArrivedModal'); closeModal('arrivalModal'); if(!pendBkId) return;
  /* Phase 6.2 — disabled. There is no authoritative server-side no-show
     rule yet, and a client-only countdown is not a security or business
     boundary. Customers cannot set is_no_show themselves (enforced at
     the database level as of Phase 6.2). This will be re-enabled once a
     real no-show rule is defined and enforced server-side, not before. */
  showToast('Professional has not arrived yet. This booking has not been auto-cancelled — you can cancel it manually if you no longer want it.');
  renderBookings();
}

/* ── OTP VERIFICATION ─────────────────────────────────────── */
function triggerOtp(mode,id){
  otpMode=mode; if(id) pendBkId=id;
  document.getElementById('otpTitle').textContent=mode==='arrival'?'Verify Arrival OTP':'Verify Completion OTP';
  document.getElementById('otpDesc').textContent=mode==='arrival'?'Enter the 6-digit Arrival OTP to confirm the professional has arrived.':'Enter the 6-digit Completion OTP to mark the service as done.';
  document.getElementById('otpInput').value='';
  document.getElementById('otpModal').classList.add('on');
}
async function verifyOtp(){
  const entered = document.getElementById('otpInput').value.trim();
  if(!entered){
    showToast('⚠️ Please enter the OTP');
    return;
  }

  /* Phase 6.4 — OTP verification now happens entirely server-side via RPC.
     The RPC performs ownership check, OTP comparison, status update, and
     OTP nulling atomically. The client never reads the OTP from the
     booking response or writes status directly for this step. */

  if(otpMode === 'arrival'){
    const {data:result, error:rpcErr} = await sb.rpc('verify_arrival_otp_customer', {
      p_booking_id: String(pendBkId),
      p_entered_otp: entered
    });

    if(rpcErr || !result?.success){
      showToast('❌ ' + (result?.error || rpcErr?.message || 'Incorrect Arrival OTP'));
      return;
    }

    clearInterval(arrInt);
    closeModal('arrivalModal');
    closeModal('otpModal');
    showToast('✅ Arrival confirmed!');
    await renderBookings();
  } else {
    const {data:result, error:rpcErr} = await sb.rpc('verify_completion_otp_customer', {
      p_booking_id: String(pendBkId),
      p_entered_otp: entered
    });

    if(rpcErr || !result?.success){
      if(rpcErr) window.QFSound?.feedback('error');
      showToast('❌ ' + (result?.error || rpcErr?.message || 'Incorrect Completion OTP'));
      return;
    }

    closeModal('otpModal');
    window.QFSound?.feedback('success');
    showToast('🎉 Service marked as Completed!');
    await renderBookings();
  }
}

/* ── QUICKCOINS REWARD (Phase 18.5) ──────────────────────────────
   Rewards are credited atomically by the database on completion.
   The customer only displays and acknowledges pending notifications.
   Unacknowledged rewards survive refresh, logout and device changes. */

let _qcRewardChecking=false;
let _qcRewardAcknowledging=false;
let _qcActiveReward=null;

async function checkQuickCoinsRewards(){
  const userId=CURRENT_SESSION?.user?.id;

  if(
    !userId ||
    sessionStorage.getItem('qf_role')!=='user' ||
    !navigator.onLine ||
    document.hidden ||
    _qcRewardChecking ||
    _qcRewardAcknowledging ||
    _qcActiveReward ||
    document.querySelector('.overlay.on')
  ) return;

  _qcRewardChecking=true;

  try{
    const {data:rewards,error}=await sb
      .from('bookings')
      .select('id,quickcoins_reward_amount')
      .eq('user_id',userId)
      .eq('status',CONSTANTS.BOOKING_STATUS.COMPLETED)
      .eq('quickcoins_awarded',true)
      .is('quickcoins_notified_at',null)
      .not('quickcoins_reward_amount','is',null)
      .order('completed_at',{ascending:true})
      .limit(1);

    if(error) throw error;

    const reward=rewards?.[0];

    if(!reward) return;

    const coins=Number(reward.quickcoins_reward_amount);

    if(!Number.isInteger(coins)||coins<5||coins>200) return;

    const {data:u,error:balanceError}=await sb
      .from('users')
      .select('quickcoins_balance')
      .eq('id',userId)
      .single();

    if(balanceError) throw balanceError;

    if(
      CURRENT_SESSION?.user?.id!==userId ||
      document.hidden ||
      _qcActiveReward ||
      document.querySelector('.overlay.on')
    ) return;

    const rewardModalEl=document.getElementById('rewardModal');
    const rewardCoinsEl=document.getElementById('rewardCoins');
    const rewardBalanceEl=document.getElementById('rewardBalance');

    if(!rewardModalEl||!rewardCoinsEl||!rewardBalanceEl) return;

    _qcActiveReward={
      bookingId:reward.id,
      userId:userId
    };

    rewardCoinsEl.textContent='+'+coins+' QuickCoins Credited';
    rewardBalanceEl.textContent=(u?.quickcoins_balance??0)+' QC';

    rewardModalEl.classList.add('on');

  }catch(err){
    console.warn('[QuickFix] QuickCoins notification:',err);
  }finally{
    _qcRewardChecking=false;
  }
}

async function closeRewardModal(){
  if(_qcRewardAcknowledging) return;

  const reward=_qcActiveReward;

  if(!reward){
    closeModal('rewardModal');
    return;
  }

  if(CURRENT_SESSION?.user?.id!==reward.userId){
    _qcActiveReward=null;
    closeModal('rewardModal');
    return;
  }

  _qcRewardAcknowledging=true;

  try{
    const {data:result,error}=await sb.rpc(
      'acknowledge_quickcoins_reward',
      {p_booking_id:reward.bookingId}
    );

    if(error||!result?.success){
      throw error||new Error('Reward acknowledgement failed');
    }

    _qcActiveReward=null;
    closeModal('rewardModal');

  }catch(err){
    console.warn('[QuickFix] QuickCoins acknowledgement:',err);
    showToast('⚠️ Could not dismiss reward. Please try again.');
  }finally{
    _qcRewardAcknowledging=false;
  }

  if(!_qcActiveReward){
    void checkQuickCoinsRewards();
  }
}

// Recurring requests are handled by Supabase.

const spLastStatus  = new Map();
const spConsumedIds = new Set();

function checkServicePassConsumption(all){
  all.forEach(b=>{
    const prevStatus = spLastStatus.get(b.id);

    if(prevStatus===undefined){
      spLastStatus.set(b.id, b.status);
      return;
    }

    if(prevStatus==='Arrived' && b.status==='Completed' && !spConsumedIds.has(b.id)){
      spConsumedIds.add(b.id);
      if(b.pass_used && b.pass_id) consumeServicePassVisit(b);
    }

    spLastStatus.set(b.id, b.status);
  });
}

async function consumeServicePassVisit(booking){
  const {data:{session}}=await sb.auth.getSession();
  if(!session?.user) return;

  /* Phase 6.4 — direct user_passes writes are blocked by
     trg_prevent_direct_pass_tampering. consume_pass_visit() is the
     only server-trusted path: it resolves the pass from the booking
     row itself and decrements/expires it atomically, under
     quickfix.trusted_write. */
  const {data:result, error} = await sb.rpc('consume_pass_visit', {
    p_booking_id: String(booking.id)
  });

  if(error || !result?.success){
    console.error('consumeServicePassVisit:', result?.error || error?.message);
    return;
  }

  if(document.getElementById('page-passes')?.classList.contains('active')) renderMyPasses();
}

/* ── REWARD POPUP UI ENHANCEMENTS (presentational only, Phase 1.5) ──
   Does NOT call, wrap, or modify awardQuickCoins(). It only WATCHES
   #rewardModal for the .on class that awardQuickCoins() already adds,
   then reads the final text it already wrote and replays it as an
   animation. Remove this whole block and the reward system behaves
   identically to before — no coupling into reward/DB logic. */
(function(){
  const modalEl   = document.getElementById('rewardModal');
  const coinsEl   = document.getElementById('rewardCoins');
  const balanceEl = document.getElementById('rewardBalance');
  if(!modalEl || !coinsEl || !balanceEl) return;

  function animateCount(el, to, mode, duration){
    const start = performance.now();
    function tick(now){
      const p = Math.min(1, (now-start)/duration);
      const eased = 1 - Math.pow(1-p, 3);
      const val = Math.round(to * eased);
      el.textContent = mode==='coins' ? ('+'+val+' QuickCoins Credited') : (val+' QC');
      if(p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function spawnConfetti(){
    const layer = document.createElement('div');
    layer.className = 'reward-confetti-layer';
    const colors = ['#b5651d','#d4890a','#4a8b6e','#d4875a','#fdf6ee'];
    for(let i=0;i<24;i++){
      const p = document.createElement('span');
      p.className = 'reward-confetti-piece';
      const fromLeft = i % 2 === 0;
      p.style.left = fromLeft ? (Math.random()*16)+'%' : (84+Math.random()*16)+'%';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = (Math.random()*0.3)+'s';
      p.style.setProperty('--tx', ((fromLeft?1:-1)*(40+Math.random()*90))+'px');
      layer.appendChild(p);
    }
    modalEl.appendChild(layer);
    setTimeout(()=>layer.remove(), CONSTANTS.PULSE_LAYER_REMOVE_DELAY_MS);
  }

  function spawnCoins(){
    const layer = document.createElement('div');
    layer.className = 'reward-coin-layer';
    for(let i=0;i<10;i++){
      const c = document.createElement('span');
      c.className = 'reward-coin-piece';
      c.textContent = '🪙';
      c.style.left = (5+Math.random()*90)+'%';
      c.style.animationDelay = (Math.random()*0.6)+'s';
      layer.appendChild(c);
    }
    modalEl.appendChild(layer);
    setTimeout(()=>layer.remove(), CONSTANTS.PULSE_LAYER_REMOVE_DELAY_MS);
  }

  const observer = new MutationObserver(()=>{
    if(!modalEl.classList.contains('on')) return;

    const coinsMatch = coinsEl.textContent.match(/-?\d+/);
    const balMatch   = balanceEl.textContent.match(/-?\d+/);
    const finalCoins = coinsMatch ? parseInt(coinsMatch[0],10) : 0;
    const finalBal   = balMatch ? parseInt(balMatch[0],10) : 0;

    coinsEl.textContent   = '+0 QuickCoins Credited';
    balanceEl.textContent = '0 QC';

    spawnConfetti();
    spawnCoins();
    animateCount(coinsEl, finalCoins, 'coins', 1400);
    animateCount(balanceEl, finalBal, 'balance', 1650);
  });
  observer.observe(modalEl, { attributes:true, attributeFilter:['class'] });
})();

/* Re-triggers the face-draw CSS animation each time a thank-you modal
   is shown — same clone-node technique as the admin ban-tick and
   worker ban-cross animations, since a CSS animation only plays once
   per element unless it's freshly inserted into the DOM. */
function _replayReviewFaceAnimation(modalId){
  const wrap = document.querySelector('#'+modalId+' .review-face-wrap');
  if(!wrap) return;
  const oldSvg = wrap.querySelector('.review-face-svg');
  if(!oldSvg) return;
  const newSvg = oldSvg.cloneNode(true);
  wrap.replaceChild(newSvg, oldSvg);
}

function closeReviewThanksModal(modalId){
  closeModal(modalId);
  goPage('home');
}

/* ── REVIEW ───────────────────────────────────────────────── */
const REVIEW_TAGS=[
  {id:'well_mannered',  label:'😊 Well-mannered',   type:'positive'},
  {id:'punctual',       label:'⏰ Punctual',         type:'positive'},
  {id:'professional',   label:'💼 Professional',     type:'positive'},
  {id:'well_spoken',    label:'🗣️ Well-spoken',      type:'positive'},
  {id:'skilled',        label:'🛠️ Skilled work',     type:'positive'},
  {id:'clean_work',     label:'✨ Clean & tidy',      type:'positive'},
  {id:'good_value',     label:'💰 Good value',       type:'positive'},
  {id:'friendly',       label:'🤝 Friendly',         type:'positive'},
  {id:'late',           label:'⏱️ Late',             type:'negative'},
  {id:'rude',           label:'😠 Rude',             type:'negative'},
  {id:'unprofessional', label:'🚫 Unprofessional',   type:'negative'},
  {id:'poor_quality',   label:'⚠️ Poor quality work',type:'negative'},
  {id:'overcharged',    label:'💸 Overcharged',      type:'negative'},
  {id:'untidy',         label:'🧹 Left a mess',      type:'negative'},
  {id:'other',          label:'✏️ Other',            type:'other'}
];

function renderReviewTags(){
  document.getElementById('revTags').innerHTML=REVIEW_TAGS.map(t=>
    `<button type="button" class="revtag ${t.type}" data-id="${t.id}" aria-pressed="false" onclick="toggleReviewTag('${t.id}')">${t.label}</button>`
  ).join('');
}

function toggleReviewTag(id){
  if(qfReviewSubmitting) return;

  const tag=REVIEW_TAGS.find(t=>t.id===id);
  if(!tag) return;
  const btn=document.querySelector(`.revtag[data-id="${id}"]`);
  if(revSelectedTags.has(id)){
    revSelectedTags.delete(id);
    btn.classList.remove('sel');
  } else {
    revSelectedTags.add(id);
    btn.classList.add('sel');
  }
  btn.setAttribute(
    'aria-pressed',
    String(revSelectedTags.has(id))
  );

  /* Comment box opens automatically when "Other" is picked, OR when
     any negative tag is picked (so the user can explain what went
     wrong) — but stays hidden for positive-only selections, since
     there's nothing that needs explaining there. It's always optional
     to fill in either case. */
  const commentGrp=document.getElementById('reviewCommentGrp');
  const needsComment=[...revSelectedTags].some(id=>{
    const t=REVIEW_TAGS.find(rt=>rt.id===id);
    return t && (t.type==='negative' || t.type==='other');
  });
  if(needsComment){
    commentGrp.style.display='';
  } else {
    commentGrp.style.display='none';
    document.getElementById('reviewComment').value='';
  }
}

let qfReviewOpening=false;
let qfReviewSubmitting=false;
let qfReviewOpener=null;

async function openReview(bkId){
  if(qfReviewOpening||qfReviewSubmitting) return;

  qfReviewOpening=true;

  const opener=document.activeElement;

  try{
    const all=await DB.bookings();

    const b=all.find(
      x=>String(x.id)===String(bkId)
    );

    if(!b){
      showToast('⚠️ Booking not found');
      return;
    }

    if(
      b.rated ||
      b.status!==CONSTANTS.BOOKING_STATUS.COMPLETED
    ){
      showToast('This booking is not available for review.');
      return;
    }

    qfReviewOpener=opener;
    revId=String(bkId);
    revSelectedTags=new Set();

    document.getElementById('reviewDesc').innerHTML=
      `How was your <strong>${escHtml(b.workerRole||b.worker_role||'service')}</strong> experience?`;

    setRating(0);
    renderReviewTags();

    document.getElementById('reviewComment').value='';

    document.getElementById('reviewCommentGrp')
      .style.display='none';

    document.getElementById('reviewModal')
      .classList.add('on');

    document.querySelector('#starInput button')?.focus();

  }catch(err){
    console.error('openReview:',err);

    showToast('⚠️ Could not load review. Please try again.');

  }finally{
    qfReviewOpening=false;
  }
}

function setRating(r){
  if(qfReviewSubmitting) return;

  if(!Number.isInteger(r)||r<0||r>5) return;

  revRat=r;

  document.querySelectorAll('#starInput button')
    .forEach((button,i)=>{
      button.classList.toggle('lit',i<r);

      button.setAttribute(
        'aria-pressed',
        String(i+1===r)
      );
    });
}

function cancelReview(){
  if(qfReviewSubmitting) return;

  closeModal('reviewModal');

  revId=null;

  setRating(0);
  revSelectedTags.clear();

  if(qfReviewOpener?.isConnected){
    qfReviewOpener.focus();
  }

  qfReviewOpener=null;
}


async function submitReview(){
  if(qfReviewSubmitting) return;

  if(!Number.isInteger(revRat) || revRat < 1 || revRat > 5){
    showToast('⚠️ Please select a star rating');
    return;
  }

  if(!revId){
    showToast('⚠️ Booking not found');
    return;
  }

  const rating = revRat;
  const bookingId = String(revId);
  const tagsChosen = [...revSelectedTags];
  const comment = document.getElementById('reviewComment').value.trim();

  if(comment.length > 2000){
    showToast('⚠️ Please limit your review to 2000 characters');
    return;
  }

  qfReviewSubmitting = true;

  const modal=document.getElementById('reviewModal');

  const controls=[
    ...modal.querySelectorAll('button,textarea')
  ];

  const previousDisabled=controls.map(el=>el.disabled);

  const submit=document.getElementById('reviewSubmitBtn');

  const submitText=submit.textContent;

  controls.forEach(el=>el.disabled=true);

  submit.textContent='Submitting…';

  try{
    const result = await DB.saveReview(
      bookingId,
      rating,
      comment,
      tagsChosen
    );

    if(!result?.success){
      showToast('⚠️ ' + (result?.error || 'Could not save review'));
      return;
    }

    closeModal('reviewModal');

    const hasNegative = rating < 4 || tagsChosen.some(id=>{
      const tag = REVIEW_TAGS.find(t=>t.id===id);
      return tag && tag.type==='negative';
    });

    const thanksModalId = hasNegative
      ? 'reviewThanksBadModal'
      : 'reviewThanksGoodModal';

    _replayReviewFaceAnimation(thanksModalId);
    document.getElementById(thanksModalId).classList.add('on');

  }catch(error){
    console.error('submitReview:',error);
    showToast('⚠️ Could not save review. Please try again.');
  }finally{
    qfReviewSubmitting = false;

    controls.forEach(
      (el,i)=>el.disabled=previousDisabled[i]
    );

    submit.textContent=submitText;
  }
}

/* ── DISPUTES ─────────────────────────────────────────────── */
let disputeBookingId = null;

function openDisputeModal(bkId){
  disputeBookingId = String(bkId);
  document.getElementById('disputeReason').value = 'poor_quality';
  document.getElementById('disputeDescription').value = '';
  document.getElementById('disputeModal').classList.add('on');
}

async function submitDispute(){
  const reason = document.getElementById('disputeReason').value;
  const description = document.getElementById('disputeDescription').value.trim();

  const {data:{session}} = await sb.auth.getSession();
  if(!session?.user){ showToast('⚠️ Please sign in again'); return; }

  const all = await DB.bookings();
  const b = all.find(x=>String(x.id)===disputeBookingId);
  if(!b){ showToast('⚠️ Booking not found'); return; }

  const {error} = await sb.from('disputes').insert({
    booking_id: disputeBookingId,
    user_id: session.user.id,
    worker_id: b.workerId || b.worker_id || null,
    reason,
    description
  });

  if(error){
    showToast('⚠️ Could not submit report: '+error.message);
    return;
  }

  closeModal('disputeModal');
  _replayActionSuccessAnimation('disputeSubmittedModal');
  document.getElementById('disputeSubmittedModal').classList.add('on');
}

/* Replays the tick-draw animation each time this modal is shown — same
   clone-node technique used for the review happy/sad faces. */
function _replayActionSuccessAnimation(modalId){
  const wrap = document.querySelector('#'+modalId+' .action-success-wrap');
  if(!wrap) return;
  const oldSvg = wrap.querySelector('.action-success-svg');
  if(!oldSvg) return;
  const newSvg = oldSvg.cloneNode(true);
  wrap.replaceChild(newSvg, oldSvg);
}

/* ── AADHAAR UPLOAD ───────────────────────────────────────── */
function handleUpload(input){
  const file=input.files[0]; if(!file) return;
  if(file.size>CONSTANTS.MAX_UPLOAD_FILE_SIZE_BYTES){ showToast('⚠️ File too large. Max 5MB.'); input.value=''; return; }
  if(!file.type.startsWith('image/')){ showToast('⚠️ Please upload an image file (JPG or PNG).'); input.value=''; return; }
  const reader=new FileReader();
  reader.onload=e=>{
    aadhaarData=e.target.result;
    document.getElementById('upPrevImg').src=aadhaarData;
    document.getElementById('upPrev').style.display='';
    document.getElementById('upOk').style.display='';
    document.getElementById('upZone').classList.add('done');
  };
  reader.readAsDataURL(file);
}

/* ── REGISTRATION ─────────────────────────────────────────── */
async function submitReg(){
  const fields=['rName','rPhone','rEmail','rArea','rCat','rExp','rPrice','rBio','rAadhaar'];
  let ok=true;
  fields.forEach(id=>{ if(!document.getElementById(id).value.trim()){ markErr(id); ok=false; } });
  const expValue=document.getElementById('rExp').value.trim();
  if(!expValue||!Number.isFinite(Number(expValue))||Number(expValue)<0){
    markErr('rExp');
    showToast('⚠️ Please enter valid years of experience');
    return;
  }
  if(!aadhaarData){ showToast('⚠️ Please upload a fictional sample ID image'); ok=false; }
  if(!ok){ showToast('⚠️ Please fill all required fields'); return; }
  const entry={};
  fields.forEach(id=>entry[id]=document.getElementById(id).value.trim());
  entry.aadhaarPhoto=aadhaarData;
  entry.emergencyAvailable=document.getElementById('rEmerg').checked;
  entry.pan=document.getElementById('rPan').value.trim();
  entry.status='Pending Review'; entry.joinedAt=new Date().toISOString();
  const phone=entry.rPhone;
  await DB.saveReg(entry);
  [...fields,'rPan','rRadius'].forEach(id=>{ const el=document.getElementById(id); if(el) el.value=''; });
  document.getElementById('rEmerg').checked=false;
  aadhaarData=null;
  document.getElementById('upPrev').style.display='none';
  document.getElementById('upOk').style.display='none';
  document.getElementById('upZone').classList.remove('done');
  document.getElementById('rAadhaarPhoto').value='';
  document.getElementById('successPhone').textContent=phone;
  goPage('regsuccess');
}

/* ── BACKDROP CLOSE ───────────────────────────────────────── */
['payModal','confirmModal','noAcceptModal','otpModal','clrModal','reviewModal'].forEach(id=>{
  document.getElementById(id).addEventListener('click',function(e){
    if(e.target!==this) return;

    if(id==='reviewModal'){
      cancelReview();
      return;
    }

    if(id==='payModal') stopPoll();

    closeModal(id);
  });
});
window.addEventListener('focus',()=>{
  renderBookings();
  void checkQuickCoinsRewards();
});

window.addEventListener('online',()=>{
  void checkQuickCoinsRewards();
});

document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){
    void checkQuickCoinsRewards();
  }
});

/* QuickCoins notifications also work outside My Bookings. */
setInterval(()=>{
  void checkQuickCoinsRewards();
},15000);

/* ── HOMEPAGE: SAMPLE CUSTOMER REVIEWS (marquee clones + pause control) ── */
function initHomeReviews(){
  const s=document.getElementById('hpReviews');
  if(!s||s.classList.contains('is-live'))return;
  s.querySelectorAll('.hp-rev-track').forEach(t=>{
    Array.from(t.children).forEach(c=>{
      const k=c.cloneNode(true);
      k.setAttribute('aria-hidden','true');
      k.setAttribute('data-clone','');
      t.appendChild(k);
    });
  });
  s.classList.add('is-live');
}

/* ── INIT ─────────────────────────────────────────────────── */
renderHomeCats();
initHomeReviews();

tickClock();
setInterval(tickClock,CONSTANTS.CLOCK_TICK_INTERVAL_MS);

;(() => {
    const menu = document.getElementById('navLinks');
    const button = document.querySelector('.hbg');

    if (!menu || !button) return;

    let wasOpen = false;

    function qfSyncMobileMenuA11y() {
        const mobile = getComputedStyle(button).display !== 'none';
        const open = mobile && menu.classList.contains('open');

        if (mobile && !open && menu.contains(document.activeElement)) {
            button.focus({preventScroll:true});
        }

        menu.inert = mobile && !open;

        button.setAttribute('aria-expanded', String(open));
        button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');

        if (open && !wasOpen && button.matches(':focus-visible')) {
            menu.querySelector('.nav-close')?.focus({preventScroll:true});
        }

        wasOpen = open;
    }

    window.addEventListener('resize', qfSyncMobileMenuA11y);

    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || event.defaultPrevented ||
            document.querySelector('dialog[open]')) return;

        if (getComputedStyle(button).display === 'none' ||
            !menu.classList.contains('open')) return;

        toggleMenu();
        button.focus({preventScroll:true});
    });

    new MutationObserver(qfSyncMobileMenuA11y)
        .observe(menu, {
            attributes: true,
            attributeFilter: ['class']
        });

    qfSyncMobileMenuA11y();
})();


function qfLoadError(container,label,retry){
  if(!container) return;

  const wrap=document.createElement('div');
  wrap.className='empty';
  wrap.setAttribute('role','status');

  const title=document.createElement('h3');
  title.textContent='Unable to load '+label;

  const text=document.createElement('p');
  text.textContent='Check your connection and try again.';

  const button=document.createElement('button');
  button.type='button';
  button.className='btn bp';
  button.textContent='Retry';

  button.addEventListener('click',async()=>{
    button.disabled=true;
    try{await retry();}
    catch(err){
      console.warn('Retry failed:',err);
      button.disabled=false;
    }
  });

  wrap.append(title,text,button);
  container.replaceChildren(wrap);
}


;(()=>{
  const stable=new Set([
    'home','bookings','requests','favourites','offers','passes','account','wallet'
  ]);

  history.replaceState({...history.state,qfCustomerPage:'home'},'');

  window.addEventListener('popstate',event=>{
    let page=event.state?.qfCustomerPage;

    if(document.querySelector('.overlay.on,dialog[open]')){
      const active=document.querySelector('.page.on')?.id.slice(5)||'home';
      history.replaceState({...history.state,qfCustomerPage:active},'');
      return;
    }

    if(page==='booking'&&customerReady&&curW?.role&&
       _bookingDraftCategory===curW.role){
      goPage('booking',true);
      return;
    }

    if(!stable.has(page)||(page!=='home'&&!customerReady)){
      page='home';
    }

    history.replaceState({...history.state,qfCustomerPage:page},'');
    goPage(page,true);
  });
})();


function qfExpiredRequestHtml(open){
  if(!qfExpiredRequests.length) return '';

  return '<details class="qf-expired-requests" '+(open?'open':'')+'>'+
    '<summary>Expired requests ('+qfExpiredRequests.length+')</summary>'+
    qfExpiredRequests.map(r=>
      '<article class="qf-expired-card"><strong>'+
      escHtml(r.category||'Service')+
      '</strong><span>Expired</span><p>'+
      escHtml(r.description_original||'')+'</p><small>'+
      escHtml([r.scheduled_date?fmtDate(r.scheduled_date):'',
      r.scheduled_time?fmt12(r.scheduled_time):''].filter(Boolean).join(' | '))+
      ' - Start a new request from Home.</small></article>'
    ).join('')+'</details>';
}


function qfSyncBookingShift(emergency){
  const time=document.getElementById('bkTime');
  const previousTime=time.value;
  const notice=document.getElementById('bkNotice');

  syncBkDate(emergency);

  document.getElementById('bkTimeGrp').style.display=
    emergency?'none':'';

  if(emergency){
    time.value='';

    notice.textContent=EROLES.includes(curW?.role)
      ?''
      :'This category is unavailable during emergency hours. Choose a 24/7 service, or return during daytime.';

  }else{
    buildSlots();

    if([...time.options].some(o=>o.value===previousTime)){
      time.value=previousTime;
    }

    onTimeChange();
  }

  if(!document.getElementById('bkBtn').disabled){
    setBkBtn(emergency);
  }
}


let qfDemoQRLibrary=null;

function qfDemoQR(id,amount,purpose,size=150){
  const container=document.getElementById(id);

  const token=document.createElement('div');
  const total=document.createElement('div');
  const note=document.createElement('div');

  total.className='qramt';
  total.textContent=String(amount);

  note.className='qrnote';
  note.textContent='Simulation only - do not scan or send money.';

  container.replaceChildren(token,total,note);

  const render=()=>{
    if(!token.isConnected) return;

    try{
      new QRCode(token,{
        text:'QuickFix simulated payment. '+purpose+'. No money is payable.',
        width:size,
        height:size,
        colorDark:'#1a1a1a',
        colorLight:'#fff',
        correctLevel:QRCode.CorrectLevel.M
      });

    }catch(e){
      token.textContent='SIMULATED PAYMENT';
    }
  };

  if(typeof QRCode!=='undefined'){
    render();
    return;
  }

  token.textContent='SIMULATED PAYMENT';

  if(!qfDemoQRLibrary){
    qfDemoQRLibrary=new Promise((resolve,reject)=>{
      const script=document.createElement('script');

      script.src='https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
      script.crossOrigin='anonymous';
      script.onload=resolve;

      script.onerror=()=>{
        script.remove();
        reject(Error('QR unavailable'));
      };

      document.head.appendChild(script);

    }).catch(()=>{
      qfDemoQRLibrary=null;
    });
  }

  qfDemoQRLibrary.then(()=>{
    if(token.isConnected&&typeof QRCode!=='undefined'){
      token.textContent='';
      render();
    }
  });
}

// Shared Supabase favourites; no localStorage or client-supplied owner/worker identity.
let qfFavouriteRun=0, qfFavouriteBusy=false;
let qfFavouritePulse=null;

function qfBookingHeart(bookingId){
  return [...document.querySelectorAll('#bkList .qf-favourite-heart')]
    .find(b=>b.dataset.qfFavouriteId===String(bookingId));
}

function qfApplyFavouritePulse(){
  const pulse=qfFavouritePulse;

  if(!pulse)return;

  if(Date.now()>pulse.until||
     CURRENT_SESSION?.user?.id!==pulse.uid||
     !isActivePage('bookings')||
     qfBookingDetailId!==pulse.id){
    qfFavouritePulse=null;
    return;
  }

  const heart=qfBookingHeart(pulse.id);

  if(!heart||
     heart.disabled||
     heart.getAttribute('aria-pressed')!=='true')return;

  qfFavouritePulse=null;

  heart.classList.add('qf-heart-pop');

  setTimeout(
    ()=>heart.classList.remove('qf-heart-pop'),
    650
  );
}
async function qfFetchFavourites(uid){
  const result=await sb.rpc('qf_list_favourites');
  if(result.error)throw result.error;
  if(CURRENT_SESSION?.user?.id!==uid)throw Error('Session changed.');
  return Array.isArray(result.data)?result.data:[];
}
function qfFavouriteHeart(id,saved,disabled=false){
  const label=saved?'Remove from favourites':'Add to favourites';
  return `<button type="button" class="qf-favourite-heart" data-qf-favourite-id="${escHtml(String(id))}" aria-label="${label}" title="${label}" aria-pressed="${saved}" ${disabled?'disabled':''} onclick="event.stopPropagation();qfSetFavourite(${escHtml(JSON.stringify(String(id)))},${!saved})"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg></button>`;
}
async function qfRenderFavourites(){
  if(!customerReady||!CURRENT_SESSION?.user||!isActivePage('favourites'))return;
  const uid=CURRENT_SESSION.user.id, run=++qfFavouriteRun;
  const target=document.getElementById('qfFavouriteList');
  target.textContent='Loading favourites...';
  try{
    const rows=await qfFetchFavourites(uid);
    if(run!==qfFavouriteRun||CURRENT_SESSION?.user?.id!==uid||!isActivePage('favourites'))return;
    target.innerHTML=rows.length?rows.map(row=>`<article class="qf-favourite-card"><div><h3>${escHtml(row.worker_name||'Professional')}</h3><p>${escHtml(row.category||'Service')}${Number(row.rating)>0?' · Rating '+escHtml(Number(row.rating).toFixed(1))+' / 5':''}${Number(row.jobs_completed)>0?' · '+escHtml(String(row.jobs_completed))+' completed jobs':''}</p></div><div class="qf-favourite-card-actions"><button type="button" class="btn bp" onclick="qfRebookProfessional(${escHtml(JSON.stringify(String(row.booking_id)))})">Book Professional</button>${qfFavouriteHeart(row.booking_id,true)}</div></article>`).join(''):`<div class="empty"><h3>No favourites yet</h3><p>Tap the heart in a completed booking to save your professional.</p><button type="button" class="btn bp" onclick="goPage('bookings')">My Bookings</button></div>`;
  }catch(error){
    if(run===qfFavouriteRun&&CURRENT_SESSION?.user?.id===uid&&isActivePage('favourites')){
      target.innerHTML='<div class="empty"><p>Unable to load favourites.</p><button type="button" class="btn bo" onclick="qfRenderFavourites()">Retry</button></div>';
    }
  }
}
async function qfSetFavourite(bookingId,saved){
  if(qfFavouriteBusy||!requireCustomer())return;
  const uid=CURRENT_SESSION.user.id; qfFavouriteBusy=true;
  const buttons=[...document.querySelectorAll('.qf-favourite-heart:not(:disabled)')];
  const focused=document.activeElement;
  const restoreHeart=buttons.includes(focused)&&
    focused.dataset.qfFavouriteId===String(bookingId);

  buttons.forEach(b=>b.disabled=true);
  try{
    const result=await sb.rpc('qf_set_favourite',{p_booking_id:String(bookingId),p_saved:saved});
    if(result.error)throw result.error;
    if(CURRENT_SESSION?.user?.id!==uid)return;
    if(isActivePage('favourites'))await qfRenderFavourites();
    if(isActivePage('bookings')){
      if(saved&&qfBookingDetailId===String(bookingId)){
        qfFavouritePulse={
          id:String(bookingId),
          uid,
          until:Date.now()+5000
        };
      }

      await renderBookings();
    }

    if(CURRENT_SESSION?.user?.id!==uid)return;
    showToast(saved?'Added to favourites.':'Removed from favourites.');
  }catch(error){
    if(CURRENT_SESSION?.user?.id===uid)showToast('Unable to update favourites. Please try again.');
  }finally{
    qfFavouriteBusy=false;
    buttons.forEach(b=>{
      if(b.isConnected)b.disabled=false;
    });

    if(restoreHeart&&
       CURRENT_SESSION?.user?.id===uid&&
       isActivePage('bookings')&&
       qfBookingDetailId===String(bookingId)&&
       (document.activeElement===document.body||
        document.activeElement===focused)){

      const heart=qfBookingHeart(bookingId);

      if(heart&&!heart.disabled){
        heart.focus({preventScroll:true});
      }
    }
  }
}
window.addEventListener('focus',()=>{
  if(isActivePage('favourites'))void qfRenderFavourites();
  if(isActivePage('bookings')&&qfBookingDetailId!==null)void renderBookings();
});

function qfPayQR(d,amount,done){
  if(!(amount>0)) return done();
  d.querySelector('.qffp-body').innerHTML='<h2>Pay with Google Pay</h2><div class="qrwrap qf-pay-qr"><div id="qffpQr"></div></div><p class="qffp-note" id="qffpWait"></p><div class="qffp-acts"><button type="button" class="btn bo">Cancel payment</button></div>';
  d.querySelector('button').onclick=()=>d.close();
  qfDemoQR('qffpQr',amount+'rs','Service Booking');
  const wait=d.querySelector('#qffpWait');
  let left=10;
  wait.textContent='Confirming payment in '+left+'s';
  const timer=setInterval(()=>{
    wait.textContent='Confirming payment in '+(--left)+'s';
    if(left>0) return;
    clearInterval(timer);
    done();
  },1000);
  d.addEventListener('close',()=>clearInterval(timer));
}

function qfAwaitingPay(b){
  return b.status==='Arrived'&&b.payment_method==='gpay'&&!b.pass_used&&b.pass_id==null&&b.workload_revision?.state!=='pending'&&Number(b.price)>0&&!b.qf_paid_at;
}

async function qfPayBooking(id){
  const uid=CURRENT_SESSION?.user?.id;
  if(!uid||qfWorkloadActions.has(id)) return;
  qfWorkloadActions.add(id);
  try{
    const {data:b,error}=await sb.from('bookings').select('price').eq('id',id).eq('user_id',uid).single();
    if(error) throw error;
    const d=document.createElement('dialog');
    d.className='qffp';
    d.innerHTML='<div class="qffp-body"></div>';
    const paid=await new Promise(resolve=>{
      let ok=false;
      d.addEventListener('close',()=>{d.remove();resolve(ok);});
      document.body.appendChild(d);
      d.showModal();
      qfPayQR(d,Number(b.price),()=>{ok=true;d.close();});
    });
    if(!paid||CURRENT_SESSION?.user?.id!==uid) return;
    const {error:payError}=await sb.rpc('qf_pay_booking',{p_booking_id:id});
    if(payError) throw payError;
    showToast('Payment successful. Completion OTP is ready.');
    await renderBookings();
  }catch(e){showToast(e.message||'Unable to complete payment.');}
  finally{qfWorkloadActions.delete(id);}
}

function qfFinalPriceDialog(b,r,approve){
  return new Promise(resolve=>{
    const d=document.createElement('dialog');
    const row=(label,value,cls)=>'<div class="qffp-row'+(cls||'')+'"><span>'+label+'</span><span>'+value+'</span></div>';
    d.className='qffp';
    d.innerHTML='<div class="qffp-body"><h2>Price Adjustment</h2><p class="qffp-note">'+escHtml(r.reason)+'</p>'+
      qfFpRows(r,'qffp-row',false,b.is_emergency)+row('Earlier estimate','\u20b9'+Number(r.old_price))+row('Net payable','\u20b9'+Number(r.new_price),' total')+
      row('Payment',b.payment_method==='gpay'?'GPay (pay after work)':'Cash')+
      '<div data-ok><div class="qffp-acts"><button type="button" class="btn bo" data-close>Close</button><button type="button" class="btn bp" data-approve>Approve</button></div><button type="button" class="qffp-link" data-open>Too expensive? Cancel service</button></div>'+
      '<div class="qffp-cancel" data-no><p class="qffp-note">Declining the increased quotation cancels the booking. '+(Number(b.qf_pricing_version)===2?'No visiting fee applies.':'Historical booking compensation rules may apply.')+' Suspicious cases may be reviewed by QuickFix.</p><label for="qffpReason">Why are you cancelling?</label><textarea id="qffpReason" maxlength="500" placeholder="For example: the price is higher than I expected"></textarea><div class="qffp-acts"><button type="button" class="btn bo" data-close>Keep booking</button><button type="button" class="btn bd" data-cancel disabled>Cancel service</button></div></div></div>';
    const q=s=>d.querySelector(s);
    let result=null;
    const mode=ok=>{q('[data-ok]').hidden=!ok;q('[data-no]').hidden=ok;if(!ok)q('textarea').focus();};
    d.addEventListener('close',()=>{d.remove();resolve(result);});
    d.querySelectorAll('[data-close]').forEach(x=>x.onclick=()=>d.close());
    q('[data-approve]').onclick=()=>{result={approve:true};d.close();};
    q('[data-open]').onclick=()=>mode(false);
    q('textarea').oninput=e=>{q('[data-cancel]').disabled=e.target.value.trim().length<5;};
    q('[data-cancel]').onclick=()=>{const reason=q('textarea').value.trim();if(reason.length<5)return;result={approve:false,reason};d.close();};
    document.body.appendChild(d);
    d.showModal();
    mode(approve);
  });
}
async function qfSaveCancelReason(id,uid,reason){
  try{
    const {data,error}=await sb.from('bookings').select('worker_id').eq('id',id).eq('user_id',uid).single();
    if(error) return false;
    const saved=await sb.from('disputes').insert({booking_id:id,user_id:uid,worker_id:data.worker_id,reason:'overcharge',description:'Cancelled after final price: '+reason});
    return !saved.error;
  }catch(e){return false;}
}

/* fb-1: initial and final cost breakdown */
function qfFpRows(r,c,finalOnly=false,emergency=false){
  if(!r || !r.breakdown) return '';
  const money=v=>(v<0?'-':'')+'&#8377;'+Math.abs(v);
  const row=(label,v)=>'<div class="'+c+(/^(Platform fee|Convenience fee)$/.test(label)?' qf-quote-fee':'')+'"><span>'+label+'</span><span>'+money(v)+'</span></div>';
  const head=(label,v)=>'<div class="qf-quote-heading"><strong>'+label+'</strong><strong>'+money(v)+'</strong></div>';
  const list=p=>[['Labour',Number(p.labour||0)],['Parts &amp; material',Number(p.parts||0)+Number(p.material||0)],['Other',Number(p.other||0)]]
    .map(x=>row(x[0],x[1])).join('');
  let h='';
  const q=r.quote_breakdown;
  if(q&&!finalOnly){
    const off=Number(r.quote_discount)||0;
    const fees=Number(r.old_price)-(Object.values(q).reduce((t,v)=>t+Number(v),0)-off);
    const amount=Object.values(q).reduce((t,v)=>t+Number(v),0)-off;
    h+=head('Initial quotation',amount)+'<div class="qf-quote-items">'+list(q)+(off?row('Negotiation discount',-off):'')+'</div>';
    if(Number(r.pricing_version)===2&&Number.isSafeInteger(amount)&&amount>0&&amount<=100000){
      const p=qfPricingV2(amount,Boolean(emergency));
      h+=row('Platform fee',p.platformFee)+row('Convenience fee',p.convenienceFee);
      if(fees!==p.base-amount)h+=row('Other fees / discounts',fees-(p.base-amount));
    }else if(fees)h+=row('Fees and discounts',fees);
  }
  if(Number(r.pricing_version)===2){
    const adjustments=Number(r.new_price)-Number(r.new_base);

    return h+head(finalOnly?'Quotation':'Revised quotation',Number(r.new_earning))+'<div class="qf-quote-items">'+list(r.breakdown)+'</div>'+
      row('Platform fee',Number(r.platform_fee))+
      row('Convenience fee',Number(r.convenience_fee))+
      (adjustments?row('Other fees / discounts',adjustments):'');
  }

  const surcharge=Number(r.new_price)-Number(r.extra);
  return h+head('Final work charges',Number(r.extra))+'<div class="qf-quote-items">'+list(r.breakdown)+'</div>'+(surcharge?row('Fees and discounts',surcharge):'');
}

/* QuickFix Phase 7 - Loyalty balance in existing Quick Wallet */
async function qfLoadLoyaltyWallet(){
  const panel=document.getElementById('qfLoyaltyWallet');
  const userId=CURRENT_SESSION?.user?.id;

  if(!panel||!userId)return;

  panel.replaceChildren();

  const title=document.createElement('strong');
  title.textContent='Loyalty Rewards';

  const status=document.createElement('p');
  status.setAttribute('role','status');
  status.textContent='Loading loyalty balance...';

  panel.append(title,status);

  try{
    const {data,error}=await sb.rpc('qf_loyalty_status');

    if(error)throw error;
    if(data?.success!==true)throw new Error('Loyalty balance unavailable.');

    if(CURRENT_SESSION?.user?.id!==userId)return;

    const money=value=>'\u20B9'+Number(value||0).toLocaleString('en-IN');

    const addRow=(label,value)=>{
      const row=document.createElement('div');
      row.className='qf-static-padding';

      const heading=document.createElement('div');
      heading.className='qf-static-font-size-font-weight-4';
      heading.textContent=label;

      const amount=document.createElement('div');
      amount.className='qf-static-font-size-font-weight-5';
      amount.textContent=value;

      row.append(heading,amount);
      panel.append(row);
    };

    status.remove();

    addRow('Available loyalty balance',money(data.available));
    addRow('Lifetime loyalty rewards',money(data.total_earned));
    addRow('Loyalty discounts used',money(data.total_used));
    addRow('Reserved for active bookings',money(data.reserved));

    const milestone=document.createElement('p');
    milestone.textContent=Number(data.bookings_remaining)+
      ' more completed booking(s) to unlock '+
      money(data.next_reward)+
      ' at '+Number(data.next_milestone)+' completed bookings.';

    const progress=document.createElement('progress');
    progress.max=Math.max(1,Number(data.next_milestone)||1);
    progress.value=Math.min(
      progress.max,
      Math.max(0,Number(data.completed_bookings)||0)
    );
    progress.setAttribute('aria-label','Progress toward next loyalty reward');

    const note=document.createElement('p');
    note.className='qf-static-font-size-color-16';
    note.textContent='Loyalty discounts automatically apply to eligible cash or GPay quotations. Unused rewards remain available for future bookings. Loyalty discounts apply against eligible QuickFix fees.';

    panel.append(progress,milestone,note);

  }catch(e){

    if(CURRENT_SESSION?.user?.id!==userId)return;

    status.textContent=e.message||'Could not load loyalty rewards. Reopen Quick Wallet to retry.';

  }
}


/* qf-balanced-booking-tabs-21 */
(function(){
    const bar=document.querySelector('#page-bookings .bktabs');
    if(!bar)return;

    function updateIndicator(){
        const active=bar.querySelector('.tab.on');
        if(!active||!bar.clientWidth)return;

        bar.style.setProperty(
            '--qf-booking-indicator-x',
            active.offsetLeft+'px'
        );

        bar.style.setProperty(
            '--qf-booking-indicator-width',
            active.offsetWidth+'px'
        );
    }

    const observer=new MutationObserver(updateIndicator);

    observer.observe(bar,{
        subtree:true,
        attributes:true,
        attributeFilter:['class']
    });

    if(typeof ResizeObserver==='function'){
        const resize=new ResizeObserver(updateIndicator);
        resize.observe(bar);
        bar.querySelectorAll('.tab').forEach(tab=>resize.observe(tab));
    }

    window.addEventListener('resize',updateIndicator);
    updateIndicator();
})();

function qfOpenServiceMedia(button){
    const template=button.nextElementSibling;
    if(!template||template.tagName!=='TEMPLATE')return;
    const dialog=document.createElement('dialog');
    dialog.className='qfp-dialog';
    dialog.setAttribute('aria-label','Service Media');
    dialog.style.cssText='width:min(92vw,520px);max-height:85dvh;overflow:auto;padding:16px;border:1px solid var(--border);border-radius:14px;background:var(--bg);color:var(--text)';
    const head=document.createElement('div');
    head.style.cssText='display:flex;align-items:center;justify-content:space-between;margin-bottom:16px';
    const title=document.createElement('strong');
    title.textContent='Service Media';
    const close=document.createElement('button');
    close.type='button';
    close.className='btn bo';
    close.textContent='Close';
    close.onclick=()=>dialog.close();
    title.style.cssText='font-size:1.15rem;font-weight:700';
    head.style.cssText='margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid var(--border)';
    const subtitle=document.createElement('div');
    subtitle.textContent='Photos and videos of your service';
    subtitle.style.cssText='font-size:.8rem;color:var(--text2);margin-top:5px';
    head.append(title,subtitle);
    close.style.cssText='width:100%;min-height:42px;margin-top:16px;display:flex;align-items:center;justify-content:center';
    dialog.append(head,template.content.cloneNode(true),close);
    dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
    dialog.onclose=()=>{
        dialog.querySelectorAll('video').forEach(v=>v.pause());
        dialog.remove();
        button.focus();
    };
    document.body.append(dialog);
    dialog.showModal();
}
