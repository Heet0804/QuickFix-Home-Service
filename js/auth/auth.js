/* ===== QuickFix Auth Script — extracted from auth.html (Phase 5.2) ===== */

/* sb now comes from js/common/supabase.js, loaded before this file. */

let curRole='user',curForm='login';
let qfAuthBusy=false, qfAuthRedirecting=false;
let areasData=[];
let qfAuthAreasBusy=false;

const qfRecoveryMode =
  new URLSearchParams(location.search).get('recovery')==='1' ||
  new URLSearchParams(location.hash.slice(1)).get('type')==='recovery';

let qfRecoveryUserId=null;
let qfRecoveryBusy=false;
let qfRecoveryDone=false;

const LEFT_CONTENT={
  user:{tag:'For Homeowners',heading:'Find local<br/><span>home services</span>',desc:'Explore home services, compare quotations and try the booking process.',perks:['Browse 12 service categories','Live job tracking with OTP safety','Try simulated payments','Rate your experience after each job']},
  worker:{tag:'For Professionals',heading:'Get jobs that<br/><span>match your skill</span>',desc:'Receive job requests filtered by your skill and radius. Manage your availability.',perks:['Jobs matched to your exact skill','Set your own work radius','Manage shift availability','Track earnings after each job']}
};

/* ── AUTO-REDIRECT if already logged in ──────────────────────
   Restore the persisted Supabase session independently of the
   temporary profile cache. Dashboard pages rebuild their own
   profile cache from the authenticated account.
   ────────────────────────────────────────────────────────── */
(async()=>{
  if(qfRecoveryMode) return;

  const {data:{session},error}=await sb.auth.getSession();

  if(error || !session?.user) return;

  const role=await qfResolveRole(session.user);

  if(role){
    redirect(role);
  }else{
    showErr(
      'Could not verify your account. Please sign in again.'
    );
  }
})();

const params=new URLSearchParams(location.search);
setRole(params.get('role')||sessionStorage.getItem('qf_role')||'user');
setForm(params.get('form')==='signup'?'signup':'login');
if(!qfRecoveryMode) loadAreas();

async function loadAreas(){
  if(qfAuthAreasBusy) return;

  const sel=document.getElementById('swArea');
  const note=document.getElementById('swAreaStatus');
  const retry=document.getElementById('swAreaRetry');
  const previous=sel.value;

  qfAuthAreasBusy=true;
  areasData=[];
  sel.disabled=true;
  retry.style.display='none';

  sel.replaceChildren(new Option('Loading areas…',''));
  note.textContent='Loading service areas…';

  try{
    const {data,error}=await sb.from('areas')
      .select('id,name,lat,lng')
      .order('name',{ascending:true})
      .abortSignal(AbortSignal.timeout(10000));

    if(error) throw error;

    areasData=data||[];

    if(!areasData.length){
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

    areasData.forEach(a=>{
      sel.add(new Option(String(a.name),String(a.id)));
    });

    if(areasData.some(a=>String(a.id)===previous)){
      sel.value=previous;
    }

    sel.disabled=false;
    sel.classList.remove('err');
    note.textContent='';

  }catch(err){
    areasData=[];

    console.error('loadAreas:',err);

    sel.replaceChildren(
      new Option('Could not load areas','')
    );

    note.textContent='Could not load service areas. Please retry.';
    retry.style.display='inline-flex';

  }finally{
    qfAuthAreasBusy=false;
  }
}

function setRole(role){
  if(qfAuthBusy || qfAuthRedirecting) return;
  role=role==='worker'?'worker':'user';

  const qfMotion = curRole !== role && curForm === 'signup'
    ? qfBeginFormMotion() : null;
  curRole=role;
  sessionStorage.setItem('qf_role',role);

  document.getElementById('tabUser')
    .classList.toggle('on',role==='user');

  document.getElementById('tabWorker')
    .classList.toggle('on',role==='worker');

  updateLeftPanel(role);
  updateAuthText();

  if(curForm==='signup'){
    showSignupPanel(role);
  }

  hideErr();
  qfFinishFormMotion(qfMotion);
}
function setForm(form){
  if(qfAuthBusy || qfAuthRedirecting) return;
  const qfMotion = curForm !== form
    ? qfBeginFormMotion() : null;
  curForm=form;
  document.getElementById('ftLogin').classList.toggle('on',form==='login');
  document.getElementById('ftSignup').classList.toggle('on',form==='signup');
  document.getElementById('fLogin').classList.toggle('on',form==='login');
  if(form==='signup')showSignupPanel(curRole);
  else{document.getElementById('fSignupUser').classList.remove('on');document.getElementById('fSignupWorker').classList.remove('on');}
  updateAuthText();hideErr();
  qfFinishFormMotion(qfMotion);
}
function showSignupPanel(role){
  if(curForm!=='signup')return;
  document.getElementById('fLogin').classList.remove('on');
  document.getElementById('fSignupUser').classList.toggle('on',role==='user');
  document.getElementById('fSignupWorker').classList.toggle('on',role==='worker');
  if(role==='worker')toggleEmergencyField();
}
function toggleEmergencyField(){
  const skill=document.getElementById('swSkill').value;
  const grp=document.getElementById('swEmergGrp');
  const show=CONSTANTS.isEmergencyServiceCategory(skill);
  grp.style.display=show?'':'none';
  if(!show)document.getElementById('swEmerg').checked=false;
}
function updateLeftPanel(role){
  const c=LEFT_CONTENT[role];
  document.getElementById('leftMain').innerHTML=`<div class="left-tag">${c.tag}</div><p class="left-heading">${c.heading}</p><p class="left-desc">${c.desc}</p><ul class="left-perks">${c.perks.map(p=>`<li><div class="perk-ico">✓</div>${p}</li>`).join('')}</ul>`;
}
function updateAuthText(){
  const T={user:{login:'Welcome back',signup:'Create your account'},worker:{login:'Professional sign in',signup:'Join as a Professional'}};
  const S={user:{login:'Sign in to book services near you.',signup:'Set up your account in seconds.'},worker:{login:'Sign in to see job requests near you.',signup:'Register to start receiving local jobs.'}};
  document.getElementById('authTitle').textContent=T[curRole][curForm]||'Welcome';
  document.getElementById('authSub').textContent=S[curRole][curForm]||'';
}

/* ── LOGIN ── */
async function qfRunAuth(action,bid,tid,label){
  if(qfAuthBusy || qfAuthRedirecting) return;

  qfAuthBusy=true;
  document.getElementById(bid).disabled=true;

  try{
    await action();
  }catch(error){
    console.error('Authentication request failed:',error);
    showErr('Request failed. Please try again.');
  }finally{
    if(!qfAuthRedirecting){
      qfLoginStatus('close');
    }

    if(!qfAuthRedirecting){
      qfAuthBusy=false;
      setBtn(bid,tid,false,label);
    }else{
      document.getElementById(bid).disabled=true;
    }
  }
}

function doLogin(){
  return qfRunAuth(
    qfDoLoginImpl,'loginBtn','loginBtnTxt','Sign In →'
  );
}

function doSignup(role){
  if(role!=='user' && role!=='worker') return;

  return role==='user'
    ? qfRunAuth(
        ()=>qfDoSignupImpl(role),
        'signupUserBtn','suBtnTxt','Create Account →'
      )
    : qfRunAuth(
        ()=>qfDoSignupImpl(role),
        'signupWorkerBtn','swBtnTxt','Register as Professional →'
      );
}

async function qfCreateOrResumeSignup(email,pass,name,role){
  let response=await sb.auth.signUp({
    email,password:pass,options:{data:{name,role}}
  });

  const duplicate=response.error && (
    response.error.code==='user_already_exists' ||
    /already registered|already exists/i.test(response.error.message||'')
  );

  if(duplicate || (!response.error && !response.data?.session)){
    response=await sb.auth.signInWithPassword({
      email,password:pass
    });

    if(response.error){
      return {error:{
        message:'Confirm your email if required, then retry with the same email and password. Existing accounts should sign in.'
      }};
    }

    const uid=response.data?.user?.id;

    if(!uid || response.data.user.user_metadata?.role!==role){
      await sb.auth.signOut({scope:'local'});
      return {error:{
        message:'This account belongs to a different role. Sign in instead.'
      }};
    }

    const [admin,user,worker]=await Promise.all([
      sb.from('admins').select('id').eq('auth_user_id',uid).eq('is_active',true).maybeSingle(),
      sb.from('users').select('id').eq('id',uid).maybeSingle(),
      sb.from('workers').select('id').eq('id',uid).maybeSingle()
    ]);

    if(admin.error || user.error || worker.error ||
       admin.data || user.data || worker.data){
      await sb.auth.signOut({scope:'local'});
      return {error:{
        message:'Existing account or account verification unavailable. Sign in instead.'
      }};
    }
  }

  if(response.error) return response;

  if(!response.data?.session || !response.data?.user?.id ||
     response.data.session.user?.id!==response.data.user.id){
    return {error:{
      message:'Confirm your email and retry registration.'
    }};
  }

  return response;
}

async function qfDoLoginImpl(){
  hideErr();
  const email=document.getElementById('lEmail').value.trim();
  const pass=document.getElementById('lPass').value;
  if(!email)markErr('lEmail');
  if(!pass)markErr('lPass');
  if(!email||!pass){showErr('Please fill in all fields.');return;}
  if(!qfAuthEmailValid(email)){markErr('lEmail');showErr('Enter a valid email address.');return;}
  setBtn('loginBtn','loginBtnTxt',true,'Signing in…');
  qfLoginStatus('pending');

  const {data,error}=await sb.auth.signInWithPassword({email,password:pass});
  if(error){
    setBtn('loginBtn','loginBtnTxt',false,'Sign In →');
    if(error.message.includes('Invalid login'))showErr('Incorrect email or password.');
    else if(error.message.includes('not confirmed'))showErr('Please confirm your email first. Check your inbox.');
    else showErr(error.message);
    return;
  }

  const authRole=await qfResolveRole(data.user);

  if(!authRole){
    setBtn(
      'loginBtn',
      'loginBtnTxt',
      false,
      'Sign In →'
    );

    showErr(
      'Could not verify your account. Please try again.'
    );

    return;
  }

  if(authRole==='admin'){
    redirect('admin');
    return;
  }
  const {data:profile,error:pe}=authRole==='worker'
    ? await sb.from('workers').select('*').eq('id',data.user.id).single()
    : await sb.from('users').select('*').eq('id',data.user.id).single();
  if(pe||!profile){
    setBtn('loginBtn','loginBtnTxt',false,'Sign In →');
    await sb.auth.signOut({scope:'local'});
    showErr('Profile not found. Retry signup with the same email and password.');
    return;
  }

  /* Block login for a worker whose account is currently under a ban.
     The ban itself is set by admin.js's confirmBanWorker(). */
  if(authRole==='worker' && profile.banned_until && new Date(profile.banned_until) > new Date()){
    await sb.auth.signOut();
    setBtn('loginBtn','loginBtnTxt',false,'Sign In →');
    const until=new Date(profile.banned_until).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'});
    showErr(`🚫 This account has been suspended until ${until}. Please try again after that time.`);
    return;
  }

  /* One active session per professional: revoke every OTHER device.
     The old device notices via the check in worker/dashboard.js. */
  if(authRole==='worker'){
    try{ await sb.auth.signOut({scope:'others'}); }
    catch(e){ console.error('single-session signOut(others) failed:', e); }

    try{
      const {error} = await sb.rpc(
        'record_worker_session_activity',
        {p_event_type:'login'}
      );

      if(error) throw error;

    }catch(e){
      console.warn('Worker login activity recording failed:',e);
    }
  }

  const sess={
    id:    data.user.id,
    email: profile.email||email,
    name:  profile.name||'',
    phone: profile.phone||'',
    role:  authRole
  };

  if(authRole==='worker'){
    Object.assign(sess,{
      skill:        profile.skill||'',
      radius:       profile.radius||10,
      exp:          profile.exp||0,
      price:        profile.price||'',
      bio:          profile.bio||'',
      is_available: profile.is_available||false,
      emergency_available: profile.emergency_available||false,
      area:         profile.area||'',
      lat:          profile.lat||null,
      lng:          profile.lng||null
    });
  }

  sessionStorage.setItem('qf_user',JSON.stringify(sess));
  sessionStorage.setItem('qf_role',authRole);
  qfAuthRedirecting=true;
  qfLoginStatus('success',null,null,()=>redirect(authRole));
}

/* ── DOCUMENT UPLOAD PREVIEW ── */
function handleDocUpload(input){
  const file=input.files[0];
  const label=document.getElementById('swDocLabel');
  const nameEl=document.getElementById('swDocName');
  const mainEl=label.querySelector('.file-upload-main');

  const validationError=file ? validateWorkerImage(file) : null;

  if(!file || validationError){
    input.value='';
    label.classList.remove('has-file');
    nameEl.style.display='none';
    nameEl.textContent='';
    mainEl.textContent='Click to upload or drag & drop';

    if(validationError){
      showErr(validationError);
    }
    return;
  }

  hideErr();
  label.classList.add('has-file');
  nameEl.textContent='✅ '+file.name;
  nameEl.style.display='block';
  mainEl.textContent='File selected';
}

/* ── PROFILE PHOTO UPLOAD PREVIEW (separate from Government ID — same pattern) ── */
function handlePhotoUpload(input){
  const file=input.files[0];
  const label=document.getElementById('swPhotoLabel');
  const nameEl=document.getElementById('swPhotoName');
  const mainEl=label.querySelector('.file-upload-main');

  const validationError=file ? validateWorkerImage(file) : null;

  if(!file || validationError){
    input.value='';
    label.classList.remove('has-file');
    nameEl.style.display='none';
    nameEl.textContent='';
    mainEl.textContent='Click to upload or take a photo';

    if(validationError){
      showErr(validationError);
    }
    return;
  }

  hideErr();
  label.classList.add('has-file');
  nameEl.textContent='✅ '+file.name;
  nameEl.style.display='block';
  mainEl.textContent='Photo selected';
}

/* ── SIGNUP ── */
async function qfDoSignupImpl(role){
  hideErr();

  /* ── USER SIGNUP ── */
  if(role==='user'){
    const fname=document.getElementById('suFname').value.trim();
    const lname=document.getElementById('suLname').value.trim();
    const email=document.getElementById('suEmail').value.trim();
    const phone=document.getElementById('suPhone').value.trim();
    const pass =document.getElementById('suPass').value;
    const prefLang=document.getElementById('suLang').value||'en';

    if(!fname)markErr('suFname');
    if(!email)markErr('suEmail');
    if(!phone)markErr('suPhone');
    if(!pass) markErr('suPass');
    if(!fname||!email||!phone||!pass){showErr('Please fill in all required fields.');return;}
    if(pass.length<CONSTANTS.MIN_PASSWORD_LENGTH){showErr('Password must be at least 6 characters.');return;}

    if(!qfAuthEmailValid(email)){
      markErr('suEmail');
      showErr('Enter a valid email address.');
      return;
    }

    if(!qfAuthPhoneValid(phone)){
      markErr('suPhone');
      showErr('Enter a valid Indian mobile number.');
      return;
    }

    const name=(fname+' '+lname).trim();
    setBtn('signupUserBtn','suBtnTxt',true,'Creating account…');

    qfLoginStatus('pending','Creating account...','Setting up your profile...');
    const {data:a,error:ae}=await qfCreateOrResumeSignup(email,pass,name,'user');
    if(ae){
      setBtn('signupUserBtn','suBtnTxt',false,'Create Account →');
      showErr(ae.message.includes('already registered')?'Email already registered. Try signing in.':ae.message);
      return;
    }

    const {error:de}=await sb.from('users').insert({
      id:    a.user.id,
      email: email,
      name:  name,
      phone: phone,
      role:  'user',
      preferred_language: prefLang
    });
    if(de){
      setBtn('signupUserBtn','suBtnTxt',false,'Create Account →');
      showErr('Profile save failed. Retry registration with the same email and password.');
      await sb.auth.signOut({scope:'local'});
      return;
    }

    sessionStorage.setItem('qf_user',JSON.stringify({id:a.user.id,email,name,phone,role:'user'}));
    sessionStorage.setItem('qf_role','user');
    setBtn('signupUserBtn','suBtnTxt',false,'Create Account →');
    qfAuthRedirecting=true;
    qfLoginStatus('success','Account created!','Opening your dashboard...',()=>redirect('user'));

  /* ── WORKER SIGNUP ── */
  }else{
    const name  =document.getElementById('swName').value.trim();
    const email =document.getElementById('swEmail').value.trim();
    const phone =document.getElementById('swPhone').value.trim();
    const skill =document.getElementById('swSkill').value.trim();
    const radius=document.getElementById('swRadius').value.trim();
    const areaId=document.getElementById('swArea').value;
    const expVal=document.getElementById('swExp').value.trim();
    const pass  =document.getElementById('swPass').value;
    const prefLang=document.getElementById('swLang').value||'en';
    const emergencyAvailable=CONSTANTS.isEmergencyServiceCategory(skill)&&document.getElementById('swEmerg').checked;

    if(!name)  markErr('swName');
    if(!email) markErr('swEmail');
    if(!phone) markErr('swPhone');
    if(!skill) markErr('swSkill');
    if(!radius)markErr('swRadius');
    if(!areaId)markErr('swArea');
    if(!pass)  markErr('swPass');
    if(!name||!email||!phone||!skill||!radius||!areaId||!pass){showErr('Please fill in all required fields.');return;}
    if(pass.length<CONSTANTS.MIN_PASSWORD_LENGTH){showErr('Password must be at least 6 characters.');return;}
    if(!qfAuthEmailValid(email)){
      markErr('swEmail');
      showErr('Enter a valid email address.');
      return;
    }

    if(!qfAuthPhoneValid(phone)){
      markErr('swPhone');
      showErr('Enter a valid Indian mobile number.');
      return;
    }

    if(!Number.isInteger(Number(radius))||
       Number(radius)<1||Number(radius)>100){
      markErr('swRadius');
      showErr('Work radius must be a whole number from 1 to 100 km.');
      return;
    }

    const selectedArea=areasData.find(a=>String(a.id)===String(areaId));
    if(!selectedArea){markErr('swArea');showErr('Please select a valid area.');return;}

    const radiusInt=Number(radius);
    const expNumber=Number(expVal);

    if(!expVal||!Number.isFinite(expNumber)||expNumber<0||expNumber>80){
      markErr('swExp');
      showErr('Enter experience between 0 and 80 years, e.g. 0.5 or 3.');
      return;
    }

    const expInt=String(expNumber);

    /* Document validation */
    const docInput=document.getElementById('swDocFile');
    const docFile=docInput&&docInput.files[0]?docInput.files[0]:null;
    if(!docFile){showErr('Please upload a fictional sample ID image.');return;}

    const docValidationError=validateWorkerImage(docFile);
    if(docValidationError){
      showErr('Sample ID image: '+docValidationError);
      return;
    }

    /* Profile photo validation — separate mandatory field */
    const photoInput=document.getElementById('swPhotoFile');
    const photoFile=photoInput&&photoInput.files[0]?photoInput.files[0]:null;
    if(!photoFile){showErr('Please upload a profile photo.');return;}

    const photoValidationError=validateWorkerImage(photoFile);
    if(photoValidationError){
      showErr('Profile photo: '+photoValidationError);
      return;
    }

    setBtn('signupWorkerBtn','swBtnTxt',true,'Registering…');

    /* Phase 6.6: storage RLS policies on worker-documents and
       worker-photos both require role {authenticated} for INSERT.
       Uploading before signUp() meant every worker registration ran
       these uploads anonymously, which always violated RLS. Moved
       signUp() to run FIRST, so both uploads happen as the newly
       authenticated user. */

    /* Step 1: Create auth account */
    qfLoginStatus('pending','Creating account...','Setting up your profile...');
    const {data:a,error:ae}=await qfCreateOrResumeSignup(email,pass,name,'worker');
    if(ae){
      setBtn('signupWorkerBtn','swBtnTxt',false,'Register as Professional →');
      showErr(ae.message.includes('already registered')?'Email already registered. Try signing in.':ae.message);
      return;
    }

    const uid=a.user.id;

    /* Step 2: Upload document to Supabase Storage — now authenticated */
    let docUrl='',docFileName='';
    try{
      const compressedDoc = docFile;
      const ext=compressedDoc.name.split('.').pop().toLowerCase();
      docFileName='worker_'+uid+'.'+ext;
      const {error:uploadErr}=await sb.storage
        .from('worker-documents')
        .upload(docFileName,compressedDoc,{cacheControl:CONSTANTS.STORAGE_UPLOAD_CACHE_CONTROL,upsert:true});
      if(uploadErr)throw uploadErr;
      const {data:publicData}=sb.storage.from('worker-documents').getPublicUrl(docFileName);
      docUrl=publicData.publicUrl||'';
    }catch(uploadEx){
      console.error('Document upload error:', uploadEx?.message || uploadEx);
      showErr('Document upload failed. Retry using the same email and password.');
      setBtn('signupWorkerBtn','swBtnTxt',false,'Register as Professional →');
      await sb.auth.signOut({scope:'local'});
      return;
    }

    /* Step 2b: Upload Profile Photo — separate, customer-visible bucket.
       Deliberately NOT the same bucket as the Government ID document. */
    let photoUrl='';
    try{
      const compressedPhoto = await compressImageFile(photoFile);
      const pext=compressedPhoto.name.split('.').pop().toLowerCase();
      const photoFileName='profile_'+uid+'.'+pext;
      const {error:photoUploadErr}=await sb.storage
        .from('worker-photos')
        .upload(photoFileName,compressedPhoto,{cacheControl:CONSTANTS.STORAGE_UPLOAD_CACHE_CONTROL,upsert:true});
      if(photoUploadErr)throw photoUploadErr;
      const {data:photoPublicData}=sb.storage.from('worker-photos').getPublicUrl(photoFileName);
      photoUrl=photoPublicData.publicUrl||'';
    }catch(photoUploadEx){
      console.error("PHOTO UPLOAD ERROR:", photoUploadEx);
      showErr('Photo upload failed. Retry using the same email and password.');
      setBtn('signupWorkerBtn','swBtnTxt',false,'Register as Professional →');
      await sb.auth.signOut({scope:'local'});
      return;
    }

    /* Step 3: Insert into workers table ONLY — name, phone, skill, radius, exp, area/lat/lng all explicit */
    const {error:we}=await sb.from('workers').insert({
      id:           uid,
      name:         name,
      phone:        phone,
      skill:        skill,
      radius:       radiusInt,
      exp:          expInt,
      is_available: false,
      rating:       0,
      total_jobs:   0,
      emergency_available: emergencyAvailable,
      area:         selectedArea.name,
      lat:          selectedArea.lat,
      lng:          selectedArea.lng,
      document_url:  docUrl,
      document_name: docFileName,
      profile_photo_url: photoUrl,
      preferred_language: prefLang
    });
    if(we){
      setBtn('signupWorkerBtn','swBtnTxt',false,'Register as Professional →');
      /* The database blocks one phone number being used for both a customer
         and a professional account; show that case in plain words. */
      if(we.message && we.message.includes('already registered under a different account role')){
        showErr('This phone number is already linked to a customer account. A professional account must use a different phone number.');
      }else{
        showErr('Professional profile save failed: '+we.message);
      }

      await sb.auth.signOut({scope:'local'});
      return;
    }

    const sess={
      id:     uid,
      email:  email,
      name:   name,
      phone:  phone,
      role:   'worker',
      skill:  skill,
      radius: radiusInt,
      exp:    expInt,
      emergency_available: emergencyAvailable,
      area:   selectedArea.name,
      lat:    selectedArea.lat,
      lng:    selectedArea.lng
    };
    sessionStorage.setItem('qf_user',JSON.stringify(sess));
    sessionStorage.setItem('qf_role','worker');
    setBtn('signupWorkerBtn','swBtnTxt',false,'Register as Professional →');
    qfAuthRedirecting=true;
    qfLoginStatus('success','Account created!','Opening your dashboard...',()=>redirect('worker'));
  }
}

/* ── FORGOT PASSWORD ── */
async function forgotPassword(e){
  e.preventDefault();

  if(qfAuthBusy || qfAuthRedirecting || qfRecoveryMode) return;

  const email=document.getElementById('lEmail').value.trim();

  if(!qfAuthEmailValid(email)){
    markErr('lEmail');
    showErr('Enter your valid email address above first.');
    return;
  }

  qfAuthBusy=true;

  try{
    const redirectTo=location.origin+location.pathname+'?recovery=1';

    const {error}=await sb.auth.resetPasswordForEmail(email,{
      redirectTo
    });

    if(error) throw error;

    showToast('If an account exists, a reset link has been sent. Check your inbox.');

  }catch(error){
    showErr('Could not send the reset request. Please wait and try again.');
  }finally{
    qfAuthBusy=false;
  }
}

/* ── HELPERS ── */
function redirect(role){
  qfAuthRedirecting=true;

  let target=qfDashboardPath(role);

  const category=new URLSearchParams(
    location.search
  ).get('service');

  if(
    role==='user' &&
    CONSTANTS.SERVICE_CATEGORIES.includes(category)
  ){
    target+='?service='+encodeURIComponent(category);
  }

  window.location.replace(target);
}

function setBtn(bid,tid,loading,txt){
  document.getElementById(bid).disabled=loading;
  document.getElementById(bid).classList.toggle('loading',loading);
  document.getElementById(tid).innerHTML=loading?`<span class="spin"></span> ${txt}`:txt;
}

/* markErr now comes from js/common/utils.js, loaded before this file. */
/* showToast now comes from js/common/toast.js, loaded before this file. */
function showErr(msg){
  window.QFSound?.feedback('error');

  const b=document.getElementById('errBanner');
  b.textContent='⚠️ '+msg;
  b.style.display='flex';

  qfAnnounceToast(msg,true);
  b.scrollIntoView({behavior:'smooth',block:'nearest'});
}
function hideErr(){document.getElementById('errBanner').style.display='none';}

/* Pre-select a supported signup language from the browser language. */
function setDefaultLang(){
  const lang=(navigator.language||'en')
    .toLowerCase()
    .split('-')[0];

  const preferred=lang==='hi'?'hinglish':'en';

  ['suLang','swLang'].forEach(id=>{
    const el=document.getElementById(id);
    if(!el) return;

    const supported=Array.from(el.options).some(
      option=>option.value===preferred
    );

    el.value=supported?preferred:'en';
  });
}
setDefaultLang();

document.querySelectorAll('.finput,.fselect').forEach(el=>{
  el.addEventListener('input', ()=>el.classList.remove('err'));
  el.addEventListener('change',()=>el.classList.remove('err'));
});

async function qfInitRecovery(){
  qfRecoveryBusy=true;

  for(const selector of [
    '.role-toggle','.form-tabs','.divider','.social-btns'
  ]){
    document.querySelectorAll(selector).forEach(
      el=>el.style.display='none'
    );
  }

  for(const id of ['fLogin','fSignupUser','fSignupWorker']){
    document.getElementById(id).classList.remove('on');
  }

  document.getElementById('fRecovery').classList.add('on');
  document.getElementById('authTitle').textContent='Reset your password';
  document.getElementById('authSub').textContent='Verifying your password reset link…';

  const hash=new URLSearchParams(location.hash.slice(1));
  const query=new URLSearchParams(location.search);
  const accessToken=hash.get('access_token');
  const refreshToken=hash.get('refresh_token');
  const code=query.get('code');

  history.replaceState(null,'',location.pathname+'?recovery=1');

  let established=false;

  try{
    let result;

    if(hash.get('type')==='recovery' && accessToken && refreshToken){
      result=await sb.auth.setSession({
        access_token:accessToken,
        refresh_token:refreshToken
      });

    }else if(query.get('recovery')==='1' && code){
      result=await sb.auth.exchangeCodeForSession(code);

    }else{
      throw new Error('Missing recovery session');
    }

    if(result.error || !result.data?.session?.user?.id){
      throw new Error('Invalid recovery session');
    }

    established=true;

    const {data,error}=await sb.auth.getUser();

    if(error || data?.user?.id!==result.data.session.user.id){
      throw new Error('Recovery verification failed');
    }

    qfRecoveryUserId=data.user.id;

    document.getElementById('authSub').textContent=
      'Choose and confirm your new password.';

    document.getElementById('resetPasswordBtn').disabled=false;

  }catch(error){
    if(established){
      try{
        await sb.auth.signOut({scope:'local'});
      }catch(_){}
    }

    document.getElementById('authSub').textContent=
      'Request a new password reset link.';

    showErr('This password reset link is invalid or expired.');

  }finally{
    qfRecoveryBusy=false;
  }
}

async function qfExitRecovery(){
  if(qfRecoveryBusy) return;

  qfRecoveryBusy=true;

  try{
    if(qfRecoveryUserId){
      const {error}=await sb.auth.signOut({scope:'local'});
      if(error) throw error;
    }

    sessionStorage.removeItem('qf_user');
    sessionStorage.removeItem('qf_role');

    location.replace(location.pathname);

  }catch(error){
    showErr('Could not sign out. Please try returning to Sign In again.');
  }finally{
    qfRecoveryBusy=false;
  }
}

async function qfUpdateRecoveryPassword(){
  if(qfRecoveryBusy || qfRecoveryDone || !qfRecoveryUserId) return;

  const password=document.getElementById('resetPass').value;
  const confirm=document.getElementById('resetPassConfirm').value;

  if(password.length<CONSTANTS.MIN_PASSWORD_LENGTH || !password.trim()){
    markErr('resetPass');
    showErr('Password must be at least 6 characters.');
    return;
  }

  if(password!==confirm){
    markErr('resetPassConfirm');
    showErr('Passwords do not match.');
    return;
  }

  qfRecoveryBusy=true;
  hideErr();

  setBtn('resetPasswordBtn','resetPasswordTxt',true,'Updating…');

  try{
    const {data,error}=await sb.auth.getUser();

    if(error || data?.user?.id!==qfRecoveryUserId){
      qfRecoveryUserId=null;
      throw new Error('Recovery session expired');
    }

    const {error:updateError}=await sb.auth.updateUser({
      password
    });

    if(updateError) throw updateError;

    qfRecoveryDone=true;

    document.getElementById('resetPass').value='';
    document.getElementById('resetPassConfirm').value='';

    showToast('Password updated successfully.');

  }catch(error){
    showErr('Could not update password. Check the reset link and choose a new password.');
  }finally{
    qfRecoveryBusy=false;

    setBtn(
      'resetPasswordBtn',
      'resetPasswordTxt',
      false,
      'Update Password'
    );

    document.getElementById('resetPasswordBtn').disabled=
      qfRecoveryDone || !qfRecoveryUserId;
  }

  if(qfRecoveryDone) await qfExitRecovery();
}

if(qfRecoveryMode) void qfInitRecovery();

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


/* QUICKFIX_SMOOTH_FORM_CONTENT */

function qfBeginFormMotion() {
    const box = document.querySelector(".right .auth-box");

    if (
        !box ||
        !box.animate ||
        qfRecoveryMode ||
        document.readyState === "loading"
    ) return;

    const rect = box.getBoundingClientRect();

    const old = [
        ...box.querySelectorAll(
            "#fLogin,#fSignupUser,#fSignupWorker"
        )
    ]
    .filter(p => p.offsetHeight)
    .sort((a,b) =>
        getComputedStyle(b).opacity -
        getComputedStyle(a).opacity
    )[0];

    const state = old && {
        box,
        old,
        h: rect.height,
        top: old.getBoundingClientRect().top - rect.top,
        alpha: Number(getComputedStyle(old).opacity)
    };

    box.qfStop?.();

    if (!matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches) return state;
}

function qfFinishFormMotion(s) {
    if (!s) return;

    const { box, old, h, top, alpha } = s;

    const next = box.querySelector(
        "#fLogin.on,#fSignupUser.on,#fSignupWorker.on"
    );

    if (!next) return;

    const end = box.getBoundingClientRect().height;
    const list = [];

    const run = (node, frames, duration, delay = 0) => {
        const anim = node.animate(frames, {
            duration,
            delay,
            fill: "both",
            easing: "cubic-bezier(.37,0,.3,1)"
        });

        list.push(anim);
        return anim;
    };

    const swap = old !== next;
    const inert = old.inert;

    const resize = run(box, [
        {
            height: h + "px",
            position: "relative",
            overflow: "clip"
        },
        {
            height: end + "px",
            position: "relative",
            overflow: "clip"
        }
    ], 440);

    if (swap) {
        old.inert = true;

        const layer = {
            position: "absolute",
            left: "0px",
            right: "0px",
            top: top + "px"
        };

        const display = old.style.display;

        old.style.display = "block";

        old.qfRestore = () => {
            old.style.display = display;
            old.inert = inert;
            delete old.qfRestore;
        };

        const out = run(old, [
            { ...layer, opacity: alpha },
            { ...layer, opacity: 0 }
        ], 145);

        out.onfinish = () => {
            out.cancel();
            old.qfRestore?.();
        };
    }

    run(next, [
        { opacity: swap ? 0 : alpha },
        { opacity: 1 }
    ], 295, swap ? 145 : 0);

    box.qfStop = () => {
        for (const a of list) {
            a.onfinish = null;
            a.cancel();
        }

        old.qfRestore?.();
        delete box.qfStop;
    };

    resize.onfinish = box.qfStop;
}
