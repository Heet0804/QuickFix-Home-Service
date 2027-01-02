/* QuickFix — Unified theme controller.
   Landing, auth and customer share a saved theme. Worker and admin remain independent.
   Runs synchronously in <head>, before any stylesheet, so there is no flash. */
(function(){
  'use strict';
  var root = document.documentElement;
  var cs = document.currentScript;
  var page = (cs && cs.getAttribute('data-page')) || 'default';
  var shared = ['landing','auth','customer'].indexOf(page) !== -1;
  var KEY = shared ? 'qf_theme_shared' : 'qf_theme_' + page;
  var legacy = ['qf_theme_' + page,'qf_theme_landing','qf_theme_customer','qf_theme_auth'];
  var COLORS = { dark:'#121212', light:'#faf8f3' };

  try {
    localStorage.removeItem('qf_theme');
    localStorage.removeItem('qf_admin_theme');
  } catch(e){}

  function read(){
    var v = null;
    try {
      v = localStorage.getItem(KEY);
      if (shared && v !== 'light' && v !== 'dark') {
        for (var j=0;j<legacy.length;j++) {
          var old = localStorage.getItem(legacy[j]);
          if (old === 'light' || old === 'dark') { v=old; break; }
        }
        if (v === 'light' || v === 'dark') localStorage.setItem(KEY,v);
      }
    } catch(e){}
    return v === 'light' ? 'light' : 'dark';
  }

  function apply(t){
    root.setAttribute('data-theme', t);
    root.style.colorScheme = t;
    root.style.colorScheme = 'only ' + t;

    // Advertise QuickFix themes before stylesheets and after theme changes.
    var schemeMeta = document.querySelector('meta[name="color-scheme"]');
    if (schemeMeta) {
      var supported = t === 'dark' ? 'dark light' : 'light dark';
      var explicit = supported + ' only';
      var canUseOnly = window.CSS && typeof window.CSS.supports === 'function'
        && window.CSS.supports('color-scheme', explicit);
      schemeMeta.setAttribute('content', canUseOnly ? explicit : supported);
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if(!meta){
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', COLORS[t]);
    var label = t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for(var i = 0; i < btns.length; i++){
      btns[i].setAttribute('aria-label', label);
      btns[i].setAttribute('title', label);
      btns[i].setAttribute('aria-pressed', String(t === 'dark'));
    }
  }

  function set(t){
    t = t === 'light' ? 'light' : 'dark';
    root.classList.add('qf-no-tr');
    apply(t);
    try { localStorage.setItem(KEY, t); } catch(e){}
    window.setTimeout(function(){ root.classList.remove('qf-no-tr'); }, 60);
  }

  function toggle(){
    set(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  }

  apply(read());

  document.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('[data-theme-toggle]') : null;
    if(b){ e.preventDefault(); toggle(); }
  });
  document.addEventListener('DOMContentLoaded', function(){ apply(read()); });
  window.addEventListener('pageshow', function(e){ if(e.persisted) apply(read()); });
  window.addEventListener('storage', function(e){ if(e.key === KEY) apply(read()); });

  window.QFTheme = { key:KEY, get:function(){ return root.getAttribute('data-theme'); }, set:set, toggle:toggle };
})();