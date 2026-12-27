'use client';

const QB_PARTS=[['labour','Labour'],['parts','Parts'],['material','Material'],['other','Other']] as const;

export type Parts=Partial<Record<typeof QB_PARTS[number][0],string|number>>;

type QuoteLike={
 amount:unknown;
 status:string;
 agreed_amount?:unknown;
 breakdown?:Parts|null;
 initial_breakdown?:Parts|null;
};

export function sumParts(p?:Parts|null){
 return QB_PARTS.reduce((t,[k])=>{
  const n=Number(p?.[k]||0);
  return t+(Number.isInteger(n)&&n>=0?n:NaN);
 },0);
}

export function savedParts(q?:QuoteLike){
 return q?.breakdown&&sumParts(q.breakdown)===Number(q.amount)?q.breakdown:null;
}

export function BreakdownFields({id,parts,disabled,onChange}:{
 id:string;parts:Parts;disabled?:boolean;onChange:(p:Parts)=>void;
}){
 return <fieldset className="qb-fields">
  <legend>Cost breakdown ({'\u20B9'})</legend>
  {QB_PARTS.map(([k,label])=><label key={k}>{label}
   <input id={'qb-'+id+'-'+k} type="number" min="0" max="100000" step="1"
    inputMode="numeric" placeholder="0" disabled={disabled} value={parts[k]||''}
    onChange={e=>onChange({...parts,[k]:e.currentTarget.value})}/>
  </label>)}
 </fieldset>;
}

function Block({title,p,discount}:{title:string;p:Parts;discount:number}){
 return <div className="qb-block">
  <strong>{title}</strong>
  {QB_PARTS.filter(([k])=>Number(p[k])>0).map(([k,label])=>
   <div className="qb-row" key={k}><span>{label}</span><span>{'\u20B9'+Number(p[k])}</span></div>)}
  {discount>0&&<div className="qb-row"><span>Negotiation discount</span><span>{'-\u20B9'+discount}</span></div>}
  <div className="qb-row qb-total"><span>Total</span><span>{'\u20B9'+(sumParts(p)-discount)}</span></div>
 </div>;
}

export function BreakdownView({quote}:{quote:QuoteLike}){
 const now=savedParts(quote);
 if(!now)return null;
 const first=quote.initial_breakdown;
 const revised=!!first&&QB_PARTS.some(([k])=>Number(first[k]||0)!==Number(now[k]||0));
 const done=['agreed','accepted'].includes(quote.status)&&quote.agreed_amount!=null;
 return <div className="qb-view">
  {revised&&<Block title="Initial quote" p={first!} discount={0}/>}
  <Block title={done?'Final quote':revised?'Revised quote':'Initial quote'} p={now}
   discount={done?Number(quote.amount)-Number(quote.agreed_amount):0}/>
 </div>;
}