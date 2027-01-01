/* QuickFix Phase 6 - Warranty and customer protection */
(function(){
  'use strict';

  const states={
    submitted:'Awaiting admin review',
    approved:'Rework approved',
    rework_reported:'Awaiting customer confirmation',
    needs_review:'Further review required',
    resolved:'Resolved',
    rejected:'Not covered'
  };

  const actions={
    approve:'Approve free rework',
    reject:'Reject warranty claim',
    admin_resolve:'Resolve after verification',
    report_reworked:'Report rework completed',
    report_unavailable:'Unable to complete rework',
    confirm_fixed:'Confirm issue fixed',
    report_not_fixed:'Issue still not fixed'
  };

  function el(tag,text,cls){
    const node=document.createElement(tag);
    if(text!==undefined&&text!==null)node.textContent=String(text);
    if(cls)node.className=cls;
    return node;
  }

  function allowed(role,status){
    if(role==='admin'){
      if(status==='submitted')return ['approve','reject'];
      if(status==='needs_review')return ['approve','reject','admin_resolve'];
      if(status==='rework_reported')return ['admin_resolve'];
    }
    if(role==='worker'&&status==='approved'){
      return ['report_reworked','report_unavailable'];
    }
    if(role==='customer'&&status==='rework_reported'){
      return ['confirm_fixed','report_not_fixed'];
    }
    return [];
  }

  function date(v){
    return v?new Date(v).toLocaleString('en-IN'):'Not available';
  }

  function eligible(b){
    const end=Date.parse(b.completed_at||'')+168*3600000;
    if(!b.worker_id||b.status!=='Completed'||!Number.isFinite(end)||
       Date.now()<Date.parse(b.completed_at)||Date.now()>end||
       b.workload_revision?.state==='pending')return false;

    return b.payment_method==='cash'||
      (b.payment_method==='gpay'&&(b.price===0||!!b.qf_paid_at))||
      (b.payment_method==='Service Pass'&&(b.pass_used===true||b.pass_id!=null));
  }

  window.qfMountWarranty=function(role,userId,anchor,placement,bookingId){
    const scoped=role==='customer'?String(bookingId||''):'';
    if(!anchor)return;
    const id='qfWarrantyPanel-'+role;

    let existing=document.getElementById(id);

    if(existing&&(existing.dataset.owner!==userId||(existing.dataset.bookingId||'')!==scoped)){
      existing.remove();
      existing=null;
    }

    if(existing){
      if(!existing.open&&typeof existing.refreshWarranty==='function'){
        void existing.refreshWarranty(false);
      }
      return;
    }

    const panel=el(role==='admin'?'section':'details');
    if(role==='admin')panel.className='qf-admin-warranty';
    if(role==='worker')panel.className='qf-worker-warranty';
    panel.id=id;
    panel.dataset.owner=userId;
    panel.dataset.bookingId=scoped;
    if(scoped){panel.hidden=true;panel.className='cbox';}
    panel.style.margin='16px 0';

    const summary=el('summary',role==='admin'?'Warranty claims':(scoped?'7-Day Service Warranty':'7-day rework warranty'),
      role==='admin'?'sec-title':'');
    summary.style.cursor='pointer';
    if(role==='admin')summary.hidden=true;

    const intro=el('p',role==='customer'
      ?(scoped?'Request rework for an eligible service issue within 7 days. Approved rework has no additional labour charge.':'Request support within 7 days of completing an eligible QuickFix booking. Approved rework of the original service issue has no additional labour or visiting fee.')
      :role==='worker'
        ?'Approved rework of the original issue is free of additional labour charges.'
        :'Review original service defects and coordinate approved rework without additional labour or visiting charges.');

    const controls=el('div',null,role==='admin'?'fbar qf-case-controls':role==='worker'?'qf-warranty-controls':'actionrow');
    controls.style.display='flex';
    controls.style.flexWrap='wrap';
    controls.style.gap='8px';

    const status=el('p',null,role==='admin'?'qf-case-status':'');
    status.setAttribute('role','status');

    const list=el('div');
    const newClaims=el('div');

    const filter=el('select');
    filter.setAttribute('aria-label','Filter warranty claims');

    for(const [value,label] of [['all','All claims'],['open','Active claims'],['closed','Closed claims']]){
      const o=el('option',label);
      o.value=value;
      filter.append(o);
    }
    filter.value=role==='customer'?'all':'open';

    if(role==='customer')filter.className='fselect';
    if(role==='worker')filter.className='qreq-input';

    const secondary=role==='worker'?'mbtn-secondary':'btn bo';
    const primary=role==='worker'?'mbtn-primary':role==='admin'?'btn bt':'btn bp';
    const cardClass=role==='worker'?'job-card':role==='customer'?'cbox':'tablewrap';

    let offset=0,total=0,loading=false,lastLoad=0,actionBusy=false;
    const limit=20;

    function button(label,handler,cls=secondary){
      const b=el('button',label,cls);
      b.type='button';
      b.addEventListener('click',handler);
      return b;
    }

    const refresh=button('Refresh',()=>void load(true));
    const prev=button('Previous',()=>{
      offset=Math.max(0,offset-limit);
      void load(true);
    });
    const next=button('Next',()=>{
      if(offset+limit<total){
        offset+=limit;
        void load(true);
      }
    });

    prev.disabled=true;
    next.disabled=true;

    filter.addEventListener('change',()=>{
      offset=0;
      void load(true);
    });

    if(scoped){controls.hidden=true;controls.style.display='none';}
    else controls.append(filter,refresh,prev,next);
    panel.append(summary,intro,controls,status,newClaims,list);
    if(scoped){
      panel.className='qf-scoped-warranty-ui';
      panel.style.cssText='margin:14px 0 0;padding:14px 0 0;border:0;border-top:1px solid var(--border);background:transparent;color:var(--text);font-size:.88rem;line-height:1.5';
      panel.open=true;
      summary.style.cssText='font-size:.95rem;font-weight:700;list-style:none;cursor:default;color:var(--text)';
      summary.textContent='7-Day Service Warranty';
      summary.addEventListener('click',e=>e.preventDefault());
      intro.style.display='none';
      controls.style.display='none';

      const observer=new MutationObserver(()=>{
        newClaims.querySelectorAll('details').forEach(card=>{
          if(card.dataset.qfCompact)return;
          card.dataset.qfCompact='1';
          card.className='';
          card.style.cssText='background:transparent;border:0;padding:0;margin:10px 0 0';
          const heading=card.querySelector('summary');
          const form=card.querySelector('form');
          if(!heading||!form)return;

          const deadline=Array.from(card.querySelectorAll('p')).find(p=>p.textContent.includes('Warranty deadline'));
          if(deadline){
            deadline.style.cssText='font-size:.8rem;color:var(--text2);margin:4px 0 10px';
            card.before(deadline);
          }

          heading.style.cssText='display:block;list-style:none;border:1px solid var(--brand);border-radius:9px;padding:11px;text-align:center;font-size:.85rem;font-weight:600;color:var(--brand);cursor:pointer';
          heading.textContent='Request Rework';
          card.open=false;

          heading.addEventListener('click',e=>{
            e.preventDefault();
            const dialog=document.createElement('dialog');
            dialog.style.cssText='width:min(90vw,440px);max-height:85dvh;overflow:auto;border:1px solid var(--border);border-radius:14px;padding:20px;background:var(--bg);color:var(--text);font:inherit';
            const title=document.createElement('h3');
            title.textContent='Request Rework';
            title.style.margin='0 0 16px';
            const close=document.createElement('button');
            close.type='button';
            close.className='btn bo';
            close.textContent='Close';
            close.style.cssText='width:100%;margin-top:12px';
            close.onclick=()=>dialog.close();
            
            const submit=form.querySelector('button[type="submit"]');
            const actions=document.createElement('div');
            actions.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px';

            if(submit){
              submit.textContent='Request Rework';
              submit.style.cssText='width:100%;min-height:42px;margin:0;padding:10px 6px;font-size:.85rem;text-align:center;display:flex;align-items:center;justify-content:center';
              close.style.cssText='width:100%;min-height:42px;margin:0;padding:10px 6px;font-size:.85rem;text-align:center;display:flex;align-items:center;justify-content:center';
              actions.append(close,submit);
              form.append(actions);
              dialog.append(title,form);
            }else{
              dialog.append(title,form,close);
            }

            dialog.onclose=()=>{
              card.append(form);
              dialog.remove();
              heading.focus();
            };
            document.body.append(dialog);
            dialog.showModal();
          });
        });
      });
      observer.observe(newClaims,{childList:true,subtree:true});
    }

    if(scoped){
        intro.hidden=true;
        intro.style.display='none';
        panel.style.margin='10px 0 0';
        panel.style.padding='10px 12px';
    }

    if(placement==='before')anchor.before(panel);
    else if(placement==='after')anchor.after(panel);
    else anchor.append(panel);

    function line(parent,label,value){
      if(value===null||value===undefined||value==='')return;
      const p=el('p');
      p.append(el('strong',label+': '),document.createTextNode(String(value)));
      parent.append(p);
    }

    function textarea(label,min){
      const group=el('div',null,'fg');
      const l=el('label',label,'flabel');
      const input=el('textarea');
      input.className=role==='worker'?'qreq-input':'finput';
      input.rows=3;
      input.minLength=min;
      input.maxLength=1500;
      input.required=min>0;
      l.append(input);
      group.append(l);
      return {group,input};
    }

    function updateControls(){
      refresh.disabled=filter.disabled=loading||actionBusy;
      prev.disabled=loading||actionBusy||offset===0;
      next.disabled=loading||actionBusy||offset+limit>=total;
      if(role==='worker'){prev.hidden=offset===0;next.hidden=offset+limit>=total;}
    }

    async function mutate(rpc,args,feedback,submit){
      if(actionBusy)return;
      actionBusy=true;
      submit.disabled=true;
      updateControls();

      try{
        const {data,error}=await sb.rpc(rpc,args);
        if(error)throw error;
        if(data?.success===false)throw Error(data.message||data.error||'Request failed.');
        feedback.textContent='Saved successfully.';
        actionBusy=false;
        await load(true);
      }catch(e){
        feedback.textContent=e.message||'Could not save warranty request.';
      }finally{
        actionBusy=false;
        submit.disabled=false;
        updateControls();
      }
    }

    function makeClaimCard(c,names){
      const card=el('article',null,cardClass);
      card.style.padding='12px';
      card.style.margin='8px 0';

      const detail=el('details');
      detail.append(el('summary',(c.service||'Service')+' - '+(states[c.status]||c.status)));

      line(detail,'Booking ID',c.booking_id);
      line(detail,'Issue reported',c.description);
      line(detail,'Claim submitted',date(c.created_at));
      line(detail,'Warranty deadline',date(c.warranty_expires_at));

      if(role==='admin'){
        line(detail,'Customer',names.customers[c.customer_id]||c.customer_id);
        line(detail,'Professional',names.workers[c.worker_id]||c.worker_id);
      }

      line(detail,'Admin decision / arrangements',c.admin_note);
      line(detail,'Professional response',c.worker_note);
      line(detail,'Customer response',c.customer_note);
      line(detail,'Last updated',date(c.updated_at));

      if(['approved','rework_reported','needs_review'].includes(c.status)){
        detail.append(el('p','Approved original-issue rework: no additional labour or visiting fee.'));
      }

      const audit=el('div');
      detail.append(button('View claim history',async()=>{
        audit.textContent='Loading history...';
        try{
          const {data,error}=await sb.from('qf_warranty_history')
            .select('actor_role,action,note,created_at')
            .eq('claim_id',c.id)
            .order('created_at',{ascending:false})
            .limit(50);

          if(error)throw error;

          audit.replaceChildren();

          for(const h of data||[]){
            const entry=el('div');
            line(entry,h.actor_role+' - '+date(h.created_at),actions[h.action]||h.action);
            line(entry,'Note',h.note);
            audit.append(entry);
          }

          if(!data?.length)audit.textContent='No history available.';
        }catch(e){
          audit.textContent=e.message||'Could not load history.';
        }
      }),audit);

      const options=allowed(role,c.status);

      if(options.length){
        const form=el('form');
        const select=el('select');

        select.className=role==='worker'?'qreq-input':'fselect';
        select.setAttribute('aria-label','Warranty action');
        select.required=true;

        const placeholder=el('option','Choose action');
        placeholder.value='';
        select.append(placeholder);

        for(const action of options){
          const option=el('option',actions[action]);
          option.value=action;
          select.append(option);
        }

        const note=textarea(
          role==='admin'?'Decision and rework arrangements (shared with both parties)':'Response',
          5
        );

        select.addEventListener('change',()=>{
          note.input.required=select.value!=='confirm_fixed';
          note.input.minLength=select.value==='confirm_fixed'?0:5;
        });

        const feedback=el('p');
        feedback.setAttribute('role','status');

        const submit=el('button','Submit response',primary);
        submit.type='submit';

        form.append(select,note.group,submit,feedback);

        form.addEventListener('submit',e=>{
          e.preventDefault();
          if(!form.reportValidity())return;
          if(!window.confirm('Confirm this warranty action?'))return;

          void mutate('qf_update_warranty',{
            p_claim_id:c.id,
            p_action:select.value,
            p_note:note.input.value.trim()
          },feedback,submit);
        });

        detail.append(form);
      }

      card.append(detail);
      return card;
    }

    async function loadCandidates(){
      newClaims.replaceChildren();
      if(role!=='customer')return;

      let bookingQuery=sb.from('bookings')
        .select('id,service,status,worker_id,completed_at,payment_method,price,qf_paid_at,pass_used,pass_id,workload_revision')
        .eq('user_id',userId)
        .eq('status','Completed')
        .gte('completed_at',new Date(Date.now()-168*3600000).toISOString())
        .order('completed_at',{ascending:false})
        .limit(100);
      if(scoped)bookingQuery=bookingQuery.eq('id',scoped);
      const {data,error}=await bookingQuery;

      if(error)throw error;

      const candidates=(data||[]).filter(eligible);
      if(!candidates.length)return;

      const existing=await sb.from('qf_warranty_claims')
        .select('booking_id')
        .in('booking_id',candidates.map(b=>b.id));

      if(existing.error)throw existing.error;

      const claimed=new Set((existing.data||[]).map(x=>x.booking_id));
      const available=candidates.filter(b=>!claimed.has(b.id));

      if(!available.length)return;

      if(!scoped)newClaims.append(el('strong','Eligible completed bookings'));

      for(const b of available){
        const card=el('details',null,'cbox');
        card.append(el('summary',scoped?'Request Rework':(b.service||'Service')+' - Request rework'));
        line(card,'Warranty deadline',date(new Date(Date.parse(b.completed_at)+168*3600000)));

        const form=el('form');
        const issue=textarea('Describe the original service issue',10);
        const submit=el('button','Request warranty rework','btn bp');
        submit.type='submit';

        const feedback=el('p');
        feedback.setAttribute('role','status');

        form.append(issue.group,submit,feedback);

        form.addEventListener('submit',e=>{
          e.preventDefault();
          if(!form.reportValidity())return;

          void mutate('qf_request_warranty',{
            p_booking_id:b.id,
            p_description:issue.input.value.trim()
          },feedback,submit);
        });

        card.append(form);
        newClaims.append(card);
      }
    }

    async function load(force=false){
      if(loading||actionBusy||!panel.isConnected)return;
      if(!force&&Date.now()-lastLoad<30000)return;

      loading=true;
      lastLoad=Date.now();
      updateControls();
      status.textContent='Loading warranty claims...';

      try{
        let query=sb.from('qf_warranty_claims').select('*',{count:'exact'});

        if(role==='customer')query=query.eq('customer_id',userId);
        if(scoped)query=query.eq('booking_id',scoped);
        if(role==='worker')query=query.eq('worker_id',userId);

        if(filter.value==='open'){
          query=query.in('status',['submitted','approved','rework_reported','needs_review']);
        }
        if(filter.value==='closed'){
          query=query.in('status',['resolved','rejected']);
        }

        const {data,error,count}=await query
          .order('created_at',{ascending:false})
          .range(offset,offset+limit-1);

        if(error)throw error;
        if(!panel.isConnected)return;

        const records=data||[];
        total=count||0;

        if(!records.length&&offset>0){
          offset=Math.max(0,Math.floor(Math.max(0,total-1)/limit)*limit);
          loading=false;
          return await load(true);
        }

        const names={customers:{},workers:{}};

        if(role==='admin'&&records.length){
          const cr=await sb.from('users').select('id,name')
            .in('id',[...new Set(records.map(r=>r.customer_id))]);

          const wr=await sb.from('workers').select('id,name')
            .in('id',[...new Set(records.map(r=>r.worker_id))]);

          for(const x of cr.data||[])names.customers[x.id]=x.name;
          for(const x of wr.data||[])names.workers[x.id]=x.name;
        }

        list.replaceChildren(...records.map(c=>makeClaimCard(c,names)));

        if(!records.length&&!scoped){
          if(role==='admin'){
            const wrap=el('div',null,'tablewrap');
            const empty=el('div',null,'empty');
            empty.append(el('div','No matching warranty claims','empty-title'));
            wrap.append(empty);
            list.append(wrap);
          }else list.append(el('p',role==='worker'?'No warranty claims for this filter.':'No matching warranty claims.',role==='worker'?'qf-warranty-empty':''));
        }

        await loadCandidates();
        if(scoped)panel.hidden=!records.length&&!newClaims.childElementCount;

        status.textContent=scoped?'':role==='worker'?(total?total+' claim'+(total===1?'':'s'):''):records.length+' shown / '+total+' claims';
        summary.textContent=(role==='admin'?'Warranty claims':(scoped?'7-Day Service Warranty':'7-day rework warranty'))+
          (total?' ('+total+')':'');

      }catch(e){
        list.replaceChildren();
        newClaims.replaceChildren();
        if(scoped)panel.hidden=false;
        status.textContent=e.message||'Unable to load warranty claims.';
      }finally{
        loading=false;
        updateControls();
      }
    }

    panel.refreshWarranty=load;

    panel.addEventListener('toggle',()=>{
      if(panel.open)void load(false);
    });

    void load(true);
  };
})();