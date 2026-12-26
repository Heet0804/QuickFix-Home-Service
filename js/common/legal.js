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
var S={"Privacy Policy":"privacy","Terms & Conditions":"terms","Cancellation & Refund Policy":"refund-policy","Professional Agreement":"professional-agreement","Contact & Grievance":"contact","About Us":"about"};
function make(t,s,x){var e=document.createElement(t);if(s)e.style.cssText=s;if(x)e.textContent=x;return e;}
document.querySelectorAll("[data-qf-legal]").forEach(function(h){
h.textContent="";h.removeAttribute("style");
var id=h.appendChild(make("div"));id.className="qf-id";
id.appendChild(make("strong","","QuickFix"));id.appendChild(make("span","","Home services, booked simply."));
[["qf-c","Company",[["Book a Service","/index.html"],["About Us","/about"],["Contact Us","/contact"]]],["qf-p","Professionals",[["Join as Professional","/auth.html?role=worker"],["Pro Agreement","/professional-agreement"]]],["qf-l","Legal",[["Privacy Policy","/privacy"],["Terms of Use","/terms"],["Refund Policy","/refund-policy"]]]].forEach(function(g){
var col=h.appendChild(make("div"));col.className=g[0];
col.appendChild(make("strong","",g[1]));
g[2].forEach(function(l){col.appendChild(make("a","",l[0])).href=l[1];});
});
});
var st=make("style","",'[data-qf-legal]{display:grid!important;grid-template-columns:1.5fr 1fr 1fr 1fr;grid-template-areas:"id c p l";gap:12px 24px;width:100%;max-width:960px;margin:0 auto;text-align:left;line-height:1.4;align-items:start}[data-qf-legal] .qf-id{grid-area:id;display:none}[data-qf-legal] .qf-c{grid-area:c}[data-qf-legal] .qf-p{grid-area:p}[data-qf-legal] .qf-l{grid-area:l}[data-qf-legal] strong{display:block;font-size:.8rem;margin-bottom:.25rem}[data-qf-legal] a{display:flex!important;align-items:center;min-height:26px!important;line-height:1.3!important;margin:0!important;padding:0!important;color:inherit;text-decoration:none;font-size:.78rem;touch-action:manipulation}footer:has(.footer-copy){display:flex;flex-direction:column;align-items:center;padding:1.25rem 1.25rem .8rem!important}footer:has(.footer-copy)>:not([data-qf-legal]):not(.footer-copy){display:none}footer:has(.footer-copy) .qf-id{display:block}footer:has(.footer-copy) .qf-id strong{font-size:1rem}.footer-copy{order:2;width:100%;max-width:960px;text-align:left;border-top:1px solid rgba(128,128,128,.25);margin:.8rem 0 0!important;padding-top:.6rem;font-size:.72rem}@media(max-width:700px){[data-qf-legal]{grid-template-columns:1fr 1fr;grid-template-areas:"id id" "c l" "p l";max-width:380px}[data-qf-legal] a{min-height:34px!important}.footer-copy{max-width:380px}}');
document.head.appendChild(st);
var desk=make("style","",'@media(min-width:701px){footer{--qf-link:rgba(255,255,255,.92)}[data-theme="dark"] footer{--qf-link:var(--text)}footer:has(.footer-copy){padding:0!important}footer:has(.footer-copy) [data-qf-legal]{grid-template-columns:1fr repeat(3,max-content);grid-template-areas:"id p c l";gap:0 clamp(28px,5vw,80px);max-width:1180px;padding:2.25rem 2rem 1.75rem}footer:has(.footer-copy) .qf-id strong{font-size:2.1rem}footer:has(.footer-copy) .qf-id span{display:block;margin-top:.4rem}[data-qf-legal] .qf-c strong,[data-qf-legal] .qf-p strong,[data-qf-legal] .qf-l strong{font-size:.72rem;font-weight:500;opacity:.6;margin-bottom:.5rem}[data-qf-legal] a{color:var(--qf-link);font-size:.84rem;font-weight:500;min-height:30px!important}[data-qf-legal] a:hover{text-decoration:underline}.footer-copy{max-width:none!important;margin:0!important;padding:.7rem 1rem!important;background:transparent;text-align:center!important}}');
desk.id="qf-desk";document.head.appendChild(desk);
var polish=make("style","",'@media(min-width:701px){footer:has(.footer-copy) [data-qf-legal]{grid-template-areas:"id c p l"}}@media(max-width:700px){[data-qf-legal] .qf-id{margin-bottom:.8rem!important}footer [data-qf-legal] a{color:rgba(255,255,255,.88)}[data-theme="dark"] footer [data-qf-legal] a{color:var(--text)}[data-qf-legal]{grid-template-areas:"id id" "c l" "p p"}[data-qf-legal] .qf-p{display:grid;grid-template-columns:1fr 1fr;column-gap:20px;margin-top:.4rem}[data-qf-legal] .qf-p strong{grid-column:1/-1}}');
polish.id="qf-polish";document.head.appendChild(polish);
var sc=make("style","",'body:has([id^="page-"].page):not(:has(#page-home.on)) footer{display:none!important}.left-footer [data-qf-legal]{display:none!important}');
sc.id="qf-scope";document.head.appendChild(sc);
var m=document.querySelector("[data-qf-page]");
if(!m)return;
var name=m.getAttribute("data-qf-page");
document.body.style.cssText="margin:0;background:var(--bg);color:var(--text);font-family:system-ui,sans-serif;line-height:1.7";
m.style.cssText="max-width:720px;margin:0 auto;padding:2rem 1.25rem";
var back=make("a","color:var(--brand);text-decoration:none");back.appendChild(make("span","font-size:1.35em;font-weight:900;-webkit-text-stroke:1px currentColor;margin-right:.4rem","\u2190"));back.appendChild(document.createTextNode("Back to QuickFix"));back.href="/landing.html";m.appendChild(back);
m.appendChild(make("h1","font-size:1.6rem;margin:1rem 0 .2rem",name));
m.appendChild(make("p","opacity:.65","Last updated: 26 December 2026"));
D[name].forEach(function(line){
var p=make("p","overflow-wrap:anywhere",line===C?"":line);
if(line===C){var a=make("a","color:var(--brand)",C);a.href=C;a.target="_blank";a.rel="noopener";p.appendChild(a);}
m.appendChild(p);
});
})();