/* ===== QuickFix Worker Profile Script — extracted from worker-profile.html (Phase 5.2) ===== */

/* toggleMenu() and its nav-close listener moved to js/common/nav.js
   in Phase 5.3.7.1 — loaded before this file. */
/* sb now comes from js/common/supabase.js, loaded before this file. */

let W=null;
let completedBookings=[];
let Stats=null;               /* get_worker_stats RPC result — same as dashboard, never computed here */
/* Phase 5.3.3: RELIABILITY_MIN_ACCEPTED_JOBS now comes from
   js/common/config.js (CONFIG.RELIABILITY_MIN_ACCEPTED_JOBS), loaded
   before this file. Previously duplicated identically in
   worker-dashboard.html. */
let UnlockedAchievements=[];  /* worker_achievements rows — profile never decides, only reads */

/* ════════════════════════════════════════════════════════════
   BOOT — persistent Supabase authentication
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

  const {data:wp,error:we}=await sb.from('workers')
    .select('*')
    .eq('id',session.user.id)
    .single();

  if(we||!wp){
    console.error(
      'Failed to load worker profile:',
      we?.message
    );

    qfWorkerAccessError(
      'Could not load profile. Please retry.'
    );

    return;
  }

  if(
    wp.banned_until &&
    new Date(wp.banned_until)>new Date()
  ){
    window.location.replace(
      '/worker-dashboard.html'
    );

    return;
  }

  qfRevealWorkerPage();

  W={
    id:session.user.id,
    email:session.user.email,
    role:'worker',
    ...wp
  };

  sessionStorage.setItem('qf_user',JSON.stringify(W));
  sessionStorage.setItem('qf_role','worker');

  /* Load completed bookings — used ONLY for the "recent jobs" list in
     renderEarnings(). Every stat (accepted/completed/cancelled/no-show/
     rating/completion/reliability/activity/worker score/earnings) comes
     from the RPC below, not from this array. */
  const {data:bks}=await sb.from('bookings')
    .select('id,status,worker_earning,service,created_at,scheduled_date,scheduled_time,review_rating')
    .eq('worker_id',W.id)
    .eq('status',CONSTANTS.BOOKING_STATUS.COMPLETED)
    .order('created_at',{ascending:false})
    .limit(100);
  completedBookings=bks||[];

  await loadStats();
  await loadAchievements();
  await loadFeedbackTags();

  document.getElementById('loadingState').style.display='none';
  document.getElementById('profileContent').style.display='block';

  renderAll();
})();

/* ════════════════════════════════════════════════════════════
   Same RPC index.html and worker-dashboard.html call. This page
   computes nothing — it only displays what the RPC returns.
   ════════════════════════════════════════════════════════════ */
async function loadStats(){
  const {data,error}=await sb.rpc('get_worker_stats',{p_worker_id:W.id});
  if(error){ console.error('get_worker_stats:',error.message); return; }
  Stats=Array.isArray(data)?data[0]:data;
}

/* Profile NEVER evaluates achievements — this only reads what the
   dashboard's achievement engine has already permanently unlocked. */
async function loadAchievements(){
  const {data,error}=await sb.from('worker_achievements').select('*').eq('worker_id',W.id);
  if(error){ console.error('worker_achievements fetch:',error.message); UnlockedAchievements=[]; return; }
  UnlockedAchievements=data||[];
}

/* Customer feedback tags — positive-only, server-computed via RPC.
   The RPC deliberately never returns rating or comment text; only
   aggregated counts from a fixed positive-tag whitelist, so a worker
   can never see negative tags or free-text feedback even by
   inspecting network calls directly — there is no direct table
   access to reviews for this role at all. */
const POSITIVE_TAG_LABELS={
  well_mannered:'😊 Well-mannered', punctual:'⏰ Punctual', professional:'💼 Professional',
  well_spoken:'🗣️ Well-spoken', skilled:'🛠️ Skilled work', clean_work:'✨ Clean & tidy',
  good_value:'💰 Good value', friendly:'🤝 Friendly'
};
let PositiveFeedbackTags=[];
async function loadFeedbackTags(){
  const {data,error}=await sb.rpc('get_worker_positive_tags');
  if(error){ console.error('get_worker_positive_tags:',error.message); PositiveFeedbackTags=[]; return; }
  PositiveFeedbackTags=data||[];
}

/* ════════════════════════════════════════════════════════════
   RENDER ALL
   ════════════════════════════════════════════════════════════ */
function renderAll(){
  renderHero();
  renderPerf();
  renderDetails();
  renderBadges();
  renderFeedbackTags();
  renderEarnings();
}

/* ── HERO / NAV ── */
function renderHero(){
  const name=W.name||'—';
  document.getElementById('navName').textContent=name;
  document.getElementById('pcName').textContent=name;

  /* Avatar initials (first letter of first and last name) */
  const parts=(name||'').trim().split(/\s+/);
  const initials=(parts[0]?.[0]||'')+(parts[1]?.[0]||'');
  document.getElementById('pcInitials').textContent=initials||'?';

  /* Skill */
  const skill=W.skill||'—';
  document.getElementById('pcSkill').textContent=skill;

  /* Phone */
  if(W.phone){
    document.getElementById('pcPhone').style.display='inline-flex';
    document.getElementById('pcPhoneVal').textContent=W.phone;
  } else {
    document.getElementById('pcPhone').style.display='none';
  }

  /* Area */
  if(W.area){
    document.getElementById('pcAreaWrap').style.display='inline-flex';
    document.getElementById('pcArea').textContent=W.area;
  } else {
    document.getElementById('pcAreaWrap').style.display='none';
  }

  /* Radius */
  if(W.radius!=null){
    document.getElementById('pcRadiusWrap').style.display='inline-flex';
    document.getElementById('pcRadius').textContent=W.radius;
  } else {
    document.getElementById('pcRadiusWrap').style.display='none';
  }

  /* Online status */
  const st=document.getElementById('pcStatus');

  const ist=getIST();
  const minutes=ist.getHours()*60+ist.getMinutes();

  const emergencyHours =
    minutes>=1230 || minutes<510;

  const accountEligible =
    W.verification_status==='approved' &&
    !(W.banned_until && new Date(W.banned_until)>new Date());

  const online = accountEligible && (
    emergencyHours
      ? W.emergency_revoked!==true &&
        W.emergency_available===true &&
        W.emergency_online===true &&
        CONSTANTS.isEmergencyServiceCategory(W.skill)
      : W.is_available===true
  );

  if(online){
    st.textContent=emergencyHours
      ? '🟢 Emergency Online'
      : '🟢 Online';

    st.className='pc-status online';
  }else{
    st.textContent='⚪ Offline';
    st.className='pc-status offline';
  }

  /* Key stats — all from Stats (get_worker_stats RPC), same as dashboard */
  document.getElementById('statRating').textContent=Stats?.rating!=null?Number(Stats.rating).toFixed(1):'—';
  document.getElementById('statTotalJobs').textContent=Stats?.accepted_jobs??0;
  document.getElementById('statCompleted').textContent=Stats?.completed_jobs??0;

  document.getElementById('statEarnings').textContent='₹'+Number(Stats?.total_earnings??0).toLocaleString('en-IN');
}

/* ── PERFORMANCE GRID ── */
function renderPerf(){
  document.getElementById('pAccepted').textContent=Stats?.accepted_jobs??0;
  document.getElementById('pCompleted').textContent=Stats?.completed_jobs??0;
  document.getElementById('pCancelled').textContent=Stats?.cancelled_jobs??0;
  document.getElementById('pNoShow').textContent=Stats?.no_show_count??0;

  const rel=Stats?.reliability_score??null;
  const comp=Stats?.completion_rate!=null?Math.round(Stats.completion_rate*100):null;
  const act=Stats?.activity_score??null;
  const wsc=Stats?.worker_score??null;

  const qualified=(Stats?.accepted_jobs??0)>=CONFIG.RELIABILITY_MIN_ACCEPTED_JOBS;
  const relShown=rel==null?null:(qualified?rel:0);
  const wscShown=wsc==null?null:(qualified?wsc:0);

  document.getElementById('pReliability').textContent=relShown==null?'—':Number(relShown).toFixed(0);
  document.getElementById('pCompletion').textContent=comp!=null?comp+'%':'—';
  document.getElementById('pActivity').textContent=act!=null?Number(act).toFixed(0):'—';
  document.getElementById('pWorkerScore').textContent=wscShown==null?'—':Number(wscShown).toFixed(0);

  tagCard('pReliabilityCard',relShown);
  tagCard('pCompletionCard',comp);
  tagCard('pActivityCard',act);
  tagCard('pWorkerScoreCard',wscShown);
}

function tagCard(id,val){
  const el=document.getElementById(id);
  el.classList.remove('good','warn','bad');
  if(val==null)return;
  if(val>=75)el.classList.add('good');
  else if(val>=50)el.classList.add('warn');
  else el.classList.add('bad');
}

/* ── PROFILE DETAIL VIEW ── */
function renderDetails(){
  document.getElementById('vName').textContent=W.name||'—';
  document.getElementById('vPhone').textContent=W.phone||'—';
  document.getElementById('vSkill').textContent=W.skill||'—';
  {
    const exp=String(W.exp??'').trim();
    document.getElementById('vExperience').textContent=exp?(/^\d+(?:\.\d+)?$/.test(exp)?exp+(Number(exp)===1?' year':' years'):exp):'—';
  }
  document.getElementById('vArea').textContent=W.area||'—';
  document.getElementById('vRadius').textContent=W.radius!=null?`${W.radius} km`:'—';
}

/* ── RECENT EARNINGS ── */
function renderEarnings(){
  const totalEarned=Stats?.total_earnings??0;
  document.getElementById('earnTotalLabel').textContent=
    completedBookings.length?'Total: ₹'+Number(totalEarned).toLocaleString('en-IN'):'';

  const c=document.getElementById('earnList');
  if(!completedBookings.length){
    c.innerHTML=`<div class="mt-empty">No completed jobs yet. Earnings will appear here once you complete jobs.</div>`;
    return;
  }

  const rows=completedBookings.slice(0,10).map(b=>{
    const amt=Number(b.worker_earning)||0;
    const dateStr=b.scheduled_date?fmtDate(b.scheduled_date):(b.created_at?fmtDate(b.created_at.slice(0,10)):'—');
    return `<div class="earn-item">
      <div class="ei-left">
        <span class="ei-ico">🔧</span>
        <div>
          <div class="ei-svc">${escHtml(b.service||'Job')}</div>
          <div class="ei-date">${dateStr}</div>
        </div>
      </div>
      <div class="ei-amt">₹${amt.toLocaleString('en-IN')}</div>
    </div>`;
  }).join('');

  c.innerHTML=`<div class="earn-list">${rows}</div>
    ${completedBookings.length>10?`<div class="mt-empty">Showing last 10 completed jobs</div>`:''}`;
}

/* ════════════════════════════════════════════════════════════
   BADGES SYSTEM — compute earned badges from worker metrics
   Uses same values displayed in performance metrics
   ════════════════════════════════════════════════════════════ */
/* Icons aren't stored in worker_achievements (only id/category/name/
   description/unlocked_at) — this lookup mirrors the icons in the
   dashboard's ACHIEVEMENTS catalog, purely for display. Not a second
   achievement engine: no thresholds, no conditions, no decisions. */
const ACHIEVEMENT_ICONS={
  'job-1':'🥇','job-10':'🏅','job-25':'🥈','job-50':'🥇','job-100':'🏆',
  'rate-5first':'⭐','rate-45':'🌟','rate-48':'💫','rate-50':'✨',
  'rel-90':'🛡','rel-95':'🔰','rel-100':'💎',
  'act-25':'⚡','act-50':'🔥','act-75':'💪',
  'wsc-40':'🥉','wsc-60':'🥈','wsc-80':'🥇','wsc-95':'💎'
};
function achievementIcon(id){ return ACHIEVEMENT_ICONS[id]||'🏅'; }

function renderBadges(){
  const section=document.getElementById('badgesSection');
  const container=document.getElementById('badgesContainer');

  if(!UnlockedAchievements.length){
    section.style.display='none';
    return;
  }
  section.style.display='block';

  /* One highest badge per category, max 5 (PART 10). "Highest" = most
     recently unlocked in that category — every achievement in a
     category is a strictly higher bar than the previous one, so the
     latest unlock is always the highest tier reached. */
  const byCategory={};
  UnlockedAchievements.forEach(a=>{
    if(!byCategory[a.category] || new Date(a.unlocked_at)>new Date(byCategory[a.category].unlocked_at)){
      byCategory[a.category]=a;
    }
  });
  const topBadges=Object.values(byCategory).slice(0,5);

  const html=`<div class="badges-grid">
    ${topBadges.map(b=>`
      <div class="badge-card earned">
        <span class="badge-ico">${achievementIcon(b.achievement_id)}</span>
        <span class="badge-name">${escHtml(b.name)}</span>
        <span class="badge-meta">${escHtml(b.category)}</span>
      </div>
    `).join('')}
  </div>
  ${UnlockedAchievements.length>topBadges.length?`<div class="badges-footer"><button class="badges-more-btn" onclick="openBadgesModal()">+${UnlockedAchievements.length-topBadges.length} More</button></div>`:''}`;

  container.innerHTML=html;
}

function openBadgesModal(){
  /* PART 10: All Badges, sorted by unlock date (newest first). */
  const sorted=[...UnlockedAchievements].sort((a,b)=>new Date(b.unlocked_at)-new Date(a.unlocked_at));

  const html=sorted.map(b=>`
    <div class="badge-modal-item">
      <div class="badge-modal-ico">${achievementIcon(b.achievement_id)}</div>
      <div class="badge-modal-body">
        <div class="badge-modal-name">${escHtml(b.name)}</div>
        <div class="badge-modal-desc">${escHtml(b.description)}</div>
        <div class="badge-modal-unlock">Unlocked on: ${fmtDate(b.unlocked_at)}</div>
      </div>
    </div>
  `).join('');

  document.getElementById('badgesModalBody').innerHTML=html||'<p class="badges-empty">No earned badges yet</p>';
  document.getElementById('badgesModal').classList.add('on');
}

function closeBadgesModal(){
  document.getElementById('badgesModal').classList.remove('on');
}

function renderFeedbackTags(){
  const section=document.getElementById('feedbackSection');
  const container=document.getElementById('feedbackTagsContainer');
  if(!PositiveFeedbackTags.length){
    section.style.display='none';
    return;
  }
  section.style.display='block';
  container.innerHTML=PositiveFeedbackTags.map(t=>
    `<span class="fdbtag">${escHtml(POSITIVE_TAG_LABELS[t.tag]||t.tag)}<span class="fdbcount">${escHtml(t.count)}</span></span>`
  ).join('');
}

/* ════════════════════════════════════════════════════════════
   EDIT PROFILE
   Only updates columns that already exist: name, phone, skill,
   experience, area, radius — as confirmed by the dashboard's
   renderProfile() usage and bumpWorkerCounter() schema.
   ════════════════════════════════════════════════════════════ */
let qfProfileAreas=[];
let qfProfileAreaBusy=false;
let qfProfileSaving=false;

async function qfLoadProfileAreas(){
  if(qfProfileAreaBusy||qfProfileSaving) return;

  const sel=document.getElementById('eArea');
  const note=document.getElementById('eAreaNote');
  const retry=document.getElementById('eAreaRetry');
  const save=document.getElementById('saveBtn');

  qfProfileAreaBusy=true;
  qfProfileAreas=[];
  sel.disabled=true;
  save.disabled=true;
  retry.style.display='none';

  sel.replaceChildren(new Option('Loading areas…',''));
  note.textContent='Loading service areas…';

  try{
    const {data,error}=await sb.from('areas')
      .select('id,name,lat,lng')
      .order('name',{ascending:true})
      .abortSignal(AbortSignal.timeout(10000));

    if(error) throw error;

    qfProfileAreas=data||[];

    if(!qfProfileAreas.length){
      sel.replaceChildren(
        new Option('No service areas available','')
      );

      note.textContent='No service areas are currently configured.';
      retry.style.display='inline-flex';
      return;
    }

    sel.replaceChildren(
      new Option('Select your area…','')
    );

    qfProfileAreas.forEach(a=>{
      sel.add(new Option(a.name,String(a.id)));
    });

    const current=qfProfileAreas.find(
      a=>a.name===W.area
    );

    if(current) sel.value=String(current.id);

    note.textContent=current
      ? 'Your selected area is used for nearby job matching.'
      : 'Select a valid service area before saving.';

    sel.disabled=false;
    save.disabled=false;

  }catch(err){
    qfProfileAreas=[];

    console.error('Profile areas:',err);

    sel.replaceChildren(
      new Option('Could not load areas','')
    );

    note.textContent='Could not load service areas. Please retry.';
    retry.style.display='inline-flex';

  }finally{
    qfProfileAreaBusy=false;
  }
}

function startEdit(){
  if(!W||qfProfileSaving) return;

  document.getElementById('eName').value=W.name||'';
  document.getElementById('ePhone').value=W.phone||'';
  document.getElementById('eSkill').value=W.skill||'';
  document.getElementById('eExperience').value=W.exp||'';
  document.getElementById('eRadius').value=
    W.radius!=null?String(W.radius):'';

  document.getElementById('viewMode')
    .classList.add('hide');

  document.getElementById('editMode')
    .classList.add('on');

  document.getElementById('editBtn')
    .style.display='none';

  document.getElementById('saveBtn')
    .style.display='inline-flex';

  document.getElementById('cancelBtn')
    .style.display='inline-flex';

  qfLoadProfileAreas();
}

function cancelEdit(){
  if(qfProfileSaving) return;

  document.getElementById('editMode')
    .classList.remove('on');

  document.getElementById('viewMode')
    .classList.remove('hide');

  document.getElementById('editBtn')
    .style.display='inline-flex';

  document.getElementById('saveBtn')
    .style.display='none';

  document.getElementById('cancelBtn')
    .style.display='none';

  [
    'eName',
    'ePhone',
    'eSkill',
    'eExperience',
    'eArea',
    'eRadius'
  ].forEach(id=>
    document.getElementById(id)
      .classList.remove('err')
  );
}

async function saveProfile(){
  if(
    !W ||
    qfProfileSaving ||
    qfProfileAreaBusy ||
    !document.getElementById('editMode')
      .classList.contains('on')
  ) return;

  const name=document.getElementById('eName').value.trim();
  const phone=document.getElementById('ePhone').value.trim();
  const skill=document.getElementById('eSkill').value;
  const experience=document.getElementById('eExperience').value.trim();

  const areaId=document.getElementById('eArea').value;

  const area=qfProfileAreas.find(
    a=>String(a.id)===areaId
  );

  const radiusRaw=document.getElementById('eRadius').value.trim();
  const radius=radiusRaw?Number(radiusRaw):null;

  let valid=true;

  if(!name){
    document.getElementById('eName').classList.add('err');
    valid=false;
  }

  if(!qfAuthPhoneValid(phone)){
    document.getElementById('ePhone').classList.add('err');
    valid=false;
  }

  if(!skill){
    document.getElementById('eSkill').classList.add('err');
    valid=false;
  }

  if(!area){
    document.getElementById('eArea').classList.add('err');
    valid=false;
  }

  if(
    experience &&
    experience!==String(W.exp??'').trim() &&
    !/^\d+(\.\d+)?$/.test(experience)
  ){
    document.getElementById('eExperience')
      .classList.add('err');

    showToast('⚠️ Enter experience in years, e.g. 0.5 or 5');
    return;
  }

  if(
    radiusRaw &&
    (!Number.isInteger(radius)||radius<1||radius>100)
  ){
    document.getElementById('eRadius')
      .classList.add('err');

    valid=false;
  }

  if(!valid){
    showToast('⚠️ Please fix the highlighted fields');
    return;
  }

  const updates={
    name,
    phone,
    skill,
    area:area.name,
    lat:area.lat,
    lng:area.lng
  };

  if(experience) updates.exp=experience;
  if(radius!=null) updates.radius=radius;

  const fields=[
    'eName',
    'ePhone',
    'eSkill',
    'eExperience',
    'eArea',
    'eRadius'
  ].map(id=>document.getElementById(id));

  const save=document.getElementById('saveBtn');
  const cancel=document.getElementById('cancelBtn');
  const saveText=save.textContent;

  qfProfileSaving=true;
  save.disabled=true;
  cancel.disabled=true;

  fields.forEach(el=>el.disabled=true);

  save.textContent='Saving…';

  try{
    const {data,error}=await sb.from('workers')
      .update(updates)
      .eq('id',W.id)
      .select('id')
      .single();

    if(error||!data){
      throw error||new Error('No profile was updated');
    }

  }catch(err){
    console.error('saveProfile:',err);

    showToast(
      '⚠️ Could not confirm the profile update. Please retry.'
    );

    return;

  }finally{
    qfProfileSaving=false;
    save.disabled=false;
    cancel.disabled=false;

    fields.forEach(el=>el.disabled=false);

    save.textContent=saveText;
  }

  W={...W,...updates};

  sessionStorage.setItem(
    'qf_user',
    JSON.stringify(W)
  );

  cancelEdit();
  renderAll();

  showToast('✅ Profile updated successfully');
}

/* ════════════════════════════════════════════════════════════
   MISC HELPERS
   ════════════════════════════════════════════════════════════ */
/* Thin wrapper kept so every existing fmtDate(...) call site in this
   file needs no changes, while the actual logic now lives once in
   js/common/utils.js as _fmtDate — same guarded behavior, byte for
   byte. escHtml now comes directly from js/common/utils.js. */
function fmtDate(d){ return _fmtDate(d); }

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

  await sb.auth.signOut();
  sessionStorage.removeItem('qf_user');
  sessionStorage.removeItem('qf_role');
  sessionStorage.removeItem('qf_bookings_cache');
  window.location.replace('/auth.html?role=worker&form=login');
}

/* showToast now comes from js/common/toast.js, loaded before this file. */

/* Remove err on focus */
['eName','ePhone','eSkill','eRadius'].forEach(id=>{
  const el=document.getElementById(id);
  if(el) el.addEventListener('focus',()=>el.classList.remove('err'));
});