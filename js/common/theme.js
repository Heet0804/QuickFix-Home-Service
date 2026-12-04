/* QuickFix — Remove legacy theme preferences */

(function(){
  'use strict';

  try {
    localStorage.removeItem('qf_theme');
    localStorage.removeItem('qf_admin_theme');
  } catch(e){}

  document.documentElement.style.colorScheme = 'light';

  var meta = document.querySelector('meta[name="theme-color"]');

  if(!meta){
    meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.appendChild(meta);
  }

  meta.setAttribute('content', '#faf8f3');
})();