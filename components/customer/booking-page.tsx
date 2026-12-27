'use client'; import ProblemPhotos from "./problem-photos";
import { qfSvgText } from "@/lib/original-svg-icons";


import {useBooking} from './use-booking';
import LocationPicker from './location-picker';
import {formatTime,type Preference} from './booking-logic';

const icons:Record<string,string>={
    Electrician:'i-bolt',
    Plumber:'i-wrench',
    Carpenter:'i-hammer',
    Painter:'i-roller',
    Cleaner:'i-broom',
    Mason:'i-bricks',
    'Pest Control':'i-bug',
    'Appliance Repair':'i-plug',
    Locksmith:'i-key',
    'Packers & Movers':'i-box',
    Househelp:'i-home',
    'Massage & Wellness':'i-heart'
};

function BookingNotice({
    emergency,time
}:{
    emergency:boolean;
    time:string;
}){
    if(emergency)return <div className="hnotice emerg">
        <span className="hi">{qfSvgText("🚨")}</span>
        <div>
            <strong>Emergency Hours Active (8:30 PM – 8:30 AM IST)</strong>
            <br/>
            Your request will be sent to nearby emergency-available professionals. A 1.5× emergency multiplier will apply to the final agreed service price. Date and time are set to now automatically.
        </div>
    </div>;

    if(!time)return null;

    return <div className="hnotice normal">
        <span className="hi">{qfSvgText("🕙")}</span>
        <div>
            Working hours: <strong>8:30 AM – 8:30 PM</strong>.
            Slot is within working hours.
        </div>
    </div>;
}

function ServiceInfo({
    category,preference,onNormal
}:{
    category:string;
    preference:Preference|null;
    onNormal:()=>void;
}){
    return <>
        <div className={'qf-static-display-align-items-6'+
            (preference?' qf-preferred-info':'')}>
            <div className="qf-static-width-height-4 qf-service-icon">
                <svg className="ic" aria-hidden="true">
                    <use href={'#'+(icons[category]||'i-wrench')}/>
                </svg>
            </div>

            <div>
                <div className="qf-static-font-weight-font-size">
                    {qfSvgText((category))} Service
                </div>

                <div className="qf-static-font-size-color-25">
                    {qfSvgText((preference
                        ? 'Request only '+preference.worker_name+
                            '. Preference fee: ₹'+preference.preference_fee+
                            '. Pay only after agreeing to the quotation. QuickPass is not available for this request.'
                        : 'Your request will be sent to nearby eligible professionals. Compare their quotations and choose the professional that suits you best.'))}
                </div>
            </div>
        </div>

        {qfSvgText((preference&&<button
            type="button"
            className="btn bo qf-preferred-form-fallback"
            onClick={onNormal}
        >
            Use any professional instead
        </button>))}
    </>;
}

export default function BookingPage({
    category,userId,preference=null,
    notify,onSuccess,onBack,onNormal
}:{
    category:string;
    userId:string;
    preference?:Preference|null;
    notify:(message:string)=>void;
    onSuccess:()=>void;
    onBack:()=>void;
    onNormal:()=>void;
}){
    const a=useBooking({
        category,userId,preference,notify,onSuccess
    });

    return <>

<div id="page-booking" className={"page on"}>
  <div className="wrap">
    <div className="bc"><a href="#" onClick={e=>{e.preventDefault();onBack()}}>Services</a> / <a href="#" onClick={e=>{e.preventDefault();onBack()}} id="bkBread">{qfSvgText((category))}</a> / <span>Book</span></div>
    <div className="pghdr"><h2>Request a Service</h2></div>
    <div id="bkNotice"><BookingNotice emergency={a.emergency} time={a.fields.bkTime}/></div>
    <div className="bklayout">
      <div className="csec">
        <div className="cst"><svg className="qf-svg-icon" data-qf-icon="req" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M7 3.5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z"/><path d="M9 9h6M9 13h6M9 17h3"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#128203;</span> Booking Details</div>
        <div id="bkWorkerInfo" className="qf-static-margin-bottom-2"><ServiceInfo category={category} preference={preference} onNormal={onNormal}/></div>
        <div className="fg">
  <label htmlFor="bkCategory" className="flabel">Service Category</label>
  <input type="text" className="finput" id="bkCategory" readOnly={true} value={category}/>
  <select id="bkSvc" aria-label="Service" style={{"display":"none"}}></select>
  <div className="qf-static-font-size-color-3">
    Professionals will provide quotations based on your problem description.
  </div>
</div>
        <div className="fg" id="bkQtyGrp" style={{"display":"none"}}><label htmlFor="bkQty" className="flabel">Quantity</label><select className="fselect" id="bkQty"></select></div>
        <div className="fg" id="bkSizeGrp" style={{"display":"none"}}><label htmlFor="bkSize" className="flabel">Job size <span className="qf-static-font-weight-color">(pick what matches your problem)</span></label><select className="fselect" id="bkSize"><option value="small">Small</option><option value="standard">Standard</option><option value="large">Large</option></select><div id="bkSizeHelp" className="sz-help"></div></div>
        <div className="bk-date-time-row">
          <div className="fg"><label htmlFor="bkDate" className="flabel">Date <span id="bkDateAuto" style={{display:a.emergency?"":"none",fontWeight:500,color:"var(--text3)"}}>(auto — emergency)</span></label><input type="date" id="bkDate" value={a.emergency?a.today:a.fields.bkDate} min={a.today} max={a.emergency?a.today:a.maxDate} disabled={a.emergency||a.busy} onChange={e=>a.change("bkDate",e.currentTarget.value)} className={"finput"+(a.invalid.includes("bkDate")?" err":"")}/></div>
          <div className="fg" id="bkTimeGrp" style={{display:a.emergency?"none":undefined}}><label htmlFor="bkTime" className="flabel">Time (8:30 AM – 8:30 PM)</label><select id="bkTime" value={a.fields.bkTime} onChange={e=>a.change("bkTime",e.currentTarget.value)} className={"fselect"+(a.invalid.includes("bkTime")?" err":"")}><option value="">{a.slotPlaceholder}</option>{a.slots.map(slot=><option key={slot} value={slot}>{formatTime(slot)}</option>)}</select></div>
        </div>
        <div className="fg"><label htmlFor="bkAddr" className="flabel">Your Address</label><input type="text" id="bkAddr" autoComplete="street-address" placeholder="Enter your full address…" value={a.fields.bkAddr} onChange={e=>a.change("bkAddr",e.currentTarget.value)} className={"finput"+(a.invalid.includes("bkAddr")?" err":"")}/><div id="bkAddrAreaWarn" className="qf-static-font-size-color-4">{qfSvgText((a.addressWarning))}</div></div>
        <div className="fg">
  <label className="flabel" htmlFor="bkArea">Service Area</label>

  <select id="bkArea" aria-describedby="bkAreaLoadStatus" disabled={a.areaState!=="ready"||a.busy} value={a.fields.bkArea} onChange={e=>a.change("bkArea",e.currentTarget.value)} className={"fselect"+(a.invalid.includes("bkArea")?" err":"")}><option value="">{a.areaPlaceholder}</option>{a.areas.map(area=><option key={area.id} value={String(area.id)}>{area.name}</option>)}</select>

  <div id="bkAreaLoadStatus" role="status" className="qf-static-font-size-color-3">{qfSvgText((a.areaNote))}</div>

  <button type="button" className="btn bo" id="bkAreaRetry" onClick={()=>void a.loadAreas()} style={{display:a.areaState==="error"||a.areaState==="empty"?"inline-flex":"none",marginTop:".5rem"}}>
    Retry
  </button>

  <div id="bkAreaNote" className="qf-static-font-size-color-3"></div>
</div>
        <div id="bkUtensilFields" style={{display:category==="Househelp"?undefined:"none"}}>
          <p className="flabel">Choose House help for daily housework.</p>
          <div className="fg"><span className="flabel">Type of work *</span>
            {[["utensils","Utensil washing"],["clothes","Clothes washing"],["veg","Vegetable cutting"],["other","Other"]].map(([v,t])=>{
              const w=a.fields.bkHhWork.split(",").filter(Boolean);
              return <label key={v} style={{display:"flex",alignItems:"center",gap:"10px",padding:"8px 0",cursor:"pointer"}}><input type="checkbox" disabled={a.busy} checked={w.includes(v)} onChange={()=>a.change("bkHhWork",(w.includes(v)?w.filter(x=>x!==v):[...w,v]).join(","))}/> {t}</label>;
            })}
          </div>
          {a.fields.bkHhWork.includes("clothes")&&<div className="fg"><label className="flabel" htmlFor="bkClothesCount">Number of clothes *</label>
            <select id="bkClothesCount" className="fselect" disabled={a.busy} value={a.fields.bkClothesCount} onChange={e=>a.change("bkClothesCount",e.currentTarget.value)}><option value="">Select...</option><option>Up to 10</option><option>11-25</option><option>More than 25</option></select></div>}

          {a.fields.bkHhWork.includes("utensils")&&<div className="fg">
            <label htmlFor="bkUtensilWorkload" className="flabel">
              Utensil washing workload *
            </label>

            <select id="bkUtensilWorkload" disabled={category!=="Househelp"||a.busy} value={a.fields.bkUtensilWorkload} onChange={e=>a.change("bkUtensilWorkload",e.currentTarget.value)} className={"fselect"+(a.invalid.includes("bkUtensilWorkload")?" err":"")}>
              <option value="">Select workload…</option>
              
              <option value="light">Light — few plates, cups and utensils</option>
              <option value="regular">Regular — daily household utensils</option>
              <option value="heavy">Heavy — large quantity, pots and pans</option>
            </select>
          </div>}

          <div className="fg" id="bkUtensilPeopleGrp" style={{display:a.needsPeople?undefined:"none"}}>
            <label htmlFor="bkUtensilPeople" className="flabel">
              Number of people *
            </label>

            <input type="number" id="bkUtensilPeople" min="1" max="1000" step="1" inputMode="numeric" placeholder="Enter number of people" disabled={!a.needsPeople||a.busy} value={a.fields.bkUtensilPeople} onChange={e=>a.change("bkUtensilPeople",e.currentTarget.value)} className={"finput"+(a.invalid.includes("bkUtensilPeople")?" err":"")}/>
          </div>

        </div>

        <div id="bkCleaningFields" hidden={category!=="Cleaner"}>
          <p className="flabel">Choose Cleaner for deep or special cleaning.</p>
          <div className="fg"><label className="flabel" htmlFor="bkCleaningWorkload">Cleaning workload *</label>
            <select id="bkCleaningWorkload" disabled={category!=="Cleaner"||a.busy} value={a.fields.bkCleaningWorkload} onChange={e=>a.change("bkCleaningWorkload",e.currentTarget.value)} className={"fselect"+(a.invalid.includes("bkCleaningWorkload")?" err":"")}><option value="">Select workload...</option><option value="light">Light - quick surface cleaning</option><option value="regular">Regular - routine cleaning</option><option value="deep">Deep - intensive cleaning</option></select></div>
          {([["bkCleaningAreas","Number of rooms *"],["bkCleaningBathrooms","Number of bathrooms *"]] as const).map(([id,t])=><div className="fg" key={id}><label className="flabel" htmlFor={id}>{t}</label>
            <input id={id} type="number" inputMode="numeric" min="0" max="1000" step="1" disabled={category!=="Cleaner"||a.busy} value={a.fields[id]} onChange={e=>a.change(id,e.currentTarget.value)} className={"finput"+(a.invalid.includes(id)?" err":"")}/></div>)}
          {([["bkCleaningHall","Clean the hall? *"],["bkCleaningKitchen","Clean the kitchen? *"]] as const).map(([id,t])=><div className="fg" key={id}><label className="flabel" htmlFor={id}>{t}</label>
            <select id={id} disabled={category!=="Cleaner"||a.busy} value={a.fields[id]} onChange={e=>a.change(id,e.currentTarget.value)} className={"fselect"+(a.invalid.includes(id)?" err":"")}><option value="">Select...</option><option>Yes</option><option>No</option></select></div>)}
        </div>
        <div className="fg">
  <label className="flabel" htmlFor="bkNotes">Describe Your Problem *</label>
  <textarea id="bkNotes" rows={4} minLength={5} maxLength={1000} required={true} placeholder={a.placeholder} value={a.fields.bkNotes} onChange={e=>a.change("bkNotes",e.currentTarget.value)} className={"finput qf-static-resize"+(a.invalid.includes("bkNotes")?" err":"")}></textarea>
  <div className="qf-static-font-size-color-3">
    Describe the issue in your own language. Your description will be translated into the professional's preferred language.
  </div>
</div> <ProblemPhotos category={category} disabled={a.busy}/>
        <div className="fg">
          <label className="flabel" htmlFor="bkRecurrence">
            Repeat this booking
          </label>
          <select id="bkRecurrence" aria-describedby="bkRecurrenceHint" disabled={a.emergency||a.busy||!!preference} value={a.fields.bkRecurrence} onChange={e=>a.change("bkRecurrence",e.currentTarget.value)} className={"fselect"+(a.invalid.includes("bkRecurrence")?" err":"")}>
            <option value="">Don't repeat</option>
            <option value="weekly">Every week</option>
            <option value="monthly">Every month</option>
          </select>
          <div id="bkRecurrenceHint" className="qf-static-font-size-color-3" role="status">{qfSvgText((preference?"Preferred professional requests are one-time only.":a.emergency?"Repeat bookings are unavailable during emergency hours.":""))}</div>
        </div>
        <div className="fg" id="bkRedeemGrp" style={{display:"none"}}><label htmlFor="bkRedeem" className="flabel"><svg className="qf-svg-icon" data-qf-icon="coin" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/></svg><span data-qf-raw-icon="" hidden={true} aria-hidden="true">&#129689;</span> Redeem QuickCoins</label><select className="fselect" id="bkRedeem"><option value="0">Don't redeem coins</option></select></div>

        <div hidden={true}>
          <span id="pSvc">—</span>
          <span id="pBase">—</span>
          <div id="pDiscountRow" style={{"display":"none"}}><span id="pDiscount">—</span></div>
          <div id="pPayMethodRow" style={{"display":"none"}}><span id="pPayMethod">—</span></div>
          <span id="pTotal">—</span>
        </div>

        <div style={{"marginTop":"1rem"}}>
          <button id="bkBtn" onClick={()=>void a.begin()} className={"btn "+(a.emergency?"be":"bp")+" bfull blg"} disabled={a.busy}><svg className="ic" aria-hidden="true"><use href={a.emergency?"#i-alert":"#i-req"}/></svg> {qfSvgText((a.busy?"Submitting request...":a.emergency?"Request Emergency Quotations":"Request Quotations"))}</button>
        </div>
      </div>
    </div>
  </div>
</div>



        {qfSvgText((a.pin?.mode==='reuse'&&<div
            className="overlay on"
            id="reusePinModal"
            role="dialog"
            aria-modal="true"
            aria-label="Use your previously pinned location?"
            onKeyDown={e=>{
                if(e.key==='Escape')a.cancelPin();
            }}
        >
            <div className="modal qf-static-max-width-2">
                <div className="mico qf-static-background">
                    <svg className="ic" aria-hidden="true">
                        <use href="#i-pin"/>
                    </svg>
                </div>

                <h2>Use your previously pinned location?</h2>

                <p className="qf-static-font-size-color-8">
                    This address matches your last booking exactly. Reuse the exact spot you pinned before, or pin it again.
                </p>

                <div className="qf-static-display-gap-2">
                    <button
                        className="btn bp"
                        id="reusePinYes"
                        disabled={a.busy}
                        onClick={()=>{
                            if(a.pin?.saved){
                                void a.submit(a.pin.saved,false);
                            }
                        }}
                    >
                        YES
                    </button>

                    <button
                        className="btn bo"
                        id="reusePinAgain"
                        disabled={a.busy}
                        onClick={a.pinAgain}
                    >
                        Pin Again
                    </button>

                    <button
                        type="button"
                        className="btn bo"
                        disabled={a.busy}
                        onClick={a.cancelPin}
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>))}

        {qfSvgText((a.pin?.mode==='map'&&<LocationPicker
            start={a.pin.start}
            busy={a.busy}
            onConfirm={point=>void a.submit(point,true)}
            onCancel={a.cancelPin}
        />))}
    </>;
}
