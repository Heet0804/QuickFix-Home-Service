/* ===== QuickFix Admin Script — extracted from admin.html (Phase 5.2) ===== */

/* sb now comes from js/common/supabase.js, loaded before this file. */

let _allCampaigns = [];
let _allPasses = [];
let _allReviews = [];
let _allWorkerBans = [];
let _editingId = null;

const ADMIN_ICON_PATHS = {
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',

  ticket:'<path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM13 5v3m0 3v2m0 3v3"/>',

  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',

  ban:'<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',

  alert:'<path d="M12 3 2 21h20L12 3zM12 9v4m0 4h.01"/>',

  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',

  tool:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-7 7a2.1 2.1 0 0 1-3-3l7-7a6 6 0 0 1 7.9-7.9z"/>',

  chart:'<path d="M3 3v18h18M8 16v-4M13 16V7M18 16V4"/>',

  document:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',

  photo:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m3 17 5-5 4 4 4-5 5 6"/>',

  coin:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/>',

  flame:'<path d="M12 22c-4 0-7-3-7-7 0-3 2-6 4-8 0 3 2 4 2 4-1-4 2-7 4-9 0 4 4 7 4 13 0 4-3 7-7 7z"/>',

  payment:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',

  check:'<path d="m5 12 4 4L19 6"/>',

  close:'<path d="m6 6 12 12M18 6 6 18"/>',

  pin:'<path d="m9 3 6 0-1 6 4 4H6l4-4-1-6zM12 13v8"/>',

  repeat:'<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/>',

  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',

  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',

  activity:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',

  bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',

  status:'<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',

  arrow:'<path d="M19 12H5m7-7-7 7 7 7"/>',

  logout:'<path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5M15 17l5-5-5-5m5 5H9"/>'
};

function adminIcon(name,filled=false){
  const path=ADMIN_ICON_PATHS[name];

  if(!path)return '';

  return `<svg class="ui-icon${filled?' filled':''}"
    viewBox="0 0 24 24"
    aria-hidden="true">${path}</svg>`;
}

function adminRatingStars(value){
  const rating=Math.max(
    0,
    Math.min(5,Math.round(Number(value)||0))
  );

  return `<span class="rating-icons"
    aria-label="${rating} out of 5 stars">
    ${Array.from(
      {length:5},
      (_,i)=>adminIcon('star',i<rating)
    ).join('')}
  </span>`;
}

function tickAdminClock(){
  const el=document.getElementById('istTime');

  if(!el)return;

  const d=getIST();

  const h=d.getHours();
  const m=d.getMinutes();
  const s=d.getSeconds();

  el.textContent=
    `${String(h%12||12).padStart(2,'0')}:`+
    `${String(m).padStart(2,'0')}:`+
    `${String(s).padStart(2,'0')} `+
    `${h<12?'AM':'PM'}`;
}

/* ── AUTH GATE ─────────────────────────────────────────────── */
/* Phase 5.9 hotfix: calling getSession() the instant this script runs
   could race the Supabase client's own session rehydration on a hard
   refresh — getSession() resolved with the persisted session from
   localStorage a moment before that session's auth header was actually
   attached to outgoing REST calls. The very next request (the `admins`
   SELECT in checkAdminRole, gated by "email = auth.email()" under RLS)
   then ran as anonymous, matched 0 rows, and got treated as "not an
   admin" — signing a valid admin out and triggering the 10s
   ADMIN_ACCESS_DENIED_RETRY_MS cooldown on every single refresh.
   onAuthStateChange's first event (INITIAL_SESSION) fires only once the
   client has fully finished rehydrating from storage, so gating
   checkAdminRole on that instead removes the race. */
let adminAppStarted=false;

sb.auth.onAuthStateChange((event,session)=>{
  if(event==='SIGNED_OUT'){
    document.getElementById('app').style.display='none';
    window.location.reload();
    return;
  }

  if(event!=='INITIAL_SESSION') return;

  if(!session?.user){ let t=0; try{ t=Number(sessionStorage.getItem("qf_admin_entry_v1")||0); sessionStorage.removeItem("qf_admin_entry_v1"); }catch(e){} if(!t||Date.now()-t>15000){ window.location.replace("/landing"); return; } showLoginForm();
    return;
  }

  setTimeout(
    ()=>checkAdminRole(session.user),
    0
  );
});

function showLoginForm(){
  document.getElementById('gateMfaForm').style.display='none';
  document.getElementById('gate').style.display = 'grid';
  document.getElementById('gateMsg').textContent = 'Sign in with an admin account.';
  document.getElementById('gateLoginForm').style.display = 'block';
}

let qfAdminMfaBusy=false;

function qfAdminShowMfa(message,allowVerification=true){
  document.getElementById('app').style.display='none';
  document.getElementById('gate').style.display='grid';
  document.getElementById('gateLoginForm').style.display='none';
  document.getElementById('gateMfaForm').style.display='block';
  document.getElementById('gateMsg').textContent=message;
  document.getElementById('gateMfaCode').value='';
  document.getElementById('gateMfaCode').disabled=!allowVerification;
  document.getElementById('gateMfaVerify').disabled=!allowVerification;
  document.getElementById('gateMfaErr').textContent='';
}

async function checkAdminRole(user){
  document.getElementById('app').style.display='none';

  const role=await qfResolveRole(user);

  if(role!=='admin'){
    if(role){
      window.location.replace(qfDashboardPath(role));
    }else{
      denyAccess();
    }
    return;
  }

  const {data:aal,error:aalError}=
    await sb.auth.mfa.getAuthenticatorAssuranceLevel();

  if(aalError){
    qfAdminShowMfa(
      'Could not verify authentication. Sign out and retry.',
      false
    );
    return;
  }

  if(aal?.currentLevel!=='aal2' || aal?.nextLevel!=='aal2'){
    qfAdminShowMfa(
      aal?.nextLevel==='aal2'
        ? 'Enter the code from your authenticator app.'
        : 'No verified authenticator. Contact the project owner.',
      aal?.nextLevel==='aal2'
    );
    return;
  }

  const {data:authorized,error:adminError}=
    await sb.rpc('is_admin');

  if(adminError || authorized!==true){
    qfAdminShowMfa(
      'Admin authorization failed. Sign out and retry.',
      false
    );
    return;
  }

  document.getElementById('gatePw').value='';
  document.getElementById('gateMfaCode').value='';

  const loginStatusDialog =
    document.getElementById('qfLoginStatusDialog');

  if(
    loginStatusDialog &&
    loginStatusDialog.open &&
    loginStatusDialog.dataset.state==='pending'
  ){
    await new Promise(resolve=>{
      qfLoginStatus('success',null,null,resolve);
    });
    qfLoginStatus('close');
  }

  document.getElementById('gateMfaForm').style.display='none';
  document.getElementById('gate').style.display='none';
  document.getElementById('app').style.display='block';

  if(!adminAppStarted){
    adminAppStarted=true;
    initAdminApp();
  }
}

async function qfAdminVerifyMFA(){
  if(qfAdminMfaBusy) return;

  const input=document.getElementById('gateMfaCode');
  const message=document.getElementById('gateMfaErr');
  const button=document.getElementById('gateMfaVerify');

  const code=input.value.trim();

  if(!/^\d{6}$/.test(code)){
    message.textContent='Enter a valid 6-digit code.';
    return;
  }

  qfAdminMfaBusy=true;
  button.disabled=true;
  message.textContent='';

  qfLoginStatus('pending','Verifying...','Please wait while we verify your authentication code.');

  try{
    const {data:factors,error:listError}=
      await sb.auth.mfa.listFactors();

    if(listError) throw listError;

    const factor=factors.totp.find(f=>f.status==='verified');

    if(!factor){
      qfAdminShowMfa('No verified authenticator.',false);
      return;
    }

    const {error:verifyError}=
      await sb.auth.mfa.challengeAndVerify({
        factorId:factor.id,
        code
      });

    if(verifyError){
      message.textContent='Invalid or expired code. Try again.';
      return;
    }

    const {data,error}=await sb.auth.getUser();

    if(error || !data.user){
      throw new Error('Session verification failed.');
    }

    await checkAdminRole(data.user);

  }catch(error){
    message.textContent='Verification failed. Please retry.';
  }finally{
    qfLoginStatus('dismissPending');

    input.value='';
    qfAdminMfaBusy=false;
    button.disabled=input.disabled;
  }
}

function denyAccess(){
  document.getElementById('gateMfaForm').style.display='none';
  document.getElementById('app').style.display='none';
  document.getElementById('gate').style.display = 'grid';
  document.getElementById('gateLoginForm').style.display = 'none';
  document.getElementById('gateErr').textContent = '';
  document.getElementById('gateMsg').textContent = 'Access Denied — this account is not an authorized admin.';
  /* Phase 5.6.1: was a hardcoded 10000 — now CONSTANTS.ADMIN_ACCESS_DENIED_RETRY_MS */
  setTimeout(()=>{
    document.getElementById('gateMsg').textContent = 'Sign in with an admin account.';
    document.getElementById('gateLoginForm').style.display = 'block';
  }, CONSTANTS.ADMIN_ACCESS_DENIED_RETRY_MS);
}

let qfAdminLoginBusy=false;

async function adminLogin(){
  if(qfAdminLoginBusy) return;

  qfAdminLoginBusy=true;

  const btn=document.querySelector(
    '#gateLoginForm button[type="submit"]'
  );

  if(btn) btn.disabled=true;

  try{
    await qfAdminLoginImpl();
  }catch(error){
    console.error('Admin login:',error);
    document.getElementById('gateErr').textContent=
      'Sign-in failed. Please try again.';
  }finally{
    qfLoginStatus('dismissPending');

    qfAdminLoginBusy=false;
    if(btn) btn.disabled=false;
  }
}

async function qfAdminLoginImpl(){
  const email = document.getElementById('gateEmail').value.trim();
  const pw = document.getElementById('gatePw').value;
  const errEl = document.getElementById('gateErr');
  errEl.textContent = '';
  if(!email || !pw){
    errEl.textContent = 'Enter email and password.';
    return;
  }

  qfLoginStatus('pending');

  const {data, error} = await sb.auth.signInWithPassword({email, password:pw});
  if(error || !data?.user){ denyAccess(); return; }
  await checkAdminRole(data.user);

}

let qfLogoutInProgress=false;

async function adminLogout(){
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
  await sb.auth.signOut();
  window.location.reload();
}

/* ── SERVICES & PRICES ─────────────────────────────────────── */
let _svcRows = [], _settingRows = [];

function qfAdminSkeletonError(ids){
  for(const id of ids){
    const el=document.getElementById(id);

    if(!el?.querySelector('[data-qf-skeleton]')){
      continue;
    }

    const text='Unable to load data. Please try again.';

    if(el.tagName==='TBODY'){
      const n=el.closest('table')
        .querySelectorAll('thead th').length||1;

      el.innerHTML='<tr><td colspan="'+n+'">'
        +text+'</td></tr>';
    }else{
      el.textContent=text;
    }
  }
}

async function loadPricingAdmin(){
  const [c,s] = await Promise.all([
    sb.from('service_catalog').select('*').order('skill').order('service_name'),
    sb.from('app_settings').select('*').order('key')
  ]);
  if(c.error || s.error){ console.error('loadPricingAdmin:', c.error?.message || s.error?.message); qfAdminSkeletonError(['settingsBody','svcBody']); return; }
  _svcRows = c.data || [];
  _settingRows = (s.data || []).filter(r=>!['fee_pct','fee_min','fee_max','worker_share','visit_fee','worker_share_normal','worker_share_emergency','emergency_multiplier','size_small_mult','size_large_mult'].includes(r.key));
  renderPricingAdmin();
}

function renderPricingAdmin(){
  document.getElementById('settingsBody').innerHTML = _settingRows.map(r=>`
    <tr>
      <td>${escHtml(({worker_share_normal:'Legacy normal worker share',worker_share_emergency:'Legacy emergency worker share'})[r.key]||r.key)}</td>
      <td><input class="finput set-input" type="number" min="0" ${['worker_share_normal','worker_share_emergency'].includes(r.key)?'max="1" step="0.01"':'step="any"'} id="set_${escHtml(r.key)}" value="${Number(r.value)}"/></td>
      <td class="td-wrap">${escHtml(r.description || '')}</td>
      <td><button class="btn bo bs" onclick="saveSetting(${escHtml(JSON.stringify(String(r.key)))})">Save</button></td>
    </tr>`).join('');

  const q = (document.getElementById('svcSearch').value || '').trim().toLowerCase();
  const rows = _svcRows.filter(r => !q || (r.skill + ' ' + r.service_name).toLowerCase().includes(q));
  document.getElementById('svcBody').innerHTML = rows.map(r=>`
    <tr>
      <td>${escHtml(r.skill)}</td>
      <td>${escHtml(r.service_name)}</td>
      <td><input class="finput pr-input-price" type="number" min="0" id="sb_${escHtml(r.id)}" value="${escHtml(r.base_price)}"/></td>
      <td><input class="finput pr-input-price" type="number" min="0" id="se_${escHtml(r.id)}" value="${escHtml(r.extra_unit_price)}"/></td>
      <td><input class="finput pr-input-qty" type="number" min="1" id="sm_${escHtml(r.id)}" value="${escHtml(r.max_qty)}"/></td>
      <td><input type="checkbox" id="ss_${escHtml(r.id)}" ${r.allow_sizes ? 'checked' : ''}/></td>
      <td><input class="finput pr-input-desc" type="text" id="ds_${escHtml(r.id)}" value="${escHtml(r.small_desc || '')}"/></td>
      <td><input class="finput pr-input-desc" type="text" id="dd_${escHtml(r.id)}" value="${escHtml(r.std_desc || '')}"/></td>
      <td><input class="finput pr-input-desc" type="text" id="dl_${escHtml(r.id)}" value="${escHtml(r.large_desc || '')}"/></td>
      <td><input type="checkbox" id="sa_${escHtml(r.id)}" ${r.active ? 'checked' : ''}/></td>
      <td><button class="btn bo bs" onclick="saveService(${escHtml(JSON.stringify(r.id))})">Save</button></td>
    </tr>`).join('');
}

async function saveSetting(key){
  if(['fee_pct','fee_min','fee_max','worker_share','visit_fee','worker_share_normal','worker_share_emergency','emergency_multiplier','size_small_mult','size_large_mult'].includes(key)) return;
  const v = Number(document.getElementById('set_'+key).value || NaN);
  if(!Number.isFinite(v)||v<0){ alert('Enter a valid number.'); return; }
  if(['worker_share_normal','worker_share_emergency'].includes(key) && v > 1){ alert('This must be a fraction between 0 and 1 (e.g. 0.10).'); return; }
  const {error} = await sb.from('app_settings').update({value:v}).eq('key', key);
  if(error){ alert('Failed to save: ' + error.message); return; }
  alert('Saved. Customers see the new value on their next page load.');
  loadPricingAdmin();
}

async function saveService(id){
  const g = n => document.getElementById(n + '_' + id);
  const base = parseInt(g('sb').value), extra = parseInt(g('se').value) || 0, max = parseInt(g('sm').value) || 1;
  if(!(base >= 0) || extra < 0 || max < 1){ alert('Enter valid numbers.'); return; }
  const {error} = await sb.from('service_catalog')
    .update({base_price:base, extra_unit_price:extra, max_qty:max, allow_sizes:g('ss').checked, small_desc:g('ds').value.trim()||null, std_desc:g('dd').value.trim()||null, large_desc:g('dl').value.trim()||null, active:g('sa').checked, updated_at:new Date().toISOString()})
    .eq('id', id);
  if(error){ alert('Failed to save: ' + error.message); return; }
  alert('Saved. Customers see the new price on their next page load.');
  loadPricingAdmin();
}

/* ── APP INIT ──────────────────────────────────────────────── */
async function initAdminApp(){
  loadPricingAdmin().catch(()=>qfAdminSkeletonError(['settingsBody','svcBody']));
  try{
    await Promise.all([loadCampaigns(), loadPasses(), loadReviews(), loadBannedWorkers(), loadUsers(), loadWorkersFull(), loadDisputes()]);
  }catch(error){
    console.error('Admin initial load:',error);
    qfAdminSkeletonError(["campaignsBody", "passesBody", "reviewsBody", "bannedWorkersBody", "disputesBody", "usersBody", "workersBody", "analyticsBody", "analyticsOverview"]);
    return;
  }
  renderCampaignsTable();
  renderPassesTable();
  renderReviewsTable();
  renderBannedWorkersTable();
  renderUsersTable();
  renderWorkersTable();
  renderDisputesTable();
  renderAnalytics();

  const adminRefreshers={
    campaigns:[loadCampaigns,renderCampaignsTable],
    passes:[loadPasses,renderPassesTable],
    reviews:[loadReviews,renderReviewsTable],
    bans:[loadBannedWorkers,renderBannedWorkersTable],
    users:[loadUsers,renderUsersTable],
    workers:[loadWorkersFull,renderWorkersTable],
    disputes:[loadDisputes,renderDisputesTable]
  };

  const pendingSections=new Set();

  const runAdminRefresh=qfCoalesceRefresh(async()=>{

    const sections=[...pendingSections];

    pendingSections.clear();

    await Promise.all(
      sections
        .filter(key=>key!=='analytics')
        .map(key=>adminRefreshers[key][0]())
    );

    for(const key of sections){
      if(key==='analytics'){
        renderAnalytics();
      }else{
        await adminRefreshers[key][1]();
      }
    }

  },120,error=>
    console.warn('[QuickFix] Admin refresh:',error)
  );

  function queueAdminRefresh(...sections){
    sections.forEach(key=>pendingSections.add(key));

    runAdminRefresh();
  }

  setInterval(()=>{

    queueAdminRefresh(
      'campaigns',
      'passes',
      'reviews',
      'bans',
      'users',
      'workers',
      'analytics'
    );

  },CONSTANTS.ADMIN_DASHBOARD_POLL_INTERVAL_MS);

  /* Realtime: a new review should appear on the admin panel the moment
     it's submitted, not on the next 15s poll tick. INSERT is the only
     event that matters here — reviews are never edited/deleted by a
     customer after submission. */
  sb.channel('admin-reviews')
    .on(
      'postgres_changes',
      { event:'INSERT', schema:'public', table:'reviews' },
      ()=>queueAdminRefresh('reviews')
    )
    .subscribe();

  /* Realtime: users/workers tables can change from anywhere — a
     customer signing up, a worker completing a job (streak/bonus/
     stats), or a direct SQL reset/truncate done outside the app
     entirely. '*' (all events: INSERT/UPDATE/DELETE) keeps the Users
     and Workers tabs, and everything derived from workers.banned_until
     (Reviews tab's ban column, Banned Workers tab), in sync without
     needing a manual refresh. */
  sb.channel('admin-users')
    .on(
      'postgres_changes',
      { event:'*', schema:'public', table:'users' },
      ()=>queueAdminRefresh('users')
    )
    .subscribe();

  sb.channel('admin-workers')
    .on(
      'postgres_changes',
      { event:'*', schema:'public', table:'workers' },
      ()=>queueAdminRefresh('workers','reviews','bans')
    )
    .subscribe();

  sb.channel('admin-disputes')
    .on(
      'postgres_changes',
      { event:'*', schema:'public', table:'disputes' },
      ()=>queueAdminRefresh('disputes')
    )
    .subscribe();
}

/* ── DISPUTES ─────────────────────────────────────────────── */
let _allDisputes = [];
const DISPUTE_REASON_LABELS = {
  poor_quality:'Poor quality of work', incomplete:'Job left incomplete',
  damage:'Property damage', overcharge:'Overcharged',
  behavior:'Professional behavior', other:'Other'
};

async function loadDisputes(){
  const {data, error} = await sb.from('disputes').select('*').order('created_at',{ascending:false});
  if(error){ console.error('loadDisputes:', error.message); _allDisputes = []; return; }
  _allDisputes = data || [];
}

async function renderDisputesTable(){
  const body = document.getElementById('disputesBody');
  const empty = document.getElementById('disputesEmpty');
  if(!_allDisputes.length){ body.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display = 'none';

  const userIds = [...new Set(_allDisputes.map(d=>d.user_id).filter(Boolean))];
  const workerIds = [...new Set(_allDisputes.map(d=>d.worker_id).filter(Boolean))];
  const [{data:userRows}, {data:workerRows}] = await Promise.all([
    sb.from('users').select('id,name').in('id', userIds.length?userIds:['00000000-0000-0000-0000-000000000000']),
    sb.from('workers').select('id,name').in('id', workerIds.length?workerIds:['00000000-0000-0000-0000-000000000000'])
  ]);
  const userById={}; (userRows||[]).forEach(u=>{ userById[u.id]=u.name; });
  const workerById={}; (workerRows||[]).forEach(w=>{ workerById[w.id]=w.name; });

  body.innerHTML = _allDisputes.map(d=>{
    const statusBadgeCls = d.status==='open' ? 'badge-inactive' : d.status==='resolved' ? 'badge-active' : 'badge-rejected';
    const status = escHtml(String(d.status).toUpperCase());
    const disputeId = escHtml(d.id);
    const disabled = _disputePending.has(String(d.id)) ? ' disabled' : '';

    const actions = d.status==='open'
      ? `<div class="actionrow">
          <button type="button" class="btn bt" data-dispute-id="${disputeId}" onclick="resolveDispute(this.dataset.disputeId,'resolved')"${disabled}>Resolve</button>
          <button type="button" class="btn bd" data-dispute-id="${disputeId}" onclick="resolveDispute(this.dataset.disputeId,'dismissed')"${disabled}>Dismiss</button>
         </div>`
      : `<span class="badge ${statusBadgeCls}">${status}</span>`;

    return `
    <tr>
      <td>${escHtml(userById[d.user_id] || '—')}</td>
      <td>${escHtml(workerById[d.worker_id] || '—')}</td>
      <td>${escHtml(DISPUTE_REASON_LABELS[d.reason] || d.reason)}</td>
      <td class="td-wrap td-mw-260">${escHtml(d.description || '—')}</td>
      <td><span class="badge ${statusBadgeCls}">${status}</span></td>
      <td>${_fmtDate(d.created_at)}</td>
      <td>${actions}</td>
    </tr>`;
  }).join('');
}

const _disputePending = new Set();

async function resolveDispute(disputeId, newStatus){
  const id = String(disputeId);

  if(!['resolved','dismissed'].includes(newStatus) ||
     _disputePending.has(id)) return;

  const isResolve = newStatus === 'resolved';
  const action = isResolve ? 'Resolve' : 'Dismiss';
  _disputePending.add(id);

  try{
    if(!(await showConfirm(
      action + ' this dispute?',
      {title:action + ' dispute',okText:action,danger:!isResolve}
    ))) return;

    document.querySelectorAll('[data-dispute-id]').forEach(btn=>{
      if(btn.dataset.disputeId===id) btn.disabled=true;
    });

    const {data,error} = await sb.from('disputes').update({
      status:newStatus,
      resolved_at:new Date().toISOString()
    }).eq('id',id).eq('status','open').select('id').maybeSingle();

    if(error) throw error;

    if(!data){
      await loadDisputes();
      await renderDisputesTable();
      await showAlert('This dispute is no longer open or could not be updated. Please refresh and try again.');
      return;
    }

    _renderVerifyResultIcon(isResolve);
    document.getElementById('verifyResultTitle').textContent =
      isResolve ? 'Dispute Resolved' : 'Dispute Dismissed';
    document.getElementById('verifyResultMsg').textContent =
      isResolve ? 'This dispute has been marked as resolved.' :
                  'This dispute has been dismissed.';
    qfPlaceAdminDetails();
  document.getElementById('workerVerifyResultModal').classList.add('on');

    await loadDisputes();
    await renderDisputesTable();
  }catch(error){
    console.error('resolveDispute:',error);
    await showAlert('Could not update the dispute. Please try again.');
  }finally{
    _disputePending.delete(id);
    document.querySelectorAll('[data-dispute-id]').forEach(btn=>{
      if(btn.dataset.disputeId===id) btn.disabled=false;
    });
  }
}

/* ── USERS TAB ─────────────────────────────────────────────── */
let _allUsers = [];
async function loadUsers(){
  const [usersResult, workersResult] = await Promise.all([
    sb.from('users')
      .select('*')
      .eq('role', 'user')
      .order('created_at', {ascending:false}),

    sb.from('workers')
      .select('id')
  ]);

  if(usersResult.error || workersResult.error){
    console.error(
      'loadUsers:',
      usersResult.error || workersResult.error
    );
    _allUsers = [];
    return;
  }

  const workerIds = new Set(
    (workersResult.data || []).map(w => w.id)
  );

  _allUsers = (usersResult.data || []).filter(
    u => !workerIds.has(u.id)
  );
}
function renderUsersTable(){
  const body = document.getElementById('usersBody');
  const empty = document.getElementById('usersEmpty');
  if(!_allUsers.length){ body.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display = 'none';
  body.innerHTML = _allUsers.map(u=>`
    <tr>
      <td>${escHtml(u.name || '—')}</td>
      <td>${escHtml(u.email || '—')}</td>
      <td>${escHtml(u.phone || '—')}</td>
      <td class="td-wrap td-mw-220">${escHtml(u.saved_address || '—')}</td>
      <td>${u.quickcoins_balance ?? 0} ${adminIcon('coin')}</td>
      <td>${u.total_completed_bookings ?? 0}</td>
      <td>${_fmtDate(u.created_at)}</td>
    </tr>`).join('');
}

/* ── WORKERS TAB ───────────────────────────────────────────── */
let _allWorkersFull = [];
async function loadWorkersFull(){
  /* workers table has no created_at column — order by name instead */
  const {data, error} = await sb.from('workers').select('*').order('name', {ascending:true});
  if(error){ console.error('loadWorkersFull:', error.message); _allWorkersFull = []; return; }
  _allWorkersFull = data || [];
}
/* Profile photos live in a public bucket (worker-photos) — the stored
   public URL just works. */
function openAdminImgView(url){
  if(!url){ alert('No image uploaded.'); return; }
  document.getElementById('adminImgViewSrc').src = url;
  qfPlaceAdminDetails();
  document.getElementById('adminImgViewModal').classList.add('on');
}

/* Government ID documents live in a PRIVATE bucket (worker-documents —
   see auth.js's Phase 6.6 comment on storage RLS). A stored public URL
   for a private bucket doesn't actually resolve, which is why it shows
   as a broken image. Generate a short-lived signed URL on demand
   instead, using the stored filename. */
async function openAdminDocView(documentName){
  if(!documentName){ alert('No document uploaded.'); return; }
  const {data, error} = await sb.storage.from('worker-documents').createSignedUrl(documentName, 300); /* 5 min */
  if(error || !data?.signedUrl){
    alert('Could not load document: '+(error?.message||'unknown error'));
    return;
  }
  document.getElementById('adminImgViewSrc').src = data.signedUrl;
  qfPlaceAdminDetails();
  document.getElementById('adminImgViewModal').classList.add('on');
}
function renderWorkersTable(){
  const body = document.getElementById('workersBody');
  const empty = document.getElementById('workersEmpty');
  if(!_allWorkersFull.length){ body.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display = 'none';

  const statusBadge = {
    pending:  'badge-inactive',
    approved: 'badge-active',
    rejected: 'badge-rejected'
  };

  body.innerHTML = _allWorkersFull.map(w=>{
    const status = w.verification_status || 'pending';
    const docBtn = w.document_name
      ? `<button class="btn bo bs" onclick="openAdminDocView(${escHtml(JSON.stringify(w.document_name))})">${adminIcon('document')} View</button>`
      : '—';
    const photoBtn = w.profile_photo_url
      ? `<button class="btn bo bs" onclick="openAdminImgView(${escHtml(JSON.stringify(w.profile_photo_url))})">${adminIcon('photo')} View</button>`
      : '—';
    return `
    <tr>
      <td>${escHtml(w.name || '—')}</td>
      <td>${escHtml(w.skill || '—')}</td>
      <td>${escHtml(w.phone || '—')}</td>
      <td>${escHtml(w.area || '—')}</td>
      <td>${escHtml(w.radius!=null ? w.radius+' km' : '—')}</td>
      <td>${Number(w.rating||0).toFixed(1)} ${adminIcon('star')}</td>
      <td>${adminIcon('flame')} ${w.positive_streak ?? 0}</td>
      <td>₹${Number(w.bonus_balance ?? 0).toLocaleString('en-IN')}</td>
      <td>${docBtn}</td>
      <td>${photoBtn}</td>
      <td><span class="badge ${escHtml(statusBadge[status]||'badge-inactive')}">${escHtml(status.toUpperCase())}</span></td>
      <td>
        ${status === 'approved'
          ? '—'
          : `<div class="verify-actions-row">
               <button class="verify-pill verify-pill-approve" onclick="setWorkerVerification(${escHtml(JSON.stringify(String(w.id)))},'approved')">${adminIcon('check')} Approve</button>
               <button class="verify-pill verify-pill-reject" onclick="setWorkerVerification(${escHtml(JSON.stringify(String(w.id)))},'rejected')">${adminIcon('close')} Reject</button>
             </div>`}
      </td>
    </tr>`;
  }).join('');
}

/* Renders the tick (approve) or cross (reject) SVG fresh into the
   result modal each time, so the draw animation replays — same
   principle as the ban tick/cross, but built inline here since the
   icon shape differs per action rather than being fixed per modal. */
function _renderVerifyResultIcon(isApprove){
  const wrap = document.querySelector('#workerVerifyResultModal .verify-result-wrap');
  if(!wrap) return;
  wrap.innerHTML = isApprove
    ? `<svg class="verify-result-svg verify-result-approve" viewBox="0 0 52 52">
         <circle class="verify-result-circle" cx="26" cy="26" r="24" fill="none"/>
         <path class="verify-result-mark" d="M14 27l7 7 16-16"/>
       </svg>`
    : `<svg class="verify-result-svg verify-result-reject" viewBox="0 0 52 52">
         <circle class="verify-result-circle" cx="26" cy="26" r="24" fill="none"/>
         <path class="verify-result-mark verify-result-mark-1" d="M17 17l18 18"/>
         <path class="verify-result-mark verify-result-mark-2" d="M35 17l-18 18"/>
       </svg>`;
}

async function setWorkerVerification(workerId, status){
  const {error} = await sb.from('workers').update({verification_status: status}).eq('id', workerId);
  if(error){ alert('Failed to update verification: '+error.message); return; }

  const isApprove = status === 'approved';
  _renderVerifyResultIcon(isApprove);
  document.getElementById('verifyResultTitle').textContent = isApprove ? 'Professional Approved' : 'Professional Rejected';
  document.getElementById('verifyResultMsg').textContent = isApprove
    ? 'This professional has been verified and approved.'
    : 'This professional has been marked as rejected.';
  qfPlaceAdminDetails();
  document.getElementById('workerVerifyResultModal').classList.add('on');

  await loadWorkersFull();
  renderWorkersTable();
}

function switchAdminTab(name){
  document.querySelectorAll('#app .qf-admin-detail.on').forEach(el=>el.classList.remove('on'));
  const titles = {
    campaigns:'Campaigns',
    passes:'User Passes',
    analytics:'Analytics',
    users:'Users',
    workers:'Professionals',
    banned:'Banned Professionals',
    emergency:'Emergency Monitoring',
    media:'Photos & Videos',
    leaves:'Leave Requests',
    reviews:'Reviews',
    disputes:'Disputes',
    jobwatch:'Job Watch',
    warranty:'Warranty Claims',
    pricing:'Services & Prices'
  };

  if(!Object.prototype.hasOwnProperty.call(titles,name)){
    return;
  }

  if(!document.getElementById('tab-'+name)){
    return;
  }

  const adminScroll = document.querySelector('#app > .wrap');
  if (adminScroll) adminScroll.scrollTop = 0;

  document.querySelectorAll('.admin-sidebar .tab')
    .forEach(t=>{
      const active = t.dataset.tab===name;

      t.classList.toggle('on',active);

      if(active){
        t.setAttribute('aria-current','page');
      }else{
        t.removeAttribute('aria-current');
      }
    });

  document.querySelectorAll('.tabpane')
    .forEach(p=>{
      p.classList.toggle('on',p.id==='tab-'+name);
    });

  const heading =
    document.getElementById('adminPageTitle');

  const campaignButton =
    document.getElementById('adminCreateCampaign');

  if(heading){
    heading.textContent=titles[name];
  }

  if(campaignButton){
    campaignButton.hidden=name!=='campaigns';
  }

  if(window.matchMedia('(max-width:900px)').matches){
    closeAdminNav();
  }

  if(name==='jobwatch') void qfPhase5JobWatch();
  if(name==='warranty'){
    qfMountWarranty('admin','',document.getElementById('tab-warranty'),'append');
  }
  if(name==='media') void qfLoadAdminMedia();

  if(name==='leaves') void qfLoadAdminLeaves();

  if(name==='emergency'){
    closeEmergencyReport();

    const dateInput =
      document.getElementById('emDate');

    if(!dateInput.value){
      dateInput.value=emDefaultDate();
    }

    loadEmergencyMonitoring();
  }
}

/* ── PHASE 18.23: EMERGENCY MONITORING ────────────────────── */

let _emRows = [];
let _emWorkerId = null;
let _emLoadRevision = 0;
let _emReportRevision = 0;

const EM_SHIFT_SECONDS = 43200;

function emDefaultDate(){
  const parts = new Intl.DateTimeFormat('en-GB',{
    timeZone:'Asia/Kolkata',
    year:'numeric',
    month:'2-digit',
    day:'2-digit',
    hour:'2-digit',
    minute:'2-digit',
    hourCycle:'h23'
  }).formatToParts(new Date());

  const p = Object.fromEntries(
    parts.map(x=>[x.type,x.value])
  );

  const date = new Date(
    Date.UTC(+p.year,+p.month-1,+p.day)
  );

  if(+p.hour*60 + +p.minute < 1230){
    date.setUTCDate(date.getUTCDate()-1);
  }

  return date.toISOString().slice(0,10);
}

function emDuration(seconds){
  if(seconds == null || !Number.isFinite(Number(seconds))){
    return '—';
  }

  const n = Math.max(0,Math.floor(Number(seconds)));

  return Math.floor(n/3600)+'h '+
    String(Math.floor(n%3600/60)).padStart(2,'0')+'m';
}

function emPercent(value){
  if(value == null) return '—';

  const n = Number(value);

  return Number.isFinite(n)
    ? n.toFixed(1)+'%'
    : '—';
}

function emTime(value){
  if(!value) return '—';

  return new Date(value).toLocaleString('en-IN',{
    timeZone:'Asia/Kolkata',
    day:'2-digit',
    month:'short',
    year:'numeric',
    hour:'2-digit',
    minute:'2-digit',
    second:'2-digit',
    hour12:true
  });
}

function emDateKey(value){
  const parts = new Intl.DateTimeFormat('en-GB',{
    timeZone:'Asia/Kolkata',
    year:'numeric',
    month:'2-digit',
    day:'2-digit'
  }).formatToParts(new Date(value));

  const p = Object.fromEntries(
    parts.map(x=>[x.type,x.value])
  );

  return `${p.year}-${p.month}-${p.day}`;
}

let _emDisciplinaryRecords = new Map();
let _emSelectedDisciplinaryShift = null;

function emStatus(row){
  if(row.status==='excluded') return 'excluded';
  if(row.status==='active') return 'active';

  if(
    row.status!=='completed' ||
    row.tracking_complete!==true ||
    row.availability_percentage==null
  ){
    return 'excluded';
  }

  const record = _emDisciplinaryRecords.get(row.id);

  if(record?.decision === 'confirmed'){
    return 'confirmed';
  }

  if(record?.decision === 'dismissed'){
    return 'dismissed';
  }

  return row.potential_violation===true
    ? 'review'
    : 'clear';
}

function emIsCompleted(status){
  return [
    'clear',
    'review',
    'confirmed',
    'dismissed'
  ].includes(status);
}

function emStatusLabel(status){
  return {
    clear:'Clear',
    review:'Pending Review',
    confirmed:'Confirmed',
    dismissed:'Dismissed',
    active:'In Progress',
    excluded:'Excluded'
  }[status] || 'Unknown';
}

function emBadge(status){
  return `<span class="em-status ${escHtml(status)}">
    ${emStatusLabel(status)}
  </span>`;
}

function emProgress(percent){
  if(percent==null || !Number.isFinite(Number(percent))){
    return '<span class="em-unknown" style="width:100%"></span>';
  }

  const n = Math.max(0,Math.min(100,Number(percent)));

  return `
    <span class="em-on" style="width:${n}%"></span>
    <span class="em-off" style="width:${100-n}%"></span>
  `;
}

async function emFetchAll(queryFactory){
  const rows = [];
  const size = 500;

  for(let offset=0;;offset+=size){
    const {data,error} = await queryFactory()
      .range(offset,offset+size-1);

    if(error) throw error;

    rows.push(...(data || []));

    if(!data || data.length<size) break;
  }

  return rows;
}

async function loadEmergencyMonitoring(){
  const revision = ++_emLoadRevision;
  const date = document.getElementById('emDate').value;

  if(!date) return;

  const body = document.getElementById('emWorkersBody');
  const empty = document.getElementById('emEmpty');

  _emRows = [];
  body.innerHTML = "<tr class=\"qf-sk-row\" data-qf-skeleton><td><span class=\"qf-sk-sr\" role=\"status\">Loading emergency shifts</span><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td></tr><tr class=\"qf-sk-row\" data-qf-skeleton aria-hidden=\"true\"><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td></tr><tr class=\"qf-sk-row\" data-qf-skeleton aria-hidden=\"true\"><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td><td><span class=\"qf-sk-line qf-sk-table-line\" aria-hidden=\"true\"></span></td></tr>";

  ['emTotal','emCompleted','emFlagged','emAverage']
    .forEach(id=>{
      document.getElementById(id).textContent='—';
    });

  document.getElementById('emOverallBar').innerHTML =
    emProgress(null);

  empty.style.display='block';
  empty.querySelector('.empty-title').textContent =
    'Loading emergency shifts...';

  empty.querySelector('.empty-sub').textContent='';

  try{
    const [shifts,workers] = await Promise.all([
      emFetchAll(()=>sb.from('emergency_shift_history')
        .select('*')
        .eq('shift_start',date+'T20:30:00+05:30')
        .order('worker_id')),

      emFetchAll(()=>sb.from('workers')
        .select('id,name,skill,area,emergency_available,verification_status,banned_until')
        .order('id'))
    ]);

    const disciplinaryRecords = await emFetchAll(
      ()=>sb.from('emergency_disciplinary_records')
        .select('*')
        .order('id')
    );

    if(revision!==_emLoadRevision) return;

    _emDisciplinaryRecords = new Map(
      disciplinaryRecords.map(r=>[r.shift_id,r])
    );

    let observationRows=[];
    try{
      observationRows=await emFetchAll(()=>sb.rpc('qf_admin_emergency_review_queue').eq('shift_start',date+'T20:30:00+05:30'));
    }catch(error){ /* Keep existing report usable; confirmation remains fail-closed. */ }
    if(revision!==_emLoadRevision) return;
    const observationMap=new Map(observationRows.map(r=>[r.shift_id,r]));
    const workerMap = new Map(
      workers.map(w=>[w.id,w])
    );

    _emRows = shifts.map(h=>({
      ...h,
      worker:workerMap.get(h.worker_id) || {},
      qfObservation:observationMap.get(h.id)||null
    }));

    document.getElementById('emShiftLabel').textContent =
      `${date} · 8:30 PM – next day 8:30 AM IST`;

    renderEmergencyOverview();

  }catch(error){
    if(revision!==_emLoadRevision) return;

    console.error('Emergency monitoring:',error);
    body.innerHTML='';

    empty.style.display='block';

    empty.querySelector('.empty-title').textContent =
      'Could not load emergency shifts';

    empty.querySelector('.empty-sub').textContent =
      'Please check your connection or admin permissions.';
  }
}

function renderEmergencyOverview(){
  const search = document.getElementById('emSearch')
    .value.trim().toLowerCase();

  const skill = document.getElementById('emSkill').value;
  const status = document.getElementById('emStatus').value;

  const completed = _emRows.filter(r=>
    emIsCompleted(emStatus(r))
  );

  const flagged = completed.filter(r=>
    r.qfObservation?.review_eligible===true
  );

  const totalOn = completed.reduce(
    (sum,r)=>sum+Number(r.available_seconds || 0),0
  );

  const average = completed.length
    ? totalOn/(completed.length*EM_SHIFT_SECONDS)*100
    : null;

  document.getElementById('emTotal').textContent =
    _emRows.length;

  document.getElementById('emCompleted').textContent =
    completed.length;

  document.getElementById('emFlagged').textContent =
    flagged.length;

  document.getElementById('emAverage').textContent =
    emPercent(average);

  document.getElementById('emOverallBar').innerHTML =
    emProgress(average);

  const filtered = _emRows.filter(r=>{
    const w = r.worker;

    return (!search ||
      (w.name || '').toLowerCase().includes(search))
      && (!skill ||
        (w.skill || '').trim().toLowerCase()===skill)
      && (!status || emStatus(r)===status);
  });

  const body = document.getElementById('emWorkersBody');
  const empty = document.getElementById('emEmpty');

  empty.style.display = filtered.length ? 'none' : 'block';

  empty.querySelector('.empty-title').textContent =
    'No tracked shifts match your filters';

  empty.querySelector('.empty-sub').textContent =
    'Try another date or adjust your filters.';

  body.innerHTML = filtered.map((r,i)=>{
    const w = r.worker;
    const state = emStatus(r);

    const valid =
      emIsCompleted(state);

    const pct = valid ? r.availability_percentage : null;

    const gps = r.last_reachability_status==='reachable'
      ? 'GPS reachable at last check'
      : r.last_reachability_status==='unreachable'
        ? 'GPS unreachable at last check'
        : 'No current GPS evidence';

    return `
      <tr>
        <td>${escHtml(w.name || 'Professional')}</td>
        <td>${escHtml(w.skill || '—')}</td>

        <td>
          ${pct == null ? '' : emPercent(pct)}
          <div class="em-progress">
            ${emProgress(pct)}
          </div>
        </td>

        <td>${emDuration(valid ? r.available_seconds : null)}</td>
        <td>${emDuration(valid ? r.unavailable_seconds : null)}</td>
        <td>
          ${state==='review'
            ? `<button type="button"
                       class="em-status review em-review-link"
                       data-em-row="${i}">
                 ${escHtml(qfAdminObservationLabel(r.qfObservation))}
               </button>`
            : emBadge(state)}
        </td>

        <td title="${escHtml(emTime(r.last_reachability_checked_at))}">
          ${gps}
        </td>

        <td>
          <button class="btn bo bs" data-em-row="${i}">
            View Report
          </button>
        </td>
      </tr>
    `;
  }).join('');

  body.querySelectorAll('[data-em-row]').forEach(button=>{
    button.addEventListener('click',()=>{
      const row = filtered[Number(button.dataset.emRow)];

      if(row) openEmergencyReport(row);
    });
  });
}

function closeEmergencyReport(){
  ++_emReportRevision;
  _emWorkerId = null;

  document.getElementById('emReport').hidden=true;
  document.getElementById('emOverview').hidden=false;
}

function openEmergencyReport(row){
  _emWorkerId = row.worker_id;

  document.getElementById('emOverview').hidden=true;
  document.getElementById('emReport').hidden=false;

  document.getElementById('emReportDate').value =
    emDateKey(row.shift_start);

  renderEmergencyReport(row);
}

async function changeEmergencyReportDate(){
  if(!_emWorkerId) return;

  const revision = ++_emReportRevision;
  const workerId = _emWorkerId;
  const date = document.getElementById('emReportDate').value;

  if(!date) return;

  clearEmergencyReportData();

  try{
    const {data,error} = await sb
      .from('emergency_shift_history')
      .select('*')
      .eq('worker_id',workerId)
      .eq('shift_start',date+'T20:30:00+05:30')
      .maybeSingle();

    if(revision!==_emReportRevision) return;
    if(error) throw error;

    if(!data){
      document.getElementById('emTimelineNote').textContent =
        'No emergency shift was recorded for this date.';

      return;
    }

    const worker = _emRows.find(
      r=>r.worker_id===workerId
    )?.worker || {};

    renderEmergencyReport({
      ...data,
      worker
    });

  }catch(error){
    if(revision!==_emReportRevision) return;

    console.error('Emergency report:',error);

    document.getElementById('emTimelineNote').textContent =
      'Unable to load the selected shift.';
  }
}

function clearEmergencyReportData(){
  _emSelectedDisciplinaryShift = null;

  const disciplinaryButton =
    document.getElementById('emDisciplinaryButton');

  if(disciplinaryButton){
    disciplinaryButton.disabled = true;
  }
  [
    'emReportOn',
    'emReportOff',
    'emReportPercent',
    'emReportViolation'
  ].forEach(id=>{
    document.getElementById(id).textContent='—';
  });

  document.getElementById('emReportShiftLabel').textContent='';

  document.getElementById('emTimeline').innerHTML =
    '<span class="em-unknown" style="width:100%"></span>';

  document.getElementById('emActivityBody').innerHTML='';

  document.getElementById('emHistoryChart').innerHTML='';

  document.getElementById('emTimelineNote').textContent =
    'Loading shift information...';
}

async function renderEmergencyReport(row){
  const revision = ++_emReportRevision;

  clearEmergencyReportData();

  _emSelectedDisciplinaryShift = row;

  const disciplinaryButton =
    document.getElementById('emDisciplinaryButton');

  if(disciplinaryButton){
    disciplinaryButton.disabled = false;
  }

  const w = row.worker || {};
  const status = emStatus(row);
  const valid = emIsCompleted(status);

  document.getElementById('emAvatar').textContent =
    (w.name || 'P').charAt(0).toUpperCase();

  document.getElementById('emWorkerName').textContent =
    w.name || 'Professional';

  document.getElementById('emWorkerInfo').textContent =
    [w.skill,w.area].filter(Boolean).join(' · ');

  document.getElementById('emWorkerBadge').innerHTML =
    emBadge(status);

  document.getElementById('emReportOn').textContent =
    emDuration(valid ? row.available_seconds : null);

  document.getElementById('emReportOff').textContent =
    emDuration(valid ? row.unavailable_seconds : null);

  document.getElementById('emReportPercent').textContent =
    emPercent(valid ? row.availability_percentage : null);

  document.getElementById('emReportViolation').textContent =
    valid
      ? status==='clear'
        ? 'No'
        : status==='review' ? qfAdminObservationLabel(row.qfObservation) : emStatusLabel(status)
      : '—';

  document.getElementById('emReportShiftLabel').textContent =
    `${emTime(row.shift_start)} – ${emTime(row.shift_end)}`;

  try{
    const [events,historyResult] = await Promise.all([
      emFetchAll(()=>sb.from('emergency_activity_logs')
        .select('id,event_type,event_source,event_time')
        .eq('shift_id',row.id)
        .order('event_time')
        .order('id')),

      sb.from('emergency_shift_history')
        .select('*')
        .eq('worker_id',row.worker_id)
        .lte('shift_start',row.shift_start)
        .order('shift_start',{ascending:false})
        .limit(7)
    ]);

    if(revision!==_emReportRevision) return;

    if(historyResult.error) throw historyResult.error;

    renderEmergencyTimeline(row,events);
    renderEmergencyActivity(events);

    renderEmergencyHistory(
      (historyResult.data || []).slice().reverse()
    );

  }catch(error){
    if(revision!==_emReportRevision) return;

    console.error('Emergency report details:',error);

    document.getElementById('emTimelineNote').textContent =
      'Could not load activity records. Please try again.';
  }
}

function renderEmergencyTimeline(row,events){
  const start = new Date(row.shift_start).getTime();
  const end = new Date(row.shift_end).getTime();
  const total = end-start;

  const timeline = document.getElementById('emTimeline');
  const note = document.getElementById('emTimelineNote');

  if(!(total>0)){
    timeline.innerHTML =
      '<span class="em-unknown" style="width:100%"></span>';

    note.textContent='Invalid shift duration.';
    return;
  }

  const cutoff = Math.min(end,Math.max(start,Date.now()));

  const availableEvents = events.filter(e=>
    ['automatic_on','automatic_off','manual_on','manual_off']
      .includes(e.event_type)
  );

  let cursor=start;
  let state='unknown';

  const segments=[];

  function addSegment(from,to,type){
    if(to<=from) return;

    const pct=(to-from)/total*100;

    const label = type==='on'
      ? 'Emergency ON'
      : type==='off'
        ? 'Emergency OFF'
        : 'No confirmed data';

    segments.push(`
      <span class="em-${type}"
            style="width:${pct}%"
            title="${escHtml(
              label+' · '+emTime(from)+' – '+emTime(to)
            )}">
      </span>
    `);
  }

  if(row.tracking_complete!==true){
    addSegment(start,end,'unknown');

  }else{

    for(const event of availableEvents){
      let time = new Date(event.event_time).getTime();

      if(!Number.isFinite(time) || time>=cutoff) continue;

      if(
        state==='unknown' &&
        event.event_type==='automatic_on' &&
        time>=start &&
        time<=start+60000
      ){
        time=start;
      }

      if(time<cursor) continue;

      addSegment(cursor,time,state);

      state = event.event_type.endsWith('_on')
        ? 'on'
        : 'off';

      cursor=time;
    }

    addSegment(cursor,cutoff,state);

    addSegment(cutoff,end,'unknown');
  }

  timeline.innerHTML = segments.join('');

  note.textContent = row.tracking_complete!==true
    ? row.exclusion_reason || 'Incomplete tracking.'
    : row.status==='active'
      ? 'Shift in progress. Final totals will appear after shift completion.'
      : 'Timeline represents recorded emergency toggle states. Hover over a segment to see its timestamps.';
}

function renderEmergencyActivity(events){
  const names={
    shift_started:'Shift Started',
    shift_ended:'Shift Ended',
    automatic_on:'Automatic Emergency ON',
    automatic_off:'Automatic Emergency OFF',
    manual_on:'Manual Emergency ON',
    manual_off:'Manual Emergency OFF',
    login:'Login Reported',
    logout:'Logout Requested',
    gps_unreachable:'GPS Unreachable',
    gps_reachable:'GPS Reachable',
    connection_lost:'Connection Lost',
    connection_restored:'Connection Restored'
  };

  const sources={
    system:'System',
    worker:'Professional',
    auth:'Application',
    connectivity:'GPS Monitoring'
  };

  document.getElementById('emActivityBody').innerHTML =
    events.length
      ? events.map(e=>`
        <tr>
          <td>${escHtml(emTime(e.event_time))}</td>

          <td>${escHtml(
            names[e.event_type] || e.event_type
          )}</td>

          <td>${escHtml(
            sources[e.event_source] || e.event_source
          )}</td>
        </tr>
      `).join('')
      : '<tr><td colspan="3">No recorded activity.</td></tr>';
}

function renderEmergencyHistory(rows){
  const chart = document.getElementById('emHistoryChart');

  if(!rows.length){
    chart.textContent='No recorded shifts.';
    return;
  }

  chart.innerHTML = rows.map(r=>{
    const valid =
      emIsCompleted(emStatus(r));

    const n = valid
      ? Math.max(0,Math.min(100,Number(r.availability_percentage)))
      : null;

    const date = new Date(r.shift_start)
      .toLocaleDateString('en-IN',{
        timeZone:'Asia/Kolkata',
        day:'numeric',
        month:'short'
      });

    return `
      <div class="em-history-day">

        <strong>${emPercent(n)}</strong>

        <div class="em-history-stack"
             title="${escHtml(date+' · '+emStatusLabel(emStatus(r)))}">

          ${n===null
            ? '<span class="em-unknown" style="height:100%"></span>'
            : `
              <span class="em-on" style="height:${n}%"></span>
              <span class="em-off" style="height:${100-n}%"></span>
            `
          }
        </div>

        <span>${escHtml(date)}</span>
      </div>
    `;
  }).join('');
}

/* ── PART 3: LOAD + DISPLAY CAMPAIGNS ─────────────────────────
   Reads every campaign, active or not — the customer-facing pages
   already filter to active/in-window ones themselves; the admin
   needs to see everything to manage it. */
async function loadCampaigns(){
  const {data, error} = await sb.from('campaigns').select('*').order('created_at', {ascending:false});
  if(error){ console.error('loadCampaigns:', error.message); _allCampaigns = []; return; }
  _allCampaigns = data || [];

  const svcSel = document.getElementById('fService');
  const services = [...new Set(_allCampaigns.map(c=>c.service).filter(Boolean))];
  svcSel.innerHTML = '<option value="">All Services</option>' + services.map(s=>`<option value="${escHtml(s)}">${escHtml(s)}</option>`).join('');

  const prSel = document.getElementById('fPriority');
  const priorities = [...new Set(_allCampaigns.map(c=>c.priority))].sort((a,b)=>a-b);
  prSel.innerHTML = '<option value="">All Priorities</option>' + priorities.map(p=>`<option value="${escHtml(p)}">${escHtml(p)}</option>`).join('');
}

/* _fmtDate now comes from js/common/utils.js, loaded before this file. */
function _fmtDateTime(d){ return d ? new Date(d).toLocaleString('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}) : '—'; }

function renderCampaignsTable(){
  const search = document.getElementById('fSearch').value.trim().toLowerCase();
  const svc = document.getElementById('fService').value;
  const status = document.getElementById('fStatus').value;
  const pr = document.getElementById('fPriority').value;

  const rows = _allCampaigns.filter(c=>{
    if(search && !String(c.title||'').toLowerCase().includes(search)) return false;
    if(svc && c.service !== svc) return false;
    if(status && c.status !== status) return false;
    if(pr && String(c.priority) !== pr) return false;
    return true;
  });

  const body = document.getElementById('campaignsBody');
  const empty = document.getElementById('campaignsEmpty');

  if(!rows.length){ body.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display = 'none';

  const methodLabel = {
    gpay:`${adminIcon('payment')} GPay`,
    coins:`${adminIcon('coin')} Coins`
  };

  body.innerHTML = rows.map(c => `
    <tr>
      <td data-label="Title">
        <strong>${escHtml(c.title||'')}</strong>
      </td>

      <td data-label="Service">
        ${escHtml(c.service||'')}
      </td>

      <td data-label="Method">
        <span>${methodLabel[c.purchase_method]||methodLabel.gpay}</span>
      </td>

      <td data-label="Price / Coins">
        <span>
          ${c.purchase_method==='coins'
            ? `${c.coin_price} ${adminIcon('coin')}`
            : `₹${c.price ?? 0}`}
        </span>
      </td>

      <td data-label="Visits">
        ${c.number_of_visits ?? 1}
      </td>

      <td data-label="Validity">
        ${c.validity_days ?? '—'} days
      </td>

      <td data-label="Start">
        ${_fmtDateTime(c.offer_start_date)}
      </td>

      <td data-label="End">
        ${_fmtDateTime(c.offer_end_date)}
      </td>

      <td data-label="Priority">
        ${c.priority ?? 1}
      </td>

      <td data-label="Status">
        <span class="badge badge-${c.status==='active'?'active':'inactive'}">
          ${escHtml((c.status||'').toUpperCase())}
        </span>
      </td>

      <td data-label="Created">
        ${_fmtDate(c.created_at)}
      </td>

      <td data-label="Actions">
        <div class="actionrow">
          <button class="btn bo bs"
            onclick="openCampaignForm(${escHtml(JSON.stringify(String(c.id)))})">
            Edit
          </button>

          <button class="btn ${c.status==='active'?'bd':'bt'} bs"
            onclick="toggleCampaignStatus(${escHtml(JSON.stringify(String(c.id)))},${escHtml(JSON.stringify(String(c.status)))})">
            ${c.status==='active'?'Deactivate':'Activate'}
          </button>

          <button class="btn bd bs"
            onclick="deleteCampaign(${escHtml(JSON.stringify(String(c.id)))})">
            Delete
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

/* ── PART 4/5/6: CREATE + EDIT MODAL ─────────────────────────
   Same popup for both — pre-filled when editing, blank when creating,
   matching the spec exactly. */
function openCampaignForm(id){
  qfPlaceAdminDetails();
  const selectedCampaign = id
    ? _allCampaigns.find(c => String(c.id) === String(id))
    : null;

  const serviceOptions = [...new Set([
    ...CONSTANTS.SERVICE_CATEGORIES,
    ...(selectedCampaign?.service ? [selectedCampaign.service] : [])
  ])];

  document.getElementById('cfService').replaceChildren(
    ...serviceOptions.map(service => new Option(service, service))
  );

  document.getElementById('cfErr').textContent = '';
  _editingId = id || null;

  if(id){
    const c = _allCampaigns.find(x => String(x.id) === String(id));
    if(!c) return;
    document.getElementById('campaignModalTitle').textContent = 'Edit Campaign';
    document.getElementById('cfId').value = c.id;
    document.getElementById('cfTitle').value = c.title || '';
    document.getElementById('cfService').value = c.service || 'Electrician';
    document.getElementById('cfDescription').value = c.description || '';
    document.getElementById('cfPrice').value = c.price ?? '';
    document.getElementById('cfVisits').value = c.number_of_visits ?? 1;
    document.getElementById('cfPurchaseMethod').value = c.purchase_method || 'gpay';
    document.getElementById('cfCoinPrice').value = c.coin_price ?? '';
    toggleCoinPriceField();
    document.getElementById('cfValidity').value = c.validity_days ?? 30;
    document.getElementById('cfPriority').value = c.priority ?? 1;
    document.getElementById('cfStart').value = c.offer_start_date ? c.offer_start_date.slice(0,16) : '';
    document.getElementById('cfEnd').value = c.offer_end_date ? c.offer_end_date.slice(0,16) : '';
    document.getElementById('cfEmergency').checked = !!c.emergency_included;
    document.getElementById('cfPriorityBooking').checked = !!c.priority_booking;
    document.getElementById('cfStatus').value = c.status || 'active';
  } else {
    document.getElementById('campaignModalTitle').textContent = 'Create Campaign';
    document.getElementById('cfId').value = '';
    ['cfTitle','cfDescription'].forEach(id=>document.getElementById(id).value='');
    document.getElementById('cfService').value = 'Electrician';
    document.getElementById('cfPrice').value = '';
    document.getElementById('cfVisits').value = 1;
    document.getElementById('cfPurchaseMethod').value = 'gpay';
    document.getElementById('cfCoinPrice').value = '';
    toggleCoinPriceField();
    document.getElementById('cfValidity').value = 30;
    document.getElementById('cfPriority').value = 1;
    document.getElementById('cfStart').value = '';
    document.getElementById('cfEnd').value = '';
    document.getElementById('cfEmergency').checked = false;
    document.getElementById('cfPriorityBooking').checked = false;
    document.getElementById('cfStatus').value = 'active';
  }
  document.getElementById('campaignModal').classList.add('on');
}

function closeCampaignForm(){
  document.getElementById('campaignModal').classList.remove('on');
  _editingId = null;
}

function toggleCoinPriceField(){
  const method = document.getElementById('cfPurchaseMethod').value;
  const isCoins = method === 'coins';
  document.getElementById('cfCoinPriceGrp').style.display = isCoins ? '' : 'none';
  /* Coins-only campaigns have no ₹ price at all — hide the field
     entirely rather than leaving a meaningless number sitting there. */
  document.getElementById('cfPrice').closest('.fg').style.display = isCoins ? 'none' : '';
}

/* ── PART 5/6: PUBLISH (insert) or SAVE (update) ─────────────
   NOTE: Campaign duration (offer_start_date/offer_end_date) only
   controls customer-facing VISIBILITY, per the business rule in the
   spec. It is never written to user_passes, and never touches an
   already-purchased pass's own expiry_date — editing or deactivating
   a campaign here cannot invalidate a pass someone already bought,
   because this form never writes to user_passes at all. */
async function publishCampaign(){
  const errEl = document.getElementById('cfErr');
  errEl.textContent = '';

  const title = document.getElementById('cfTitle').value.trim();
  const service = document.getElementById('cfService').value;
  const price = Number(document.getElementById('cfPrice').value);
  const visits = parseInt(document.getElementById('cfVisits').value);
  const validity = parseInt(document.getElementById('cfValidity').value);
  const priority = parseInt(document.getElementById('cfPriority').value) || 1;
  const start = document.getElementById('cfStart').value;
  const end = document.getElementById('cfEnd').value;
  const purchaseMethod = document.getElementById('cfPurchaseMethod').value;
  const coinPrice = parseInt(document.getElementById('cfCoinPrice').value) || 0;

  const campaignError=msg=>{
    errEl.textContent=msg;
  };

  if(!title){ campaignError('Campaign title is required.'); return; }
  if(!service){ campaignError('Service is required.'); return; }
  if(purchaseMethod === 'gpay' && (isNaN(price) || price < 0)){ campaignError('Enter a valid price.'); return; }
  if(!visits || visits < 1){ campaignError('Number of visits must be at least 1.'); return; }
  if(!validity || validity < 1){ campaignError('Pass validity must be at least 1 day.'); return; }
  if(!start || !end){ campaignError('Campaign start and end dates are required.'); return; }
  if(new Date(end) <= new Date(start)){ campaignError('Campaign end must be after campaign start.'); return; }
  if(purchaseMethod === 'coins' && coinPrice < 1){ campaignError('Enter a valid QuickCoins price.'); return; }

  const payload = {
    title, service,
    description: document.getElementById('cfDescription').value.trim() || null,
    price: purchaseMethod === 'coins' ? 0 : price,
    number_of_visits: visits, validity_days: validity,
    emergency_included: document.getElementById('cfEmergency').checked,
    priority_booking: document.getElementById('cfPriorityBooking').checked,
    offer_start_date: new Date(start).toISOString(),
    offer_end_date: new Date(end).toISOString(),
    priority,
    status: document.getElementById('cfStatus').value,
    purchase_method: purchaseMethod,
    coin_price: purchaseMethod === 'coins' ? coinPrice : 0
  };

  const btn = document.getElementById('cfPublishBtn');
  btn.disabled = true; btn.textContent = 'Saving…';

  let error;
  if(_editingId){
    ({error} = await sb.from('campaigns').update(payload).eq('id', _editingId));
  } else {
    ({error} = await sb.from('campaigns').insert(payload));
  }

  btn.disabled = false; btn.textContent = 'Publish Campaign';
  if(error){
    errEl.textContent = 'Save failed: ' + error.message;
    return;
  }

  closeCampaignForm();
  await loadCampaigns();
  renderCampaignsTable();
  renderAnalytics();
}

/* ── PART 7: ACTIVATE / DEACTIVATE ────────────────────────── */
async function toggleCampaignStatus(id, currentStatus){
  const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
  const {error} = await sb.from('campaigns').update({status:newStatus}).eq('id', id);
  if(error){ alert('Failed to update status: ' + error.message); return; }
  await loadCampaigns();
  renderCampaignsTable();
  renderAnalytics();
}

/* ── PART 8: DELETE ───────────────────────────────────────── */
async function deleteCampaign(id){
  const c = _allCampaigns.find(x => String(x.id) === String(id));
  if(!(await showConfirm(`Permanently delete ${c?.title || 'this campaign'}? This cannot be undone.`,{title:'Delete campaign',okText:'Delete',danger:true}))) return;

  const {error} = await sb.from('campaigns').delete().eq('id', id);
  if(error){ alert('Delete failed: ' + error.message); return; }
  await loadCampaigns();
  renderCampaignsTable();
  renderAnalytics();
}

/* ── PART 9: USER PASSES ──────────────────────────────────────
   Joins user_passes -> users (name, best-effort email) and
   user_passes -> campaigns (title) client-side, since we can't
   assume a Postgres FK-embed relationship exists. */
async function loadPasses(){
  const {data, error} = await sb.from('user_passes').select('*').order('purchase_date', {ascending:false});
  if(error){ console.error('loadPasses:', error.message); _allPasses = []; return; }
  _allPasses = data || [];
}

async function renderPassesTable(){
  const body = document.getElementById('passesBody');
  const empty = document.getElementById('passesEmpty');

  if(!_allPasses.length){ body.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display = 'none';

  const userIds = [...new Set(_allPasses.map(p=>p.user_id))];
  const campaignIds = [...new Set(_allPasses.map(p=>p.campaign_id))];

  const [{data:userRows}, {data:campaignRows}] = await Promise.all([
    sb.from('users').select('id,name,email').in('id', userIds),
    sb.from('campaigns').select('id,title').in('id', campaignIds)
  ]);

  const userById = {};
  (userRows||[]).forEach(u=>{ userById[u.id] = u; });
  const titleById = {};
  (campaignRows||[]).forEach(c=>{ titleById[c.id] = c.title; });

  const now = Date.now();
  body.innerHTML = _allPasses.map(p=>{
    const u = userById[p.user_id] || {};
    const expired = p.status === 'active' && new Date(p.expiry_date).getTime() < now;
    const statusClass = expired ? 'expired' : (p.status==='active' ? 'active' : 'inactive');
    const statusLabel = expired ? 'EXPIRED' : String(p.status||'').toUpperCase();
    return `
    <tr>
      <td>${escHtml(u.name || '—')}</td>
      <td>${escHtml(u.email || '—')}</td>
      <td>${escHtml(titleById[p.campaign_id] || '—')}</td>
      <td>${_fmtDate(p.purchase_date)}</td>
      <td>${_fmtDate(p.expiry_date)}</td>
      <td>${p.visits_remaining} / ${p.total_visits}</td>
      <td><span class="badge badge-${statusClass}">${escHtml(statusLabel)}</span></td>
    </tr>`;
  }).join('');
}

/* ── PART 11: REVIEWS ─────────────────────────────────────────
   Admin-only visibility, enforced at the database level (reviews
   RLS only grants SELECT to the reviewing customer or an admin —
   workers have no table access and only ever see aggregated
   positive-tag counts via get_worker_positive_tags()). Full rating,
   all tags, and the free-text comment are shown here regardless of
   tag type — nothing is filtered client-side. */
const REVIEW_TAG_LABELS = {
  well_mannered:'Well-mannered', punctual:'Punctual', professional:'Professional',
  well_spoken:'Well-spoken', skilled:'Skilled work', clean_work:'Clean & tidy',
  good_value:'Good value', friendly:'Friendly',
  late:'Late', rude:'Rude', unprofessional:'Unprofessional',
  poor_quality:'Poor quality work', overcharged:'Overcharged', untidy:'Left a mess',
  other:'Other'
};

async function loadReviews(){
  const {data, error} = await sb.from('reviews').select('*').order('created_at', {ascending:false});
  if(error){ console.error('loadReviews:', error.message); _allReviews = []; return; }
  _allReviews = data || [];
}

/* Full ban history — every ban ever applied, not just the current one.
   Powers the Banned Workers tab (worker, total ban count, every past
   duration + window) independent of what's currently active. */
async function loadBannedWorkers(){
  const {data, error} = await sb.from('worker_bans').select('*').order('banned_at', {ascending:false});
  if(error){ console.error('loadBannedWorkers:', error.message); _allWorkerBans = []; return; }
  _allWorkerBans = data || [];
}

async function renderBannedWorkersTable(){
  const body = document.getElementById('bannedWorkersBody');
  const empty = document.getElementById('bannedWorkersEmpty');

  if(!_allWorkerBans.length){ body.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display = 'none';

  const workerIds = [...new Set(_allWorkerBans.map(b=>b.worker_id))];
  const {data:workerRows} = await sb.from('workers')
    .select('id,name,banned_until,emergency_disciplinary_banned_until')
    .in('id', workerIds.length
      ? workerIds
      : ['00000000-0000-0000-0000-000000000000']);
  const workerById = {};
  (workerRows||[]).forEach(w=>{ workerById[w.id]=w; });

  const grouped = {};
  _allWorkerBans.forEach(b=>{
    if(!grouped[b.worker_id]) grouped[b.worker_id] = [];
    grouped[b.worker_id].push(b);
  });

  const now = Date.now();
  body.innerHTML = Object.keys(grouped).map(workerId=>{
    const w = workerById[workerId] || {};
    const bans = grouped[workerId];
    const isBanned =
      w.banned_until &&
      new Date(w.banned_until).getTime() > now;

    const disciplinaryLocked =
      w.emergency_disciplinary_banned_until &&
      new Date(
        w.emergency_disciplinary_banned_until
      ).getTime() > now;
    const historyHtml = bans.map(b=>
      `<div class="ban-hist-line">${escHtml(b.duration_label)} — banned ${_fmtDateTime(b.banned_at)}, until ${_fmtDateTime(b.banned_until)}</div>`
    ).join('');
    return `
    <tr>
      <td>${escHtml(w.name || '—')}</td>
      <td>${bans.length}</td>
      <td class="td-mw-340">${historyHtml}</td>
      <td>
        ${isBanned
          ? `<span class="badge badge-inactive">
               ${adminIcon('ban')}
               Banned until ${_fmtDateTime(w.banned_until)}
             </span>`
          : `<span class="badge badge-active">
               Active
             </span>`}

        ${disciplinaryLocked
          ? `<div class="ban-hist-line">
               Disciplinary suspension until
               ${_fmtDateTime(
                 w.emergency_disciplinary_banned_until
               )}
             </div>`
          : ''}
      </td>
    </tr>`;
  }).join('');
}

/* Resolves each review's booking -> service name, keyed by booking_id,
   so renderReviewsTable() can show what the worker was actually hired
   for (e.g. "Fan", "CCTV") alongside their general skill/role. */
async function _getServiceNamesByBookingId(bookingIds){
  if(!bookingIds.length) return {};
  const {data, error} = await sb.from('bookings').select('id,service').in('id', bookingIds);
  if(error){ console.error('_getServiceNamesByBookingId:', error.message); return {}; }
  const map = {};
  (data||[]).forEach(b=>{ map[b.id] = b.service; });
  return map;
}

async function renderReviewsTable(){
  const body = document.getElementById('reviewsBody');
  const empty = document.getElementById('reviewsEmpty');
  const thead = document.querySelector('#tab-reviews table thead tr');

  if(!_allReviews.length){ body.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display = 'none';

  const userIds = [...new Set(_allReviews.map(r=>r.user_id).filter(Boolean))];
  const workerIds = [...new Set(_allReviews.map(r=>r.worker_id).filter(Boolean))];
  const bookingIds = [...new Set(_allReviews.map(r=>r.booking_id).filter(Boolean))];

  const [{data:userRows}, {data:workerRows}, serviceByBookingId] = await Promise.all([
    sb.from('users').select('id,name,email').in('id', userIds.length?userIds:['00000000-0000-0000-0000-000000000000']),
    sb.from('workers').select('id,name,skill,banned_until,last_ban_duration_label').in('id', workerIds.length?workerIds:['00000000-0000-0000-0000-000000000000']),
    _getServiceNamesByBookingId(bookingIds)
  ]);

  const userById = {};
  (userRows||[]).forEach(u=>{ userById[u.id] = u; });
  const workerNameById = {};
  const workerSkillById = {};
  const workerBannedUntilById = {};
  const workerLastBanLabelById = {};
  (workerRows||[]).forEach(w=>{
    workerNameById[w.id] = w.name;
    workerSkillById[w.id] = w.skill;
    workerBannedUntilById[w.id] = w.banned_until;
    workerLastBanLabelById[w.id] = w.last_ban_duration_label;
  });

  const now = new Date();
  /* Ban Duration / Unban Time columns only appear at all when at least
     one worker in this list is currently banned — otherwise they're
     removed from the table entirely (header + cells), rather than
     showing a column of nothing but dashes. */
  const anyBanned = (workerRows||[]).some(w => w.banned_until && new Date(w.banned_until) > now);

  if(thead){
    const existingBanCols = thead.querySelectorAll('.col-ban-duration,.col-ban-until');
    existingBanCols.forEach(el=>el.remove());
    if(anyBanned){
      const actionsTh = thead.lastElementChild; /* "Actions" column */
      const durTh = document.createElement('th');
      durTh.className = 'col-ban-duration';
      durTh.textContent = 'Ban Duration';
      const untilTh = document.createElement('th');
      untilTh.className = 'col-ban-until';
      untilTh.textContent = 'Unban Time';
      thead.insertBefore(durTh, actionsTh);
      thead.insertBefore(untilTh, actionsTh);
    }
  }

  const NEGATIVE_REVIEW_TAG_IDS = ['late','rude','unprofessional','poor_quality','overcharged','untidy'];
  body.innerHTML = _allReviews.map(r=>{
    const u = userById[r.user_id] || {};
    const tagsHtml = (r.tags||[]).map(t=>`<span class="badge badge-inactive">${escHtml(REVIEW_TAG_LABELS[t]||t)}</span>`).join(' ');
    const bannedUntil = workerBannedUntilById[r.worker_id];
    const isBanned = bannedUntil && new Date(bannedUntil) > now;
    const hasNegativeTag = (r.tags||[]).some(t=>NEGATIVE_REVIEW_TAG_IDS.includes(t));
    const isHighRating = Number(r.rating||0) >= 4;
    /* Ban action only makes sense on a review that actually flagged a
       problem — a good review (no negative tags, OR a 4-5 star
       rating) never shows a Ban button at all, regardless of the
       worker's current ban status. A high rating overrides even if a
       negative tag was somehow also selected alongside it. */
    const banBtn = !r.worker_id
      ? '—'
      : isBanned
        ? `<span class="badge badge-inactive">${adminIcon('ban')} Banned</span>`
        : (hasNegativeTag && !isHighRating)
          ? `<button class="btn bd bs" onclick="openBanModal(${escHtml(JSON.stringify(String(r.worker_id)))})">${adminIcon('ban')} Ban</button>`
          : '—';
    const banColsHtml = anyBanned
      ? `<td>${escHtml(isBanned ? (workerLastBanLabelById[r.worker_id]||'—') : '—')}</td><td>${isBanned ? _fmtDateTime(bannedUntil) : '—'}</td>`
      : '';
    return `
    <tr>
      <td>${escHtml(u.name || '—')}<div class="cell-sub">${escHtml(u.email || '')}</div></td>
      <td>${escHtml(workerNameById[r.worker_id] || '—')}</td>
      <td>${escHtml(workerSkillById[r.worker_id] || '—')}</td>
      <td>${escHtml(serviceByBookingId[r.booking_id] || '—')}</td>
      <td>${'★'.repeat(r.rating||0)}${'☆'.repeat(5-(r.rating||0))}</td>
      <td class="td-mw-220">${tagsHtml || '—'}</td>
      <td class="td-wrap td-mw-260">${escHtml(r.comment ? r.comment : '—')}</td>
      <td>${_fmtDate(r.created_at)}</td>
      ${banColsHtml}
      <td>${banBtn}</td>
    </tr>`;
  }).join('');
}

/* ── WORKER BAN ESCALATION ─────────────────────────────────────
   Suggested duration climbs with each prior ban: 5 hrs → 24 hrs →
   120 hrs (5 days), then stays at 120 hrs unless the admin manually
   overrides the hours field. Nothing here is automatic — the admin
   always confirms (and can change) the duration before it's applied. */
/* Suggested defaults per prior-ban count — expressed as {amount, unit}
   so the modal's number+unit fields can be prefilled directly. Admin
   can still change both the amount and unit freely before confirming. */
const BAN_ESCALATION_STEPS = [
  {amount:5,  unit:'hours'},
  {amount:1,  unit:'days'},
  {amount:5,  unit:'days'}
];
const BAN_UNIT_TO_MS = {
  minutes: 60*1000,
  hours:   60*60*1000,
  days:    24*60*60*1000,
  weeks:   7*24*60*60*1000
};
let _pendingBanWorkerId = null;

async function openBanModal(workerId){
  if(!workerId){ alert('No professional linked to this review.'); return; }
  _pendingBanWorkerId = workerId;

  const {data:w, error} = await sb.from('workers')
    .select('id,name,ban_count,banned_until,emergency_disciplinary_banned_until')
    .eq('id',workerId)
    .single();
  if(error || !w){ alert('Could not load professional: '+(error?.message||'not found')); return; }

  const banCount = w.ban_count || 0;
  const suggested = BAN_ESCALATION_STEPS[Math.min(banCount, BAN_ESCALATION_STEPS.length-1)];

  document.getElementById('banWorkerName').textContent = w.name || 'Professional';
  document.getElementById('banWorkerHistory').textContent = banCount>0
    ? `This professional has been banned ${banCount} time${banCount>1?'s':''} before.`
    : `This will be this professional's first ban.`;

  const statusEl = document.getElementById('banCurrentStatus');
  if(w.banned_until && new Date(w.banned_until) > new Date()){
    const disciplinaryLocked =
      w.emergency_disciplinary_banned_until &&
      new Date(
        w.emergency_disciplinary_banned_until
      ) > new Date();

    statusEl.textContent =
      `Currently banned until ${_fmtDateTime(w.banned_until)}` +
      (disciplinaryLocked
        ? `. Active disciplinary suspension cannot be shortened.`
        : '');
    statusEl.style.display = '';
  } else {
    statusEl.style.display = 'none';
  }

  document.getElementById('banAmount').value = suggested.amount;
  document.getElementById('banUnit').value = suggested.unit;
  qfPlaceAdminDetails();
  document.getElementById('banWorkerModal').classList.add('on');
}

function closeBanModal(){
  document.getElementById('banWorkerModal').classList.remove('on');
  _pendingBanWorkerId = null;
}

function _formatBanDurationLabel(amount, unit){
  const unitLabels = { minutes:'Minute', hours:'Hour', days:'Day', weeks:'Week' };
  const label = unitLabels[unit] || unit;
  return `${amount} ${label}${amount==1?'':'s'}`;
}

async function confirmBanWorker(){
  const amount = parseFloat(document.getElementById('banAmount').value);
  const unit = document.getElementById('banUnit').value;
  const unitMs = BAN_UNIT_TO_MS[unit];
  if(!_pendingBanWorkerId || isNaN(amount) || amount<=0 || !unitMs){
    alert('Enter a valid ban duration.');
    return;
  }

  const {data:w, error:fetchErr} = await sb.from('workers').select('ban_count').eq('id',_pendingBanWorkerId).single();
  if(fetchErr){ alert('Failed to read professional: '+fetchErr.message); return; }

  const durationLabel = _formatBanDurationLabel(amount, unit);
  const bannedAt = new Date().toISOString();
  const bannedUntil = new Date(Date.now() + amount*unitMs).toISOString();

  const {data:updatedRows, error} = await sb.from('workers').update({
    banned_until: bannedUntil,
    ban_count: (w?.ban_count||0) + 1,
    last_ban_duration_label: durationLabel,
    is_available: false
  }).eq('id', _pendingBanWorkerId).select();

  if(error){ alert('Failed to ban professional: '+error.message); return; }
  if(!updatedRows || !updatedRows.length){
    alert('Ban was not applied — no row was updated. This usually means a permissions (RLS) issue. Please check admin update permissions on the workers table.');
    return;
  }

  const effectiveBannedUntil =
    updatedRows[0].banned_until || bannedUntil;

  /* Store the effective expiry returned by Supabase.
     The database preserves longer active suspensions. */
  const {error:banHistErr} = await sb
    .from('worker_bans')
    .insert({
      worker_id: _pendingBanWorkerId,
      duration_label: durationLabel,
      banned_at: bannedAt,
      banned_until: effectiveBannedUntil
    });

  if(banHistErr){
    console.error(
      'worker_bans insert:',
      banHistErr.message
    );
  }

  closeBanModal();

  document.getElementById('banSuccessMsg').textContent =
    'Professional banned until ' +
    _fmtDateTime(effectiveBannedUntil) +
    '. If they are currently logged in, they will be signed out automatically.' +
    (banHistErr
      ? ' The ban was applied, but its history entry could not be saved.'
      : '');
  _replayBanTickAnimation();
  qfPlaceAdminDetails();
  document.getElementById('banSuccessModal').classList.add('on');
  await Promise.all([loadReviews(), loadBannedWorkers()]);
  renderReviewsTable();
  renderBannedWorkersTable();
}

/* Re-triggers the tick-draw CSS animation on every ban, since a CSS
   animation only plays once unless the element is re-inserted (or its
   animation is restarted via reflow). Cloning the SVG node forces the
   browser to treat it as fresh, so it replays each time this modal opens. */
function _replayBanTickAnimation(){
  const wrap = document.querySelector('.ban-success-tick-wrap');
  if(!wrap) return;
  const oldSvg = wrap.querySelector('.ban-success-tick-svg');
  if(!oldSvg) return;
  const newSvg = oldSvg.cloneNode(true);
  wrap.replaceChild(newSvg, oldSvg);
}

/* ── PART 10: ANALYTICS ────────────────────────────────────── */
function summarizeBookingMoney(rows){
  const result=[false,true].map(emergency=>({
    emergency,
    count:0,
    paid:0,
    earned:0,
    passEarned:0,
    cashEarned:0,
    unknown:0
  }));

  for(const b of rows){
    const r=result[b.is_emergency===true?1:0];
    r.count++;

    if(b.price==null || b.worker_earning==null){
      r.unknown++;
      continue;
    }

    r.earned+=Number(b.worker_earning);

    if(b.pass_used){
      r.passEarned+=Number(b.worker_earning);
    }else{
      r.paid+=Number(b.price);
      r.cashEarned+=Number(b.worker_earning);
    }
  }

  return result;
}

let bookingMoneyRun=0;

async function loadBookingMoney(){
  const el=document.getElementById('bookingMoneyBody');
  if(!el)return;

  const run=++bookingMoneyRun;
  el.innerHTML='<tr><td colspan="6">Loading completed bookings…</td></tr>';

  try{
    const rows=[];

    for(let offset=0;;){
      const {data,error,count}=await sb.from('bookings')
        .select('id,price,worker_earning,is_emergency,pass_used',{count:'exact'})
        .eq('status','Completed')
        .order('id')
        .range(offset,offset+199);

      if(error||count==null)throw new Error('Report unavailable');

      rows.push(...(data||[]));
      offset=rows.length;

      if(offset>=count)break;
      if(!data?.length)throw new Error('Incomplete report');
    }

    if(run!==bookingMoneyRun)return;

    const money=n=>'₹'+n.toLocaleString('en-IN');

    el.innerHTML=summarizeBookingMoney(rows).map(r=>
      '<tr><td>'+
      (r.emergency?'Emergency':'Normal')+
      '</td><td>'+r.count+
      '</td><td>'+money(r.paid)+
      '</td><td>'+money(r.earned)+
      '</td><td>'+money(r.passEarned)+
      '</td><td>'+r.unknown+
      '</td></tr>'
    ).join('');

  }catch(e){
    if(run===bookingMoneyRun){
      el.innerHTML='<tr><td colspan="6">Booking report unavailable. Reopen Analytics to retry.</td></tr>';
    }
  }
}

function renderAnalytics(){
  void loadBookingMoney();
  const overview = document.getElementById('analyticsOverview');
  const body = document.getElementById('analyticsBody');
  const empty = document.getElementById('analyticsEmpty');
  const now = Date.now();

  const totalPurchases = _allPasses.length;
  const activePasses = _allPasses.filter(p => p.status==='active' && new Date(p.expiry_date).getTime() >= now).length;
  const expiredPasses = _allPasses.filter(p => p.status!=='active' || new Date(p.expiry_date).getTime() < now).length;

  overview.innerHTML = `
    <div class="statcard"><div class="lb">Total Campaigns</div><div class="vl">${_allCampaigns.length}</div></div>
    <div class="statcard"><div class="lb">Total Passes Sold</div><div class="vl">${totalPurchases}</div></div>
    <div class="statcard"><div class="lb">Active Passes</div><div class="vl">${activePasses}</div></div>
    <div class="statcard"><div class="lb">Expired Passes</div><div class="vl">${expiredPasses}</div></div>
  `;

  if(!_allCampaigns.length){ body.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display = 'none';

  body.innerHTML = _allCampaigns.map(c=>{
    const passes = _allPasses.filter(p => String(p.campaign_id) === String(c.id));
    const active = passes.filter(p => p.status==='active' && new Date(p.expiry_date).getTime() >= now).length;
    const expired = passes.length - active;
    const revenue = passes.length * (Number(c.price)||0);
    return `
    <tr>
      <td><strong>${escHtml(c.title)}</strong></td>
      <td>${passes.length}</td>
      <td>${active}</td>
      <td>${expired}</td>
      <td>₹${revenue}</td>
    </tr>`;
  }).join('');
}

/* ── Admin responsive sidebar navigation ── */

const adminMobileMedia =
  window.matchMedia('(max-width:900px)');

function toggleAdminNav(){
  if(!adminMobileMedia.matches)return;

  const panel=document.querySelector('#app .admin-sidebar');
  const overlay=document.getElementById('navOverlay');
  const hbg=document.getElementById('hbg');

  if(!panel||!overlay||!hbg)return;

  const opening=!panel.classList.contains('open');

  panel.classList.toggle('open',opening);
  overlay.classList.toggle('on',opening);
  hbg.classList.toggle('active',opening);

  hbg.setAttribute('aria-expanded',String(opening));

  document.body.classList.toggle(
    'admin-menu-open',
    opening
  );
}

function closeAdminNav(){
  const panel=document.querySelector('#app .admin-sidebar');
  const overlay=document.getElementById('navOverlay');
  const hbg=document.getElementById('hbg');

  if(panel)panel.classList.remove('open');
  if(overlay)overlay.classList.remove('on');

  if(hbg){
    hbg.classList.remove('active');
    hbg.setAttribute('aria-expanded','false');
  }

  document.body.classList.remove('admin-menu-open');
}

function syncAdminNavigation(){
  const sidebar=document.querySelector('#app .admin-sidebar');
  const actions=document.getElementById('navActions');
  const navbar=document.querySelector('#app nav');
  const hbg=document.getElementById('hbg');

  if(!sidebar||!actions||!navbar||!hbg)return;

  closeAdminNav();

  if(adminMobileMedia.matches){

    if(actions.parentElement!==sidebar){
      sidebar.appendChild(actions);
    }

  }else{

    if(actions.parentElement!==navbar){
      navbar.insertBefore(actions,hbg);
    }

  }
}

document.querySelectorAll('#navActions .btn')
  .forEach(b=>{
    b.addEventListener('click',closeAdminNav);
  });

adminMobileMedia.addEventListener(
  'change',
  syncAdminNavigation
);

document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    closeAdminNav();
  }
});

syncAdminNavigation();

function initAdminIcons(){
  const staticIcons={
    campaignsEmpty:'search',
    passesEmpty:'ticket',
    reviewsEmpty:'star',
    bannedWorkersEmpty:'ban',
    disputesEmpty:'alert',
    usersEmpty:'user',
    workersEmpty:'tool',
    analyticsEmpty:'chart'
  };

  Object.entries(staticIcons).forEach(([id,icon])=>{
    const el=document.querySelector(`#${id} .empty-ic`);

    if(el){
      el.innerHTML=adminIcon(icon);
    }
  });

  const labelIcons={
    '📌':'pin',
    '🛠️':'tool',
    '📝':'document',
    '💰':'coin',
    '🔁':'repeat',
    '💳':'payment',
    '🪙':'coin',
    '⏳':'clock',
    '⭐':'star',
    '📅':'calendar',
    '🚑':'activity',
    '⚡':'bolt',
    '🚦':'status',
    '⏱️':'clock',
    '🚫':'ban'
  };

  document.querySelectorAll(
    '#campaignModal label, #banWorkerModal label, #banWorkerModal h2'
  ).forEach(el=>{
    Array.from(el.childNodes).forEach(node=>{
      if(node.nodeType!==Node.TEXT_NODE)return;

      let text=node.textContent;

      const symbol=Object.keys(labelIcons).find(
        key=>text.includes(key)
      );

      if(!symbol)return;

      const template=document.createElement('template');

      template.innerHTML=adminIcon(labelIcons[symbol]);

      node.textContent=text.replace(symbol,'').trimStart();

      node.before(template.content);
    });
  });

  const gpay=document.querySelector(
    '#cfPurchaseMethod option[value="gpay"]'
  );

  const coins=document.querySelector(
    '#cfPurchaseMethod option[value="coins"]'
  );

  if(gpay)gpay.textContent='GPay';
  if(coins)coins.textContent='QuickCoins';

  const back=document.querySelector(
    '#emReport .em-report-navigation button'
  );

  if(back){
    back.innerHTML=adminIcon('arrow')+' All Professionals';
  }

  const landing=document.querySelector(
    '#navActions button:first-child'
  );

  const signOut=document.querySelector(
    '#navActions button:last-child'
  );

  if(landing){
    landing.innerHTML=adminIcon('arrow')+' Landing';
  }

  if(signOut){
    signOut.innerHTML=adminIcon('logout')+' Sign Out';
  }
}

initAdminIcons();

tickAdminClock();

setInterval(
  tickAdminClock,
  CONSTANTS.CLOCK_TICK_INTERVAL_MS
);

function emDisciplinaryActionLabel(action){
  return {
    none:'No disciplinary action',
    warning:'Warning',
    ban_12h:'12-hour suspension',
    ban_72h_final_warning:
      '72-hour suspension + final warning',
    emergency_revoked:
      'Emergency eligibility revoked'
  }[action] || '—';
}

let _emDisciplinaryModalLoading = false;

async function openDisciplinaryDetails(){
  const row = _emSelectedDisciplinaryShift;

  if(!row || _emDisciplinaryModalLoading) return;

  _emDisciplinaryModalLoading = true;

  try{
    const [stateResult,records,reinstatements] =
      await Promise.all([

        sb.rpc(
          'get_emergency_disciplinary_state',
          {p_worker_id:row.worker_id}
        ),

        emFetchAll(
          ()=>sb.from('emergency_disciplinary_records')
            .select('*')
            .eq('worker_id',row.worker_id)
            .order('reviewed_at',{ascending:false})
            .order('id')
        ),

        emFetchAll(
          ()=>sb.from('emergency_reinstatement_history')
            .select('*')
            .eq('worker_id',row.worker_id)
            .order('reinstated_at',{ascending:false})
            .order('id')
        )
      ]);

    if(stateResult.error) throw stateResult.error;

    if(_emSelectedDisciplinaryShift?.id !== row.id){
      return;
    }

    const state = stateResult.data;

    if(!state){
      throw new Error('Disciplinary state unavailable');
    }

    records.forEach(record=>{
      _emDisciplinaryRecords.set(
        record.shift_id,
        record
      );
    });

    const record =
      _emDisciplinaryRecords.get(row.id);

    const status = emStatus(row);

    const pending = Number(state.pending_reviews || 0);

    let observation=null;
    if(status==='review' && !record){
      try{observation=await qfEmergencyObservationForShift(row.id);}catch(error){ /* Confirmation remains blocked. */ }
      if(_emSelectedDisciplinaryShift?.id!==row.id) return;
    }
    const canReview =
      status==='review' && !record;
    const canConfirm=canReview && observation?.review_eligible===true && !state.emergency_revoked;

    const canReinstate =
      state.emergency_revoked === true &&
      pending === 0;

    const old =
      document.getElementById('emDisciplinaryDialog');

    if(old) old.remove();

    const dialog = document.createElement('dialog');

    dialog.id = 'emDisciplinaryDialog';
    dialog.className = 'em-disciplinary-dialog';

    dialog.innerHTML = `
      <div class="em-disc-header">
        <div>
          <h3>Disciplinary Details</h3>
          <p>
            ${escHtml(row.worker?.name || 'Professional')}
          </p>
        </div>

        <button type="button"
                class="em-disc-close"
                aria-label="Close">×</button>
      </div>

      <div class="em-disc-row">
        <span>Active violations</span>
        <strong>
          ${Number(state.active_violations || 0)} / 4
        </strong>
      </div>

      <div class="em-disc-row">
        <span>Clean shifts</span>
        <strong>
          ${Number(state.clean_shifts || 0)} / 30
        </strong>
      </div>

      <div class="em-disc-row">
        <span>Pending reviews</span>
        <strong>${pending}</strong>
      </div>

      <div class="em-disc-row">
        <span>Action on next violation</span>
        <strong>
          ${escHtml(
            emDisciplinaryActionLabel(state.next_action)
          )}
        </strong>
      </div>

      <div class="em-disc-row">
        <span>Emergency eligibility</span>
        <strong>
          ${state.emergency_revoked
            ? 'Revoked'
            : 'Not revoked'}
        </strong>
      </div>

      ${state.currently_banned && state.banned_until ? `
        <div class="em-disc-row">
          <span>Account suspension ends</span>
          <strong>
            ${escHtml(emTime(state.banned_until))}
          </strong>
        </div>
      ` : ''}

      ${canReview ? `
        <div class="em-disc-row"><span>Observation</span><strong>${escHtml(qfAdminObservationLabel(observation))}</strong></div>
        <section class="em-disc-review">
          <h4>Review selected shift</h4>

          <p>
            Unavailable:
            <strong>
              ${escHtml(emDuration(row.unavailable_seconds))}
            </strong>
            · Allowed: 6 hours
          </p>

          <p>
            Confirmation is available only after the required observation period and leave checks. The database determines the final action.
          </p>

          <label for="emDiscReason">
            Review reason
          </label>

          <textarea id="emDiscReason"
                    maxlength="1000"
                    rows="3"
                    placeholder="Enter the reason..."
                    required></textarea>

          <div class="em-disc-actions">
            <button type="button"
                    class="btn bo"
                    data-disc-action="dismissed">
              Dismiss
            </button>

            ${canConfirm ? `
              <button type="button"
                      class="btn bo"
                      data-disc-action="confirmed">
                Confirm Violation
              </button>
            ` : ''}
          </div>
        </section>
      ` : ''}

      ${record ? `
        <section class="em-disc-review">
          <h4>Selected shift decision</h4>

          <p>
            ${escHtml(emStatusLabel(record.decision))}
            ·
            ${escHtml(
              emDisciplinaryActionLabel(record.action_taken)
            )}
          </p>

          <p>${escHtml(record.review_reason || '')}</p>
        </section>
      ` : ''}

      ${state.emergency_revoked ? `
        <section class="em-disc-review">
          <h4>Emergency reinstatement</h4>

          ${canReinstate ? `
            <label for="emReinstateReason">
              Reinstatement reason
            </label>

            <textarea id="emReinstateReason"
                      maxlength="1000"
                      rows="3"
                      placeholder="Enter the reason..."
                      required></textarea>

            <button type="button"
                    class="btn bo"
                    data-disc-action="reinstate">
              Reinstate Emergency Eligibility
            </button>
          ` : `
            <p>
              Resolve all pending reviews before
              reinstating emergency eligibility.
            </p>
          `}
        </section>
      ` : ''}

      <details class="em-disc-history">
        <summary>Disciplinary History</summary>

        ${records.length ? records.map(r=>`
          <div class="em-disc-history-item">
            <strong>
              ${escHtml(
                emDisciplinaryActionLabel(r.action_taken)
              )}
            </strong>

            <span>
              ${escHtml(emTime(r.reviewed_at))}
              · ${escHtml(r.decision)}
            </span>

            <p>${escHtml(r.review_reason || '')}</p>
          </div>
        `).join('') : '<p>No disciplinary records.</p>'}

        ${reinstatements.map(r=>`
          <div class="em-disc-history-item">
            <strong>Emergency eligibility reinstated</strong>

            <span>
              ${escHtml(emTime(r.reinstated_at))}
            </span>

            <p>${escHtml(r.reason || '')}</p>
          </div>
        `).join('')}
      </details>

      <p id="emDiscMessage"
         class="em-disc-message"
         role="status"></p>
    `;

    document.body.appendChild(dialog);

    dialog.querySelector('.em-disc-close')
      .addEventListener('click',()=>dialog.close());

    dialog.addEventListener(
      'close',
      ()=>dialog.remove()
    );

    dialog.querySelectorAll('[data-disc-action]')
      .forEach(button=>{
        button.addEventListener('click',()=>{
          submitEmergencyDisciplinaryAction(
            row,
            button.dataset.discAction,
            dialog
          );
        });
      });

    dialog.showModal();

  }catch(error){
    console.error('Disciplinary details:',error);

    window.alert(
      error.message ||
      'Unable to load disciplinary details'
    );
  }finally{
    _emDisciplinaryModalLoading = false;
  }
}

async function submitEmergencyDisciplinaryAction(
  row,
  action,
  dialog
){
  const reasonField = dialog.querySelector(
    action==='reinstate'
      ? '#emReinstateReason'
      : '#emDiscReason'
  );

  const message =
    dialog.querySelector('#emDiscMessage');

  const reason = reasonField?.value.trim() || '';

  if(!reason || reason.length > 1000){
    message.textContent =
      'Enter a valid reason before continuing.';

    reasonField?.focus();
    return;
  }

  const confirmationMessage =
    action === 'confirmed'
      ? 'Confirm this emergency violation? The applicable disciplinary action will be enforced automatically.'
      : action === 'dismissed'
        ? 'Dismiss this potential violation without disciplinary action?'
        : 'Reinstate this professional’s emergency eligibility? Existing active account suspensions will remain in effect.';

  if(!window.confirm(confirmationMessage)){
    return;
  }

  const buttons = Array.from(
    dialog.querySelectorAll('[data-disc-action]')
  );

  buttons.forEach(button=>{
    button.disabled = true;
  });

  message.textContent = 'Processing...';

  let completed = false;

  try{
    if(action==='confirmed'){
      const observation=await qfEmergencyObservationForShift(row.id);
      if(observation?.review_eligible!==true) throw new Error('Observation incomplete or leave review pending. Refresh the report.');
    }
    const result = action==='reinstate'
      ? await sb.rpc(
          'reinstate_emergency_eligibility',
          {
            p_worker_id:row.worker_id,
            p_reason:reason
          }
        )
      : await sb.rpc(
          'review_emergency_violation',
          {
            p_shift_id:row.id,
            p_decision:action,
            p_reason:reason
          }
        );

    if(result.error) throw result.error;

    if(result.data?.success !== true){
      throw new Error(
        result.data?.message ||
        'Disciplinary action was not completed'
      );
    }

    completed = true;

    message.textContent =
      'Disciplinary action completed successfully.';

    dialog.close();

    await Promise.all([
      loadEmergencyMonitoring(),
      loadBannedWorkers(),
      loadReviews()
    ]);

    await renderBannedWorkersTable();
    await renderReviewsTable();

    if(_emWorkerId === row.worker_id){
      await changeEmergencyReportDate();
    }

  }catch(error){
    console.error('Disciplinary action:',error);

    message.textContent =
      error.message ||
      'Unable to complete disciplinary action';

    if(completed){
      window.alert(
        'Action saved. Please refresh the report.'
      );
    }

  }finally{
    if(!completed){
      buttons.forEach(button=>{
        button.disabled = false;
      });
    }
  }
}

/* QUICKFIX_PASSWORD_VISIBILITY_V1 */


function qfSetPasswordVisibility(input, button, visible) {
    input.type = visible ? "text" : "password";

    button.innerHTML = visible ? "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"m3 3 18 18\"/><path d=\"M10.6 10.6a2 2 0 0 0 2.8 2.8\"/><path d=\"M9.9 5.2A11 11 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-3 3.8\"/><path d=\"M6.5 6.5C3.6 8.4 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.1-.8\"/></svg>" : "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/></svg>";

    button.setAttribute(
        "aria-label",
        visible ? "Hide password" : "Show password"
    );
}


(function qfInitPasswordVisibility() {

    const toggles = Array.from(
        document.querySelectorAll(".qf-password-toggle")
    );

    function hideAllPasswords() {
        toggles.forEach(button => {

            const input = document.getElementById(
                button.getAttribute("aria-controls")
            );

            if (input) {
                qfSetPasswordVisibility(input, button, false);
            }
        });
    }

    toggles.forEach(button => {

        const input = document.getElementById(
            button.getAttribute("aria-controls")
        );

        if (!input) return;

        qfSetPasswordVisibility(input, button, false);

        button.hidden = false;

        button.addEventListener("click", function () {

            const reveal = input.type === "password";

            qfSetPasswordVisibility(input, button, reveal);
        });
    });

    document.addEventListener("click", function (event) {

        if (!event.target.closest) return;

        if (event.target.closest(
            "#tabUser, #tabWorker, #ftLogin, #ftSignup," +
            "#loginBtn, #signupUserBtn, #signupWorkerBtn," +
            "#resetPasswordBtn, #gateLoginForm button[type=submit]"
        )) {
            hideAllPasswords();
        }

    }, true);

    document.addEventListener(
        "submit",
        hideAllPasswords,
        true
    );

    document.addEventListener("visibilitychange", function () {

        if (document.hidden) {
            hideAllPasswords();
        }
    });

    window.addEventListener("pageshow", hideAllPasswords);
    window.addEventListener("pagehide", hideAllPasswords);

})();


/* QUICKFIX_LOGIN_STATUS_MODAL_V1 */



function qfLoginStatus(mode, title, description, done) {
    const d = document.getElementById("qfLoginStatusDialog");
    const ring = d && d.querySelector(".qf-round");

    if (!ring || !d.showModal) {
        if (done) done();
        return;
    }

    if (
        mode === "dismissPending" &&
        d.dataset.state !== "pending"
    ) return;

    clearInterval(d.qfTimer);
    d.qfTimer = null;

    const svg = ring.ownerSVGElement;
    const icon = svg.parentElement;

    svg.style.transform = "";

    if (mode === "close" || mode === "dismissPending") {
        qfPaintStatus(mode);
        icon.style.display = "";
        return;
    }

    if (mode === "pending") {
        icon.style.display = "none";
        qfPaintStatus(mode, title, description);
        return;
    }

    if (mode !== "success") return;

    if (!d.open) {
        if (done) done();
        return;
    }

    const tick = svg.querySelector(".qf-tick");

    if (!tick) {
        qfPaintStatus("success", title, description);
        if (done) done();
        return;
    }

    const reduce = matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const ringMs = 850;
    const tickMs = 350;
    const bounceMs = 350;

    const duration = reduce
        ? ringMs
        : ringMs + tickMs + bounceMs;

    const circumference = 251.3274;
    const clamp = n => Math.max(0, Math.min(1, n));

    svg.setAttribute("stroke", "var(--teal)");
    svg.style.transformOrigin = "50% 50%";

    ring.setAttribute(
        "stroke-dashoffset",
        reduce ? "0" : String(circumference)
    );

    ring.setAttribute("opacity", reduce ? "1" : "0");

    tick.setAttribute(
        "stroke-dashoffset",
        reduce ? "0" : "1"
    );

    tick.setAttribute("opacity", reduce ? "1" : "0");

    icon.style.display = "";

    qfPaintStatus("success", title, description);

    const start = performance.now();

    function frame() {
        const elapsed = Math.max(
            0,
            performance.now() - start
        );

        if (!reduce) {
            const ringProgress = clamp(
                elapsed / ringMs
            );

            const tickProgress = clamp(
                (elapsed - ringMs) / tickMs
            );

            const draw = 1 - Math.pow(
                1 - tickProgress,
                3
            );

            const bounce = clamp(
                (elapsed - ringMs - tickMs) / bounceMs
            );

            const scale = 1 + .04 * (
                1 - Math.cos(2 * Math.PI * bounce)
            );

            ring.setAttribute(
                "stroke-dashoffset",
                String(circumference * (1 - ringProgress))
            );

            ring.setAttribute(
                "opacity",
                ringProgress > 0 ? "1" : "0"
            );

            tick.setAttribute(
                "stroke-dashoffset",
                String(1 - draw)
            );

            tick.setAttribute(
                "opacity",
                tickProgress > 0 ? "1" : "0"
            );

            svg.style.transform = scale === 1
                ? ""
                : "scale(" + scale + ")";
        }

        if (elapsed >= duration) {
            clearInterval(d.qfTimer);
            d.qfTimer = null;

            ring.setAttribute("stroke-dashoffset", "0");
            ring.setAttribute("opacity", "1");

            tick.setAttribute("stroke-dashoffset", "0");
            tick.setAttribute("opacity", "1");

            svg.style.transform = "";

            if (done) done();
        }
    }

    d.qfTimer = setInterval(frame, 16);
    frame();
}

function qfPaintStatus(mode, title, description) {

    const dialog = document.getElementById(
        "qfLoginStatusDialog"
    );

    if (!dialog) return;

    try {

        if (
            mode === "dismissPending" &&
            dialog.dataset.state !== "pending"
        ) {
            return;
        }

        if (
            mode === "close" ||
            mode === "dismissPending"
        ) {
            if (dialog.open) dialog.close();

            dialog.dataset.state = "pending";
            return;
        }

        if (mode !== "pending" && mode !== "success") {
            return;
        }

        dialog.dataset.state = mode;

        document.getElementById(
            "qfLoginStatusTitle"
        ).textContent = title || (
            mode === "success"
                ? "Welcome back!"
                : "Signing in..."
        );

        document.getElementById(
            "qfLoginStatusText"
        ).textContent = description || (
            mode === "success"
                ? "Successfully signed in. Opening your dashboard..."
                : "Please wait while we verify your account."
        );

        if (
            !dialog.open &&
            typeof dialog.showModal === "function"
        ) {
            dialog.showModal();
        }

    } catch (error) {
        try {
            if (dialog.open) dialog.close();
        } catch {}
    }
}


(function qfInitLoginStatusModal() {

    const dialog = document.getElementById(
        "qfLoginStatusDialog"
    );

    if (!dialog) return;

    dialog.addEventListener("cancel", function (event) {
        event.preventDefault();
    });

    window.addEventListener("pagehide", function () {
        qfLoginStatus("close");
    });

    window.addEventListener("pageshow", function () {
        qfLoginStatus("close");
    });

})();

/* Leave Requests — data is returned only by authenticated admin RPCs. */
let qfAdminLeaveRows=[], qfAdminLeaveNames=new Map(), qfAdminLeaveRevision=0, qfAdminLeaveBusy=false;
async function qfLoadAdminLeaves(){
  if(!adminAppStarted || document.getElementById('app').style.display!=='block') return;
  const rev=++qfAdminLeaveRevision;
  const message=document.getElementById('qfAdminLeaveMessage');
  qfAdminLeaveRows=[]; qfAdminLeaveNames=new Map();
  document.getElementById('qfAdminLeaveBody').replaceChildren();
  message.textContent='Loading leave requests...';
  try{
    const rows=await emFetchAll(()=>sb.rpc('qf_list_worker_leaves'));
    const ids=[...new Set(rows.map(r=>r.worker_id))];
    const names=new Map();
    for(let offset=0;offset<ids.length;offset+=100){
      const {data,error}=await sb.from('workers').select('id,name,skill').in('id',ids.slice(offset,offset+100));
      if(error) throw error;
      for(const worker of data||[]) names.set(worker.id,[worker.name,worker.skill].filter(Boolean).join(' · '));
    }
    if(rev!==qfAdminLeaveRevision || document.getElementById('app').style.display!=='block') return;
    qfAdminLeaveRows=rows; qfAdminLeaveNames=names;
    message.textContent='';
    qfRenderAdminLeaves();
  }catch(error){
    if(rev===qfAdminLeaveRevision) message.textContent='Unable to load leave requests. Please refresh.';
  }
}
function qfRenderAdminLeaves(){
  const body=document.getElementById('qfAdminLeaveBody');
  const filter=document.getElementById('qfLeaveFilter').value;
  body.replaceChildren();
  for(const row of qfAdminLeaveRows.filter(r=>!filter||r.status===filter)){
    const tr=document.createElement('tr');
    for(const value of [qfAdminLeaveNames.get(row.worker_id)||'Professional',row.from_date,row.to_date,row.reason,row.status,row.admin_remarks||'—']){
      const td=document.createElement('td');
      td.textContent=value??'—'; tr.append(td);
    }
    const actions=document.createElement('td');
    if(row.status==='pending'){
      for(const decision of ['approved','rejected']){
        const b=document.createElement('button');
        b.type='button'; b.className='btn bo bs'; b.textContent=decision==='approved'?'Approve':'Reject';
        b.addEventListener('click',()=>qfOpenLeaveReview(row,decision));
        actions.append(b,document.createTextNode(' '));
      }
    }else actions.textContent='Reviewed';
    tr.append(actions);body.append(tr);
  }
  if(!body.childElementCount){
    const tr=document.createElement('tr'), td=document.createElement('td');
    td.colSpan=7;td.textContent='No matching leave requests.';tr.append(td);body.append(tr);
  }
}
function qfOpenLeaveReview(row,decision){
  if(qfAdminLeaveBusy || !qfAdminLeaveRows.some(r=>r.id===row.id&&r.status==='pending')) return;
  if(document.getElementById('qfAdminLeaveReviewDialog')) return;
  const dialog=document.createElement('dialog');
  dialog.id='qfAdminLeaveReviewDialog';dialog.className='em-disciplinary-dialog';
  dialog.setAttribute('aria-labelledby','qfAdminLeaveReviewTitle');
  dialog.innerHTML=`<div class="em-disc-header"><h3 id="qfAdminLeaveReviewTitle"></h3><button type="button" class="em-disc-close" aria-label="Close">×</button></div>
    <form class="em-disc-review"><label for="qfAdminLeaveRemarks">Admin remarks</label>
    <textarea id="qfAdminLeaveRemarks" maxlength="1000" rows="3" required></textarea>
    <p class="em-disc-message" role="status"></p><button type="submit" class="btn bo"></button></form>`;
  dialog.querySelector('h3').textContent=decision==='approved'?'Approve leave request':'Reject leave request';
  const submit=dialog.querySelector('[type=submit]');
  submit.textContent=decision==='approved'?'Approve':'Reject';
  const close=dialog.querySelector('.em-disc-close');
  close.addEventListener('click',()=>{if(!qfAdminLeaveBusy) dialog.close();});
  dialog.addEventListener('cancel',event=>{if(qfAdminLeaveBusy) event.preventDefault();});
  dialog.addEventListener('close',()=>dialog.remove());
  dialog.querySelector('form').addEventListener('submit',async event=>{
    event.preventDefault();
    if(qfAdminLeaveBusy) return;
    const remarks=dialog.querySelector('textarea').value.trim();
    const message=dialog.querySelector('[role=status]');
    if(!remarks){message.textContent='Enter review remarks.';return;}
    qfAdminLeaveBusy=true;submit.disabled=true;close.disabled=true;
    message.textContent='Saving decision...';
    try{
      const {data,error}=await sb.rpc('qf_review_worker_leave',{p_leave_id:row.id,p_decision:decision,p_remarks:remarks});
      if(error||data?.success!==true) throw error||new Error('Decision not saved.');
      dialog.close();await qfLoadAdminLeaves();
    }catch(error){message.textContent=error.message||'Unable to save decision.';}
    finally{qfAdminLeaveBusy=false;submit.disabled=false;close.disabled=false;}
  });
  document.body.append(dialog);dialog.showModal();
}
function qfAdminObservationLabel(row){
  if(!row) return 'Observation unavailable';
  const days=(Number(row.observation_days)||0)+' / 3 days';
  const labels={approved_leave:'Approved leave',leave_review_pending:'Leave review pending',review_required:'Review required',observing:'Observing'};
  return days+' · '+(labels[row.observation_status]||'Observation unavailable');
}
async function qfEmergencyObservationForShift(id){
  const {data,error}=await sb.rpc('qf_admin_emergency_review_queue').eq('shift_id',id);
  if(error) throw error;
  return (data||[]).find(r=>r.shift_id===id)||null;
}

/* QuickFix Phase 5 - Admin Job Watch */
async function qfPhase5JobWatch(){
  const host = document.getElementById('tab-jobwatch');
  if(!host) return;

  let panel = document.getElementById('qfPhase5Watch');
  if(panel){
    if(typeof panel.refreshJobWatch === 'function') await panel.refreshJobWatch();
    return;
  }

  const el = (tag,text,cls) => {
    const n = document.createElement(tag);
    if(text != null) n.textContent = String(text);
    if(cls) n.className = cls;
    return n;
  };

  const button = (text,handler,cls='btn bo bs') => {
    const b = el('button',text,cls);
    b.type = 'button';
    b.addEventListener('click',handler);
    return b;
  };

  const select = options => {
    const s = document.createElement('select');
    for(const [value,label] of options){
      const o = el('option',label);
      o.value = value;
      s.append(o);
    }
    return s;
  };

  const shown = v => v == null || v === '' ? 'Not available' : String(v);
  const money = v => v == null ? 'Not available' : 'INR '+Number(v).toLocaleString('en-IN');
  const report = v => v === true ? 'Yes' : v === false ? 'No' : 'Awaiting response';
  const when = v => v ? new Date(v).toLocaleString('en-IN') : 'Not available';

  panel = el('section');
  panel.id = 'qfPhase5Watch';
  const controls = el('div',null,'fbar qf-case-controls');
  controls.style.flexWrap = 'wrap';
  const filter = select([
    ['all','All cases'],
    ['open','Open investigations'],
    ['closed','Closed investigations'],
    ['pending_compensation','Pending compensation'],
    ['fraud','Confirmed fraud']
  ]);
  filter.setAttribute('aria-label','Filter Job Watch cases');

  let offset = 0, total = 0, loading = false;
  const limit = 20;
  const status = el('p',null,'qf-case-status');
  status.setAttribute('role','status');
  const wrap = el('div',null,'tablewrap');
  const table = el('table');
  const head = el('thead');
  const hr = el('tr');

  for(const label of ['Booking / parties','Quotation','Investigation','Details / actions']){
    hr.append(el('th',label));
  }

  head.append(hr);
  const body = el('tbody');
  table.append(head,body);
  wrap.append(table);

  const previous = button('Previous',()=>{
    offset = Math.max(0,offset-limit);
    void load();
  });

  const next = button('Next',()=>{
    if(offset+limit<total){offset+=limit;void load();}
  });

  const refresh = button('Refresh',()=>void load());

  previous.disabled = true;
  next.disabled = true;
  controls.append(filter,refresh,previous,next);
  panel.append(controls,status,wrap);
  host.append(panel);

  filter.addEventListener('change',()=>{
    offset = 0;
    void load();
  });

  function detail(parent,label,value){
    const p = el('p');
    p.append(el('strong',label+': '),document.createTextNode(shown(value)));
    parent.append(p);
  }

  function cell(row,...nodes){
    const td = el('td');
    td.append(...nodes);
    row.append(td);
    return td;
  }

  function renderCase(r){
    const tr = el('tr');

    cell(tr,el('strong',r.service || 'Service'),
      el('p','Professional: '+shown(r.worker_name)),
      el('p','Customer: '+shown(r.customer_name)),
      el('p',when(r.created_at)));

    cell(tr,el('p','Original: '+money(r.original_price)),
      el('p','Revised: '+money(r.revised_price)),
      el('p','Increase: '+money(r.price_increase)),
      el('p',r.original_price>0 && r.revised_price!=null
        ? 'Quoted total change: '+((r.revised_price-r.original_price)/r.original_price*100).toFixed(1)+'%'
        : ''),
      ...(Array.isArray(r.risk_flags)&&r.risk_flags.includes('unusual_price_increase')
        ? [el('span','Suspicious increase','badge badge-rejected')]
        : []));

    const investigation = String(r.investigation_status || 'not_required');
    const badgeClass = investigation === 'closed' ? 'badge-active' : 'badge-inactive';

    cell(tr,el('span',investigation.replaceAll('_',' ').toUpperCase(),'badge '+badgeClass),
      el('p','Compensation: '+shown(r.compensation_status)),
      el('p',money(r.compensation_amount)));

    const details = el('details');
    details.append(el('summary','View case'));

    detail(details,'Booking ID',r.booking_id);
    detail(details,'Event',r.event_type);
    detail(details,'Customer reason',r.customer_reason);
    detail(details,'Professional reason',r.worker_reason);
    detail(details,'Customer reports work completed',report(r.customer_reported_completed));
    detail(details,'Customer follow-up',r.customer_followup_reason);
    detail(details,'Professional reports work completed',report(r.worker_reported_completed));
    detail(details,'Professional follow-up',r.worker_followup_reason);
    detail(details,'Risk flags',r.risk_flags ? JSON.stringify(r.risk_flags) : 'None');
    detail(details,'Professional cases in last 30 days',r.worker_cases_last_30_days);
    detail(details,'Same customer-professional cases in last 30 days',r.pair_cases_last_30_days);
    detail(details,'Compensation paid',when(r.compensation_paid_at));
    detail(details,'Decision',r.case_decision);
    detail(details,'Disciplinary action',r.disciplinary_action);
    detail(details,'Suspension until',when(r.suspension_until));
    detail(details,'Admin note',r.admin_note);

    if(r.evidence_path){
      const evidenceStatus = el('p');
      details.append(button('View supporting photo',async()=>{
        evidenceStatus.textContent = 'Loading evidence...';
        try{
          const {data,error} = await sb.storage
            .from('qf-price-evidence')
            .createSignedUrl(r.evidence_path,120);
          if(error) throw error;
          const link = el('a','Open supporting photo');
          link.href = data.signedUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          evidenceStatus.replaceChildren(link);
        }catch(e){
          evidenceStatus.textContent = e.message || 'Could not load evidence.';
        }
      }),evidenceStatus);
    }

    if(investigation !== 'closed' && !r.case_decision){
      const form = el('form');
      form.style.marginTop = '12px';

      function field(label,input){
        const group = el('div',null,'fg');
        const l = el('label',label);
        l.append(input);
        group.append(l);
        form.append(group);
        return group;
      }

      const decision = select([
        ['','Select decision'],
        ['genuine','Genuine cancellation'],
        ['fraud','Confirmed fraud'],
        ['inconclusive','Insufficient evidence']
      ]);
      decision.required = true;
      field('Investigation decision',decision);

      const note = el('textarea');
      note.required = true;
      note.minLength = 5;
      note.maxLength = 1000;
      note.rows = 3;
      field('Admin note',note);

      const action = select([
        ['none','No disciplinary action'],
        ['warning','Warning'],
        ['suspension','Temporary suspension']
      ]);
      const actionGroup = field('Disciplinary action',action);

      const hours = el('input');
      hours.type = 'number';
      hours.min = '1';
      hours.max = '168';
      hours.step = '1';
      hours.value = '24';
      const hoursGroup = field('Suspension hours (1-168)',hours);

      const notice = el('textarea');
      notice.minLength = 5;
      notice.maxLength = 500;
      notice.rows = 2;
      const noticeGroup = field('Message to professional',notice);

      function sync(){
        const fraud = decision.value === 'fraud';
        actionGroup.hidden = !fraud;
        if(!fraud) action.value = 'none';
        hoursGroup.hidden = action.value !== 'suspension';
        hours.required = action.value === 'suspension';
        noticeGroup.hidden = action.value === 'none';
        notice.required = action.value !== 'none';
      }

      decision.addEventListener('change',sync);
      action.addEventListener('change',sync);
      sync();

      const feedback = el('p');
      feedback.setAttribute('role','status');
      const submit = el('button','Resolve investigation','btn bt bs');
      submit.type = 'submit';
      form.append(submit,feedback);

      form.addEventListener('submit',async e=>{
        e.preventDefault();

        if(!form.reportValidity()) return;
        if(!window.confirm('Record this investigation decision and apply the selected action?')) return;

        submit.disabled = true;

        try{
          const {data,error} = await sb.rpc('qf_resolve_job_watch',{
            p_booking_id:r.booking_id,
            p_decision:decision.value,
            p_admin_note:note.value.trim(),
            p_action:action.value,
            p_suspend_hours:action.value==='suspension' ? Number(hours.value) : null,
            p_worker_notice:action.value==='none' ? null : notice.value.trim()
          });

          if(error) throw error;
          if(data?.success===false) throw Error(data.message || data.error || 'Resolution failed.');

          feedback.textContent = 'Investigation resolved.';
          try{await loadWorkersFull();renderWorkersTable();}catch(_){}
          await load();
        }catch(e){
          feedback.textContent = e.message || 'Could not resolve investigation.';
        }finally{
          submit.disabled = false;
        }
      });

      details.append(form);
    }

    cell(tr,details);
    return tr;
  }

  async function load(){
    if(loading) return;
    loading = true;
    filter.disabled = refresh.disabled = previous.disabled = next.disabled = true;
    status.textContent = 'Loading Job Watch...';

    try{
      const {data,error} = await sb.rpc('qf_admin_job_watch',{
        p_filter:filter.value,
        p_limit:limit,
        p_offset:offset
      });

      if(error) throw error;
      if(data?.success===false) throw Error(data.message || 'Access denied.');

      const records = Array.isArray(data?.records) ? data.records : [];
      total = Number(data?.total || 0);

      if(!records.length && offset>0){
        offset = Math.max(0,Math.floor((Math.max(0,total-1))/limit)*limit);
      }

      body.replaceChildren(...records.map(renderCase));

      if(!records.length){
        const tr = el('tr');
        const td = el('td',null,'qf-case-empty-cell');
        td.colSpan = 4;
        const empty = el('div',null,'empty');
        empty.append(
          el('div','No matching Job Watch cases','empty-title'),
          el('div','Flagged cancellations and investigation cases will appear here.','empty-sub')
        );
        td.append(empty);
        tr.append(td);
        body.append(tr);
      }

      status.textContent = records.length+' shown / '+total+' cases';
    }catch(e){
      body.replaceChildren();
      status.textContent = e.message || 'Could not load Job Watch.';
      total = 0;
    }finally{
      loading = false;
      filter.disabled = refresh.disabled = false;
      previous.disabled = offset<=0;
      next.disabled = offset+limit>=total;
    }
  }

  panel.refreshJobWatch = load;
  await load();
}

function qfPlaceAdminDetails(){
  const wrap=document.querySelector('#app > .wrap');
  if(!wrap)return;

  for(const id of ['campaignModal','workerVerifyResultModal','adminImgViewModal','banWorkerModal','banSuccessModal']){
    const el=document.getElementById(id);
    if(el){
      el.classList.add('qf-admin-detail');
      if(el.parentElement!==wrap)wrap.appendChild(el);
    }
  }
}
