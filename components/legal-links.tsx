const S = { 'Privacy Policy': 'privacy', 'Terms & Conditions': 'terms', 'Cancellation & Refund Policy': 'refund-policy', 'Professional Agreement': 'professional-agreement', 'Contact & Grievance': 'contact', 'About Us': 'about' };

export default function LegalLinks() {
  return (
    <div data-qf-legal style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 .4rem' }}>
      <style id="qf-legal-css">{'footer:has(.footer-copy){display:flex;flex-direction:column;align-items:center}.footer-copy{order:2;width:100%;max-width:420px;border-top:1px solid rgba(128,128,128,.25);padding-top:.8rem;margin-top:.7rem}@media(max-width:600px){[data-qf-legal]{gap:0 6px!important;max-width:340px;margin:.4rem auto 0}[data-qf-legal] a{display:inline-block!important;min-height:0!important;line-height:44px!important;margin:0!important;padding:0 14px!important;font-size:.85rem;touch-action:manipulation}}'}</style>
      {Object.entries(S).map(([n, s]) => (
        <a key={s} href={'/' + s} style={{ margin: 0, padding: '.35rem .4rem', color: 'inherit', textDecoration: 'none' }}>{({ 'Privacy Policy': 'Privacy', 'Terms & Conditions': 'Terms', 'Cancellation & Refund Policy': 'Refunds', 'Contact & Grievance': 'Contact' } as Record<string, string>)[n] ?? n}</a>
      ))}
    </div>
  );
}