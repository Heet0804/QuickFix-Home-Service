const COLS: [string, [string, string][]][][] = [
  [
    ['Company', [['Book a Service', '/customer'], ['About Us', '/about'], ['Contact Us', '/contact']]],
    ['Professionals', [['Join as Professional', '/auth.html?role=worker'], ['Agreement', '/professional-agreement']]]
  ],
  [
    ['Legal', [['Privacy Policy', '/privacy'], ['Terms of Use', '/terms'], ['Refund Policy', '/refund-policy']]]
  ]
];

const css = '[data-qf-legal]{display:block!important;width:100%;max-width:380px;margin:0 auto;text-align:left;line-height:1.4}[data-qf-legal] .qf-brand,[data-qf-legal] .qf-tag{display:none}footer:has(.footer-copy){display:flex;flex-direction:column;align-items:center}footer:has(.footer-copy)>:not([data-qf-legal]):not(.footer-copy){display:none}footer:has(.footer-copy) .qf-brand{display:block;font-size:1rem}footer:has(.footer-copy) .qf-tag{display:block;margin-top:.2rem}[data-qf-legal] .qf-grid{display:grid;grid-template-columns:1fr 1fr;column-gap:24px;margin-top:.8rem;border-top:1px solid rgba(128,128,128,.25)}[data-qf-legal] .qf-h{display:block;font-size:.85rem;margin:.9rem 0 .2rem}[data-qf-legal] a{display:flex!important;align-items:center;min-height:40px!important;line-height:1.3!important;margin:0!important;padding:0!important;color:inherit;text-decoration:none;font-size:.84rem;touch-action:manipulation}.footer-copy{order:2;width:100%;max-width:380px;text-align:left;border-top:1px solid rgba(128,128,128,.25);padding-top:.8rem;margin-top:.8rem}';

export default function LegalLinks() {
  return (
    <div data-qf-legal>
      <style>{css}</style>
      <strong className="qf-brand">QuickFix</strong>
      <span className="qf-tag">Home services, booked simply.</span>
      <div className="qf-grid">
        {COLS.map((groups, i) => (
          <div key={i}>
            {groups.map(([title, links]) => (
              <div key={title}>
                <strong className="qf-h">{title}</strong>
                {links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}