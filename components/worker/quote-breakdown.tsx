'use client';

import {quotePricingV2} from '../customer/quotation-logic';
const QB_PARTS=[['labour','Labour'],['parts','Parts & material'],['other','Other']] as const;
const QB_KEYS=['labour','parts','material','other'] as const;
function mergeParts(p:Parts):Parts{return {labour:Number(p.labour||0),parts:Number(p.parts||0)+Number(p.material||0),material:0,other:Number(p.other||0)};}

export type Parts=Partial<Record<typeof QB_KEYS[number],string|number>>;

type QuoteLike={
 amount:unknown;
 status:string;
 agreed_amount?:unknown;
 breakdown?:Parts|null;
 initial_breakdown?:Parts|null;
};

export function sumParts(p?:Parts|null){
 return QB_KEYS.reduce((t,k)=>{
  const n=Number(p?.[k]||0);
  return t+(Number.isInteger(n)&&n>=0?n:NaN);
 },0);
}

export function savedParts(q?:QuoteLike){
 return q?.breakdown&&sumParts(q.breakdown)===Number(q.amount)?mergeParts(q.breakdown):null;
}

export function BreakdownFields({id,parts,disabled,onChange,inline=false}:{
 id:string;parts:Parts;disabled?:boolean;onChange:(p:Parts)=>void;inline?:boolean;
}){
 const fields=<fieldset className="qb-fields" aria-label="Cost breakdown">
  {QB_PARTS.map(([k,label])=><label key={k}>{label}
   <input id={'qb-'+id+'-'+k} type="number" min="0" max="100000" step="1"
    inputMode="numeric" placeholder="0" disabled={disabled} value={parts[k]||''}
    onChange={e=>onChange({...parts,[k]:e.currentTarget.value})}/>
  </label>)}
 </fieldset>;

 if(inline)return <div className="qf-cost-fields">{fields}</div>;

 return <details className="qb-drop" open={id==='fp'||undefined}>
  <summary>Cost breakdown<span>{'\u20B9'+(sumParts(parts)||0)}</span></summary>
  {fields}
 </details>;
}

function Block({title,p,discount}:{title:string;p:Parts;discount:number}){
 return <details className="qb-block qb-drop">
  <summary><strong>{title}</strong><span>{'\u20B9'+(sumParts(p)-discount)}</span></summary>
  {QB_PARTS.map(([k,label])=>
   <div className="qb-row" key={k}><span>{label}</span><span>{'\u20B9'+Number(p[k]||0)}</span></div>)}
  {discount>0&&<div className="qb-row"><span>Negotiation discount</span><span>{'-\u20B9'+discount}</span></div>}
 </details>;
}

export function BreakdownView({quote}:{quote:QuoteLike}){
 const now=savedParts(quote);
 if(!now)return null;
 const first=quote.initial_breakdown?mergeParts(quote.initial_breakdown):null;
 const revised=!!first&&QB_PARTS.some(([k])=>Number(first[k]||0)!==Number(now[k]||0));
 const done=['agreed','accepted'].includes(quote.status)&&quote.agreed_amount!=null;
 return <div className="qb-view">
  {revised&&<Block title="Initial quote" p={first!} discount={0}/>}
  <Block title={done?'Final quote':revised?'Revised quote':'Initial quote'} p={now}
   discount={done?Number(quote.amount)-Number(quote.agreed_amount):0}/>
 </div>;
}
type FinalRev={pricing_version?:number;new_base?:number;new_earning?:number;platform_fee?:number;convenience_fee?:number;breakdown?:Parts|null;quote_breakdown?:Parts|null;quote_discount?:number;old_price?:number;new_price?:number;extra?:number};

export function FinalRows({r,cls,box,finalOnly=false,emergency=false}:{r?:FinalRev|null;cls:string;box?:string;finalOnly?:boolean;emergency?:boolean}){
 if(!r?.breakdown)return null;
 const money=(v:number)=>(v<0?'-':'')+'\u20B9'+Math.abs(v);
 const row=(label:string,v:number)=><div className={cls+(/^(Platform fee|Convenience fee)$/.test(label)?' qf-quote-fee':'')} key={label}><span>{label}</span><span>{money(v)}</span></div>;
 const list=(p:Parts)=>{const m=mergeParts(p);return QB_PARTS.map(([k,label])=>row(label,Number(m[k])));};
 const q=r.quote_breakdown;
 const off=Number(r.quote_discount)||0;
 const fees=q?Number(r.old_price)-(sumParts(q)-off):0;
 const initial=q?sumParts(q)-off:0;
 const initialPricing=r.pricing_version===2&&Number.isSafeInteger(initial)&&initial>0&&initial<=100000?quotePricingV2(initial,emergency):null;
 const surcharge=Number(r.new_price)-Number(r.extra);
 const col=(c:any)=>box?<div className="qb-col">{c}</div>:<>{c}</>;
 return <div className={box}>
  {q&&!finalOnly&&!(box&&r.pricing_version===2)&&col(<>
   <div className="qf-quote-heading"><strong>Initial quotation</strong><strong>{money(sumParts(q)-off)}</strong></div>
   <div className="qf-quote-items">{list(q)}
   {off!==0&&row('Negotiation discount',-off)}</div>
   {initialPricing?<>
    {row('Platform fee',initialPricing.platformFee)}
    {row('Convenience fee',initialPricing.convenienceFee)}
    {fees!==initialPricing.totalFee&&row('Other fees / discounts',fees-initialPricing.totalFee)}
   </>:fees!==0&&row('Fees and discounts',fees)}
  </>)}
  {col(<>
  <div className="qf-quote-heading"><strong>{finalOnly||box?'Quotation':'Revised quotation'}</strong><strong>{money(r.pricing_version===2?Number(r.new_earning):Number(r.extra))}</strong></div>

        <div className="qf-quote-items">{list(r.breakdown)}</div>

        {r.pricing_version===2?<>

            {!box&&row('Platform fee',Number(r.platform_fee))}

            {!box&&row('Convenience fee',Number(r.convenience_fee))}

            {!box&&Number(r.new_price)!==Number(r.new_base)&&
                row('Other fees / discounts',Number(r.new_price)-Number(r.new_base))}

        </>:surcharge!==0&&row('Fees and discounts',surcharge)}
  </>)}
 </div>;
}
