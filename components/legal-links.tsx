const COLS: [string, string, [string, string][]][] = [
  ['qf-c', 'Company', [['Book a Service', '/customer'], ['About Us', '/about'], ['Contact Us', '/contact']]],
  ['qf-p', 'Professionals', [['Join as Professional', '/auth.html?role=worker'], ['Pro Agreement', '/professional-agreement']]],
  ['qf-l', 'Legal', [['Privacy Policy', '/privacy'], ['Terms of Use', '/terms'], ['Refund Policy', '/refund-policy']]]
];

const css = '[data-qf-legal]{display:grid!important;grid-template-columns:1.5fr 1fr 1fr 1fr;grid-template-areas:"id c p l";gap:12px 24px;width:100%;max-width:960px;margin:0 auto;text-align:left;line-height:1.4;align-items:start}[data-qf-legal] .qf-id{grid-area:id;display:none}[data-qf-legal] .qf-c{grid-area:c}[data-qf-legal] .qf-p{grid-area:p}[data-qf-legal] .qf-l{grid-area:l}[data-qf-legal] strong{display:block;font-size:.8rem;margin-bottom:.25rem}[data-qf-legal] a{display:flex!important;align-items:center;min-height:26px!important;line-height:1.3!important;margin:0!important;padding:0!important;color:inherit;text-decoration:none;font-size:.78rem;touch-action:manipulation}footer:has(.footer-copy){display:flex;flex-direction:column;align-items:center;padding:1.25rem 1.25rem .8rem!important}footer:has(.footer-copy)>:not([data-qf-legal]):not(.footer-copy){display:none}footer:has(.footer-copy) .qf-id{display:block}footer:has(.footer-copy) .qf-id strong{font-size:1rem}.footer-copy{order:2;width:100%;max-width:960px;text-align:left;border-top:1px solid rgba(128,128,128,.25);margin:.8rem 0 0!important;padding-top:.6rem;font-size:.72rem}@media(max-width:700px){[data-qf-legal]{grid-template-columns:1fr 1fr;grid-template-areas:"id id" "c l" "p l";max-width:380px}[data-qf-legal] a{min-height:34px!important}.footer-copy{max-width:380px}}';

export default function LegalLinks() {
  return (
    <div data-qf-legal>
      <style id="qf-scope">{'body:has([id^="page-"].page):not(:has(#page-home.on)) footer{display:none!important}.left-footer [data-qf-legal]{display:none!important}'}</style>
      <style>{css}</style>
      <style id="qf-desk">{'@media(min-width:701px){footer{--qf-link:rgba(255,255,255,.92)}[data-theme="dark"] footer{--qf-link:var(--text)}footer:has(.footer-copy){padding:0!important}footer:has(.footer-copy) [data-qf-legal]{grid-template-columns:1fr repeat(3,max-content);grid-template-areas:"id p c l";gap:0 clamp(28px,5vw,80px);max-width:1180px;padding:2.25rem 2rem 1.75rem}footer:has(.footer-copy) .qf-id strong{font-size:2.1rem}footer:has(.footer-copy) .qf-id span{display:block;margin-top:.4rem}[data-qf-legal] .qf-c strong,[data-qf-legal] .qf-p strong,[data-qf-legal] .qf-l strong{font-size:.72rem;font-weight:500;opacity:.6;margin-bottom:.5rem}[data-qf-legal] a{color:var(--qf-link);font-size:.84rem;font-weight:500;min-height:30px!important}[data-qf-legal] a:hover{text-decoration:underline}.footer-copy{max-width:none!important;margin:0!important;padding:.7rem 1rem!important;background:transparent;text-align:center!important}}'}</style>
      <style id="qf-polish">{'@media(min-width:701px){footer:has(.footer-copy) [data-qf-legal]{grid-template-areas:"id c p l"}}@media(max-width:700px){[data-qf-legal] .qf-id{margin-bottom:.8rem!important}footer [data-qf-legal] a{color:rgba(255,255,255,.88)}[data-theme="dark"] footer [data-qf-legal] a{color:var(--text)}[data-qf-legal]{grid-template-areas:"id id" "c l" "p p"}[data-qf-legal] .qf-p{display:grid;grid-template-columns:1fr 1fr;column-gap:20px;margin-top:.4rem}[data-qf-legal] .qf-p strong{grid-column:1/-1}}'}</style>
      <div className="qf-id"><strong>QuickFix</strong><span>Home services, booked simply.</span></div>
      {COLS.map(([cls, title, links]) => (
        <div key={cls} className={cls}>
          <strong>{title}</strong>
          {links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
        </div>
      ))}
    </div>
  );
}