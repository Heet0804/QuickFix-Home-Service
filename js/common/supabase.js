    /* ===== QuickFix — Shared Supabase Client (Phase 5.3.2) =====
   Single source of truth for SUPABASE_URL, SUPABASE_KEY, and the
   Supabase client instance. This is a plain classic script (no
   type="module", no import/export) — it must be loaded via a
   <script> tag BEFORE each page's own JS file. It exposes the
   client as window.sb, which every existing page script can keep
   referring to as the bare identifier `sb`, unchanged.
   Canonical config (standardized across all pages in Phase 5.3.2):
   persistSession:true, autoRefreshToken:true, detectSessionInUrl:false. */
const SUPABASE_URL='https://oycurbgzzgfzilpflwks.supabase.co';
const SUPABASE_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im95Y3VyYmd6emdmemlscGZsd2tzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc2MjkwMDMsImV4cCI6MjA5MzIwNTAwM30.B9KujxSHzhzpKM_IhVvpTqImVPjF4Yrv3RKn6mgtqxg';
window.sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false
  }
});

/* Phase 18.27 — Resolve routing from authenticated database records. */

async function qfResolveRole(user){
  if(!user?.id) return null;

  try{
    const {data:verified,error:userError} =
      await sb.auth.getUser();

    if(userError || verified?.user?.id !== user.id){
      return null;
    }

    // Routing identity only. Privileged access requires MFA.
    const {data:admin,error:adminError} =
      await sb.from('admins')
        .select('id')
        .eq('auth_user_id',user.id)
        .eq('is_active',true)
        .maybeSingle();

    if(adminError) throw adminError;

    if(admin){
      return 'admin';
    }

    const {data:worker,error:workerError} =
      await sb.from('workers')
        .select('id')
        .eq('id',user.id)
        .maybeSingle();

    if(workerError) throw workerError;

    if(worker){
      return 'worker';
    }

    /* Incomplete professional/admin setup must not
       silently become a customer account. */

    if(
      ['worker','admin'].includes(
        verified.user.user_metadata?.role
      )
    ){
      return null;
    }

    return 'user';

  }catch(error){
    console.error(
      'QuickFix role verification failed:',
      error
    );

    return null;
  }
}

function qfDashboardPath(role){
  return {
    admin:'/admin.html',
    worker:'/worker-dashboard.html',
    user:'/index.html'
  }[role] || '/auth.html';
}

/* Revalidate access when restoring a page from
   the browser's Back/Forward cache. */

// Close the socket on document navigation (not ordinary tab switching).
// Existing persisted pageshow reload revalidates the session and subscriptions.
window.addEventListener('pagehide',()=>{
  const realtime=sb.realtime;

  if(!realtime || typeof realtime.disconnect!=='function') return;

  try{
    const closing=realtime.disconnect(1000,'Page navigation');

    if(closing && typeof closing.catch==='function'){
      closing.catch(error=>
        console.warn('Realtime disconnect failed:',error)
      );
    }
  }catch(error){
    console.warn('Realtime disconnect failed:',error);
  }
});

window.addEventListener('pageshow',event=>{
  if(event.persisted){
    window.location.reload();
  }
});

/* Worker route loading state. */

function qfRevealWorkerPage(){
  document.body.removeAttribute(
    'data-qf-access-pending'
  );
}

function qfWorkerAccessError(message){
  const messageEl=document.getElementById(
    'qfAccessMessage'
  );

  const retryEl=document.getElementById(
    'qfAccessRetry'
  );

  if(messageEl){
    messageEl.textContent=message;
  }

  if(retryEl){
    retryEl.hidden=false;
  }
}