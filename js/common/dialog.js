/* ════════════════════════════════════════════════════════════
   js/common/dialog.js — popup replacements for alert() and confirm()
   showAlert(message, opts)   -> Promise (resolves when closed)
   showConfirm(message, opts) -> Promise<boolean>
   opts: { title, okText, cancelText, danger, icon }
   window.alert is routed here too, so no browser alert box appears. */
(function(){
  var queue=[], busy=false, root=null, lastFocus=null;
  var ICONS={
    alert:'<path d="M12 3.5 2.5 20h19L12 3.5Z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    check:'<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.3 2.5 2.5 4.5-5"/>',
    info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>',
    help:'<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.5a2.4 2.4 0 1 1 3.4 2.2c-.7.4-1.1.9-1.1 1.6M12 16.5v.01"/>'
  };

  function build(){
    if(root) return;
    root=document.createElement('div');
    root.className='qfd-bg';
    root.innerHTML=
      '<div class="qfd" role="dialog" aria-modal="true" aria-labelledby="qfdTitle" aria-describedby="qfdMsg">'+
        '<div class="qfd-ico" id="qfdIco" aria-hidden="true"></div>'+
        '<h3 id="qfdTitle"></h3>'+
        '<p id="qfdMsg"></p>'+
        '<div class="qfd-acts">'+
          '<button type="button" class="qfd-btn qfd-cancel" id="qfdCancel"></button>'+
          '<button type="button" class="qfd-btn qfd-ok" id="qfdOk"></button>'+
        '</div>'+
      '</div>';
    document.body.appendChild(root);
  }

  function guessIcon(msg){
    if(/fail|error|could not|couldn.t|unable|invalid|enter a valid|not applied|no .* uploaded/i.test(msg)) return 'alert';
    if(/^\s*(✅|saved|success)/i.test(msg)) return 'check';
    return 'info';
  }

  function run(){
    if(busy || !queue.length) return;
    busy=true;
    build();
    var job=queue.shift(), o=job.opts;
    var ok=root.querySelector('#qfdOk'), cancel=root.querySelector('#qfdCancel');
    var ic=o.icon||(job.confirm?'help':guessIcon(job.msg)), ico=root.querySelector('#qfdIco');
    if(ICONS[ic]) ico.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[ic]+'</svg>'; else ico.textContent=ic;
    root.querySelector('#qfdTitle').textContent=o.title||(job.confirm?'Please confirm':'Notice');
    var msg=root.querySelector('#qfdMsg');
    msg.classList.toggle('qf-checkout-lines',o.title==='Checkout Summary');
    msg.textContent=job.msg;
    if(o.title==='Checkout Summary'){
      msg.replaceChildren();
      job.msg.split('\n').forEach(function(line){
        var i=line.indexOf(':'), label=i<0?line:line.slice(0,i), val=i<0?'':line.slice(i+1).trim();
        var r=document.createElement('span'), a=document.createElement('span'), b=document.createElement('span');
        r.className=/^(Quotation|(?:Net|Total) payable)$/.test(label)?'qf-quote-heading':/^(Labour|Parts & material|Other|Negotiation discount)$/.test(label)?'qf-checkout-item':/^(Platform fee|Convenience fee)$/.test(label)?'qf-quote-fee':'';
        a.textContent=label;b.textContent=val;r.append(a,b);msg.append(r);
      });
    }
    ok.textContent=o.okText||(job.confirm?'Confirm':'OK');
    cancel.textContent=o.cancelText||'Cancel';
    cancel.style.display=job.confirm?'':'none';
    ok.className='qfd-btn qfd-ok'+(o.danger?' qfd-danger':'');
    root.classList.toggle('qfd-checkout-payment', !!(job.confirm && o.title==='Checkout Summary' && o.okText==='Continue to Payment'));
    lastFocus=document.activeElement;
    root.style.display='flex';
    (job.confirm && o.danger ? cancel : ok).focus();

    function done(v){
      root.style.display='none';
      document.removeEventListener('keydown',onKey,true);
      root.removeEventListener('click',onBg);
      ok.onclick=null; cancel.onclick=null;
      if(lastFocus && lastFocus.focus){ try{ lastFocus.focus(); }catch(e){} }
      busy=false;
      job.resolve(v);
      run();
    }
    function onKey(e){
      if(e.key==='Escape'){ e.preventDefault(); done(job.confirm?false:true); }
      else if(e.key==='Tab'){
        var btns=job.confirm?[cancel,ok]:[ok];
        var i=btns.indexOf(document.activeElement);
        e.preventDefault();
        btns[(i+(e.shiftKey?-1:1)+btns.length)%btns.length].focus();
      }
    }
    function onBg(e){ if(e.target===root) done(job.confirm?false:true); }
    ok.onclick=function(){ done(true); };
    cancel.onclick=function(){ done(false); };
    document.addEventListener('keydown',onKey,true);
    root.addEventListener('click',onBg);
  }

  function enqueue(msg,opts,isConfirm){
    return new Promise(function(resolve){
      queue.push({msg:String(msg==null?'':msg),opts:opts||{},confirm:isConfirm,resolve:resolve});
      run();
    });
  }

  window.showAlert=function(msg,opts){ return enqueue(msg,opts,false); };
  window.showConfirm=function(msg,opts){ return enqueue(msg,opts,true); };
  window.alert=function(msg){ window.showAlert(msg); };
})();