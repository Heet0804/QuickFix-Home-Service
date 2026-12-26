const S = { 'Privacy Policy': 'privacy', 'Terms & Conditions': 'terms', 'Cancellation & Refund Policy': 'refund-policy', 'Professional Agreement': 'professional-agreement', 'Contact & Grievance': 'contact', 'About Us': 'about' };

export default function LegalLinks() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 .4rem' }}>
      {Object.entries(S).map(([n, s]) => (
        <a key={s} href={'/' + s} style={{ margin: 0, padding: '.35rem .4rem', color: 'inherit', textDecoration: 'underline' }}>{n}</a>
      ))}
    </div>
  );
}