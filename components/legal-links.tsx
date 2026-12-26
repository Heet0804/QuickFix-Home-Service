const S = { 'Privacy Policy': 'privacy', 'Terms & Conditions': 'terms', 'Cancellation & Refund Policy': 'refund-policy', 'Professional Agreement': 'professional-agreement', 'Contact & Grievance': 'contact', 'About Us': 'about' };

export default function LegalLinks() {
  return (
    <div data-qf-legal style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 .4rem' }}>
      <style id="qf-legal-css">{'@media(max-width:600px){[data-qf-legal]{display:grid!important;grid-template-columns:1fr 1fr;gap:2px 12px!important;width:100%;max-width:360px;margin:.6rem auto}[data-qf-legal] a{display:flex!important;align-items:center;justify-content:center;text-align:center;min-height:36px!important;line-height:1.3!important;margin:0!important;padding:.25rem!important}}'}</style>
      {Object.entries(S).map(([n, s]) => (
        <a key={s} href={'/' + s} style={{ margin: 0, padding: '.35rem .4rem', color: 'inherit', textDecoration: 'underline' }}>{n}</a>
      ))}
    </div>
  );
}