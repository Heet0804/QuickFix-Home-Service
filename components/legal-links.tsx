'use client';
import { useEffect, useRef, useState } from 'react';

const C = 'https://github.com/Heet0804/QuickFix-Home-Service/issues';
const D: Record<string, string[]> = {
'Privacy Policy':["QuickFix is a personal hobby project for demonstration. Please use test data only.","Data we handle: name, contact and login details, address, location, booking and negotiation details, ratings, and files or ID samples uploaded by professionals. Never upload a real Aadhaar, PAN or passport.","Use: to create accounts, match bookings, show tracking, verify professionals and keep the platform safe.","Sharing: the customer and professional in a booking see the details needed to complete it. Data is stored with Supabase; map and address features use third-party map services.","Browser storage is used for login sessions and preferences such as theme.","You may request access, correction or deletion of your data through Contact & Grievance."],
'Terms & Conditions':["QuickFix is a demo platform with no real service coverage. Using it means you accept these terms.","Give accurate test information and keep your account and OTPs private. You must be 18 or older.","Professionals are independent and are not employees of QuickFix. A booking is an arrangement between the customer and the professional.","Quotes can be negotiated for up to 3 rounds. The service price includes QuickFix commission; visiting, emergency and preferred professional charges may apply.","Payments are simulated. No money is charged or collected.","Misuse, fraud, abuse or unlawful activity may lead to account suspension.","The platform is provided as is, without warranties, to the extent permitted by law. Indian law applies."],
'Cancellation & Refund Policy':["You can cancel an accepted, confirmed or scheduled booking from My Bookings.","Cancellation is free up to 10 minutes before the service. After that, a Rs 50 visit charge may apply.","Payments, offers and passes are simulated. Since no real money is collected, no real refund is issued.","For a disputed charge, use Contact & Grievance with your booking details."],
'Professional Agreement':["By joining as a professional you agree to these conditions and to the Terms & Conditions.","You work independently, not as an employee or agent of QuickFix.","Provide truthful profile, skill and verification details. Use sample documents only.","Send honest quotes, honour accepted bookings, arrive on time and start work only after OTP confirmation.","QuickFix commission is included in the agreed service price. All money shown is simulated.","Use customer details only for the booking. Harassment, unsafe work or off-platform misuse is prohibited.","Your account may be suspended for fake details, repeated cancellations or misconduct."],
'Contact & Grievance':["For help, complaints or data requests, raise an issue on our project page:",C,"Include the booking date, service and a short description. The page is public, so do not post personal details, OTPs or ID documents.","We aim to acknowledge grievances within 48 hours and resolve them within 30 days."],
'About Us':["QuickFix is a home service booking platform covering 12 categories, where customers send requests, compare quotes, negotiate and track professionals.","It is a personal hobby project built for demonstration. It has no real service coverage and takes no real payments."]
};

export default function LegalLinks() {
  const [name, setName] = useState('');
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (name && ref.current && !ref.current.open) {
      ref.current.showModal();
      ref.current.scrollTop = 0;
    }
  }, [name]);
  const close = () => ref.current?.close();
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 .4rem' }}>
      <style>{'.qf-legal::backdrop{background:rgba(30,18,5,.5);backdrop-filter:blur(5px)}'}</style>
      {Object.keys(D).map(n => (
        <button key={n} type="button" onClick={() => setName(n)} style={{ background: 'none', border: 0, padding: '.35rem .4rem', color: 'inherit', font: 'inherit', cursor: 'pointer', textDecoration: 'underline' }}>{n}</button>
      ))}
      <dialog ref={ref} className="qf-legal" onClose={() => setName('')} onClick={e => { if (e.target === e.currentTarget) close(); }}
        style={{ margin: 'auto', padding: 0, width: 'min(92vw,560px)', maxHeight: '85vh', overflow: 'auto', border: '1px solid var(--border)', borderRadius: 14, background: 'var(--surface)', color: 'var(--text)', textAlign: 'left', fontSize: '.85rem', lineHeight: 1.6 }}>
        <div style={{ padding: '1.25rem' }}>
          <h2 style={{ fontSize: '1.15rem', margin: '0 0 .2rem' }}>{name}</h2>
          <p style={{ opacity: .65, margin: '0 0 .8rem' }}>Last updated: 26 December 2026</p>
          {(D[name] ?? []).map(line => (
            <p key={line} style={{ margin: '0 0 .7rem', overflowWrap: 'anywhere' }}>
              {line === C ? <a href={C} target="_blank" rel="noopener" style={{ color: 'var(--brand)', margin: 0 }}>{C}</a> : line}
            </p>
          ))}
          <button type="button" onClick={close} style={{ width: '100%', padding: '.7rem', border: 0, borderRadius: 9, background: 'var(--brand-fill)', color: '#fff', font: 'inherit', cursor: 'pointer' }}>Close</button>
        </div>
      </dialog>
    </div>
  );
}