/* ===== QuickFix Landing Script — extracted from landing.html (Phase 5.2) ===== */

/* sb now comes from js/common/supabase.js, loaded before this file. */

/* Restore existing customer and professional sessions on entry. */
(async()=>{
  try{
    const {data:{session},error} =
      await sb.auth.getSession();

    if(error || !session?.user) return;

    const role=await qfResolveRole(session.user);

    if(role==='user' || role==='worker'){
      window.location.replace(
        qfDashboardPath(role)
      );
    }

  }catch(err){
    console.warn('Session restoration failed:',err);
  }
})();

const params=new URLSearchParams(location.search);
if(params.get('role'))sessionStorage.setItem('qf_role',params.get('role'));

if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
   'IntersectionObserver' in window){

  const obs=new IntersectionObserver((entries,observer)=>{

    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('on');
        observer.unobserve(entry.target);
      }
    });

  },{threshold:.15});

  document.querySelectorAll('.reveal').forEach(el=>{
    el.classList.add('qf-reveal-ready');
    obs.observe(el);
  });
}

(function(){
  const toggle=document.getElementById('navToggle');
  const panel=document.getElementById('navRight');
  const overlay=document.getElementById('navOverlay');
  if(toggle&&panel&&overlay){
    const closeMenu=()=>{panel.classList.remove('open');overlay.classList.remove('open');toggle.classList.remove('active');toggle.setAttribute('aria-expanded','false');};
    const openMenu=()=>{panel.classList.add('open');overlay.classList.add('open');toggle.classList.add('active');toggle.setAttribute('aria-expanded','true');};
    toggle.addEventListener('click',()=>{panel.classList.contains('open')?closeMenu():openMenu();});
    overlay.addEventListener('click',closeMenu);
    panel.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
    window.addEventListener('resize',()=>{if(window.innerWidth>900)closeMenu();});
  }
})();

(function(){
  const logo=document.querySelector('.logo');
  if(!logo)return;
  let count=0,timer=null;
  logo.addEventListener('click',function(e){
    if(!e.shiftKey){count=0;if(timer){clearTimeout(timer);timer=null;}return;}
    e.preventDefault();
    count++;
    if(timer)clearTimeout(timer);
    /* Phase 5.6.1: was a hardcoded 2000 — now CONSTANTS.LOGO_EASTER_EGG_WINDOW_MS */
    timer=setTimeout(()=>{count=0;timer=null;},CONSTANTS.LOGO_EASTER_EGG_WINDOW_MS);
    if(count===3){
      count=0;
      clearTimeout(timer);
      timer=null;
      try{ sessionStorage.setItem("qf_admin_entry_v1",String(Date.now())); }catch(e){} window.location.href="/admin.html";
    }
  });
})();