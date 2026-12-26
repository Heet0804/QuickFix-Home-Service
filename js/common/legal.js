(function(){
var C="https://github.com/Heet0804/QuickFix-Home-Service/issues";
var D={
"Privacy Policy":["QuickFix is a personal hobby project for demonstration. Please use test data only.","Data we handle: name, contact and login details, address, location, booking and negotiation details, ratings, and files or ID samples uploaded by professionals. Never upload a real Aadhaar, PAN or passport.","Use: to create accounts, match bookings, show tracking, verify professionals and keep the platform safe.","Sharing: the customer and professional in a booking see the details needed to complete it. Data is stored with Supabase; map and address features use third-party map services.","Browser storage is used for login sessions and preferences such as theme.","You may request access, correction or deletion of your data through Contact & Grievance."],
"Terms & Conditions":["QuickFix is a demo platform with no real service coverage. Using it means you accept these terms.","Give accurate test information and keep your account and OTPs private. You must be 18 or older.","Professionals are independent and are not employees of QuickFix. A booking is an arrangement between the customer and the professional.","Quotes can be negotiated for up to 3 rounds. The service price includes QuickFix commission; visiting, emergency and preferred professional charges may apply.","Payments are simulated. No money is charged or collected.","Misuse, fraud, abuse or unlawful activity may lead to account suspension.","The platform is provided as is, without warranties, to the extent permitted by law. Indian law applies."],
"Cancellation & Refund Policy":["You can cancel an accepted, confirmed or scheduled booking from My Bookings.","Cancellation is free up to 10 minutes before the service. After that, a Rs 50 visit charge may apply.","Payments, offers and passes are simulated. Since no real money is collected, no real refund is issued.","For a disputed charge, use Contact & Grievance with your booking details."],
"Professional Agreement":["By joining as a professional you agree to these conditions and to the Terms & Conditions.","You work independently, not as an employee or agent of QuickFix.","Provide truthful profile, skill and verification details. Use sample documents only.","Send honest quotes, honour accepted bookings, arrive on time and start work only after OTP confirmation.","QuickFix commission is included in the agreed service price. All money shown is simulated.","Use customer details only for the booking. Harassment, unsafe work or off-platform misuse is prohibited.","Your account may be suspended for fake details, repeated cancellations or misconduct."],
"Contact & Grievance":["For help, complaints or data requests, raise an issue on our project page:",C,"Include the booking date, service and a short description. The page is public, so do not post personal details, OTPs or ID documents.","We aim to acknowledge grievances within 48 hours and resolve them within 30 days."],
"About Us":["QuickFix is a home service booking platform covering 12 categories, where customers send requests, compare quotes, negotiate and track professionals.","It is a personal hobby project built for demonstration. It has no real service coverage and takes no real payments."]
};
function make(t,s,x){var e=document.createElement(t);if(s)e.style.cssText=s;if(x)e.textContent=x;return e;}
var d=make("dialog","margin:auto;padding:0;width:min(92vw,560px);max-height:85vh;overflow:auto;border:1px solid var(--border);border-radius:14px;background:var(--surface);color:var(--text);text-align:left;font-size:.85rem;line-height:1.6");
d.id="qfLegal";
var css=make("style","","#qfLegal::backdrop{background:rgba(30,18,5,.5);backdrop-filter:blur(5px)}");
function open(name){
var box=make("div","padding:1.25rem");
box.appendChild(make("h2","font-size:1.15rem;margin:0 0 .2rem",name));
box.appendChild(make("p","opacity:.65;margin:0 0 .8rem","Last updated: 26 December 2026"));
D[name].forEach(function(line){
var p=make("p","margin:0 0 .7rem;overflow-wrap:anywhere",line===C?"":line);
if(line===C){var a=make("a","color:var(--brand);margin:0",C);a.href=C;a.target="_blank";a.rel="noopener";p.appendChild(a);}
box.appendChild(p);
});
var b=make("button","width:100%;padding:.7rem;border:0;border-radius:9px;background:var(--brand-fill);color:#fff;font:inherit;cursor:pointer","Close");
b.type="button";b.onclick=function(){d.close();};
box.appendChild(b);
d.replaceChildren(box);d.showModal();d.scrollTop=0;
}
d.onclick=function(e){if(e.target===d)d.close();};
document.head.appendChild(css);document.body.appendChild(d);
document.querySelectorAll("[data-qf-legal]").forEach(function(h){
h.style.cssText="display:flex;flex-wrap:wrap;justify-content:center;gap:0 .4rem";
Object.keys(D).forEach(function(n){
var b=make("button","background:none;border:0;padding:.35rem .4rem;color:inherit;font:inherit;cursor:pointer;text-decoration:underline",n);
b.type="button";b.onclick=function(){open(n);};h.appendChild(b);
});
});
})();