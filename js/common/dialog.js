/* ════════════════════════════════════════════════════════════
   js/common/dialog.js — popup replacements for alert() and confirm()
   showAlert(message, opts)   -> Promise (resolves when closed)
   showConfirm(message, opts) -> Promise<boolean>
   opts: { title, okText, cancelText, danger, icon }
   window.alert is routed here too, so no browser alert box appears. */
(function(){
  var queue=[], busy=false, root=null, lastFocus=null;

  var CSS=`
.qfd-bg{position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:1rem;background:rgba(10,12,16,.55);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.qfd{width:100%;max-width:380px;background:var(--surface,#fff);color:var(--text,#1e150a);border:1px solid var(--border,#e5e0d8);border-radius:16px;padding:1.4rem 1.3rem 1.1rem;box-shadow:0 18px 50px rgba(0,0,0,.28);text-align:center;animation:qfdIn .16s ease-out}
.qfd-ico{font-size:1.9rem;line-height:1;margin-bottom:.55rem}
.qfd h3{margin:0 0 .4rem;font-size:1.05rem;font-weight:700}
.qfd p{margin:0 0 1.1rem;font-size:.88rem;line-height:1.55;color:var(--text2,#5a5044);white-space:pre-line;overflow-wrap:anywhere;max-height:45vh;overflow:auto}
.qfd-acts{display:flex;gap:.6rem}
.qfd-btn{flex:1;min-height:44px;border-radius:10px;font-size:.9rem;font-weight:600;cursor:pointer;border:1px solid var(--border,#ddd);background:var(--surface2,#f4f1ec);color:var(--text,#1e150a)}
.qfd-ok{background:var(--brand,#b5651d);border-color:transparent;color:#fff}
.qfd-ok.qfd-danger{background:var(--danger,#d64545)}
.qfd-btn:focus-visible{outline:2px solid var(--brand,#b5651d);outline-offset:2px}
@keyframes qfdIn{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:none}}`;

  function build(){
    if(root) return;
    var st=document.createElement('style');
    st.textContent=CSS;
    document.head.appendChild(st);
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
    if(/fail|error|could not|couldn.t|unable|invalid|enter a valid|not applied|no .* uploaded/i.test(msg)) return '⚠️';
    if(/^\s*(✅|saved|success)/i.test(msg)) return '✅';
    return 'ℹ️';
  }

  function run(){
    if(busy || !queue.length) return;
    busy=true;
    build();
    var job=queue.shift(), o=job.opts;
    var ok=root.querySelector('#qfdOk'), cancel=root.querySelector('#qfdCancel');
    root.querySelector('#qfdIco').textContent=o.icon||(job.confirm?'❓':guessIcon(job.msg));
    root.querySelector('#qfdTitle').textContent=o.title||(job.confirm?'Please confirm':'Notice');
    root.querySelector('#qfdMsg').textContent=job.msg;
    ok.textContent=o.okText||(job.confirm?'Confirm':'OK');
    cancel.textContent=o.cancelText||'Cancel';
    cancel.style.display=job.confirm?'':'none';
    ok.className='qfd-btn qfd-ok'+(o.danger?' qfd-danger':'');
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