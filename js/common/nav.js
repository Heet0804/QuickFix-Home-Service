/* ===== QuickFix — Shared Mobile Nav Toggle (Phase 5.3.7.1) =====
   Plain classic script (no type="module", no import/export), same
   global-variable architecture as every other js/common/*.js file.

   Moved from js/worker/dashboard.js and js/worker/profile.js, where
   toggleMenu() and its nav-close listener were byte-identical (both
   operate on #navRight / #navOverlay). Must be loaded via a <script>
   tag before js/worker/dashboard.js and js/worker/profile.js.

   Not used by index.html — js/customer/index.js has its own
   toggleMenu() operating on #navLinks, a different implementation,
   left untouched — nor by admin.html, auth.html, or landing.html,
   none of which define this function. */
function toggleMenu(){
  document.getElementById('navRight').classList.toggle('open');
  document.getElementById('navOverlay').classList.toggle('on');
}
document.querySelectorAll('#navRight a, #navRight button').forEach(function(el){
  el.addEventListener('click', function(){
    document.getElementById('navRight').classList.remove('open');
    document.getElementById('navOverlay').classList.remove('on');
  });
});

;(() => {
    const menu = document.getElementById('navRight');
    const button = document.querySelector('.hbg');

    if (!menu || !button) return;

    let wasOpen = false;

    function qfSyncMobileMenuA11y() {
        const mobile = getComputedStyle(button).display !== 'none';
        const open = mobile && menu.classList.contains('open');

        if (mobile && !open && menu.contains(document.activeElement)) {
            button.focus({preventScroll:true});
        }

        menu.inert = mobile && !open;

        button.setAttribute('aria-expanded', String(open));
        button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');

        if (open && !wasOpen && button.matches(':focus-visible')) {
            menu.querySelector('.nav-close')?.focus({preventScroll:true});
        }

        wasOpen = open;
    }

    window.addEventListener('resize', qfSyncMobileMenuA11y);

    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || event.defaultPrevented ||
            document.querySelector('dialog[open]')) return;

        if (getComputedStyle(button).display === 'none' ||
            !menu.classList.contains('open')) return;

        toggleMenu();
        button.focus({preventScroll:true});
    });

    new MutationObserver(qfSyncMobileMenuA11y)
        .observe(menu, {
            attributes: true,
            attributeFilter: ['class']
        });

    qfSyncMobileMenuA11y();
})();
