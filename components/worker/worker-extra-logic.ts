export type QuoteShape={
 status:string;
 amount:number;
 round:number;
 customer_offer?:number;
 breakdown?:Partial<Record<string,string|number>>|null;
};

export function whole(n:unknown){
 const v=Number(n);
 return Number.isInteger(v)&&v>=1&&v<=100000;
}

export function canSubmit(q?:QuoteShape){
 return !q||(
  ['quoted','withdrawn'].includes(q.status)&&Number(q.round)===0
 );
}

export function validQuote(n:unknown,q?:QuoteShape){
 return whole(n)&&canSubmit(q)&&(!q||Number(n)<=Number(q.amount));
}

export function canWithdraw(q:QuoteShape){
 return ['quoted','countered','agreed'].includes(q.status)&&
 !(q.status==='countered'&&Number(q.round)>=3);
}

export function negotiationFixed(q:QuoteShape){
 const b=q.breakdown;
 if(!b)return null;
 const values=['labour','parts','material','other'].map(k=>Number(b[k]||0));
 if(!values.every(v=>Number.isSafeInteger(v)&&v>=0)||
    values.reduce((a,b)=>a+b,0)!==Number(q.amount))return null;
 return values[0]+values[3];
}

export function validResponse(
 q:QuoteShape,action:string,expected:number,n:unknown
){
 return q.status==='countered'&&whole(expected)&&
 Number(q.customer_offer)===expected&&(
  (action==='accept'&&expected>=(negotiationFixed(q)??0))||action==='decline'||
  (
   action==='requote'&&Number(q.round)<3&&whole(n)&&
   Number(n)>expected&&Number(n)>=(negotiationFixed(q)??0)&&
   Number(n)<=(negotiationFixed(q)===null?Number(q.amount):100000)
  )
 );
}

export function retryDelay(failures:number,provider=0){
 return Math.max(
  [60000,120000,300000,600000][Math.min(3,Math.max(0,failures-1))],
  provider
 );
}

export function workloadText(
 category:string,original:string,translated:string
){
 const m=category==='Househelp'?
 original.match(/^Utensil washing \| People: ([1-9][0-9]{0,3}) \| Workload: (Light|Regular|Heavy)\n\n/):
 category==='Cleaner'?
 original.match(/^Cleaning \| Areas: ([1-9][0-9]{0,3}) \| Workload: (Light|Regular|Deep)\n\n/):null;

 if(!m||Number(m[1])>1000||original===translated)
  return {header:'',body:translated};

 const header=(
  category==='Househelp'?
  'Utensil washing: '+m[1]+' people':
  'Cleaning: '+m[1]+' areas'
 )+' · '+m[2]+' workload';

 return {
  header,
  body:translated.startsWith(m[0])?
   translated.slice(m[0].length):translated
 };
}

export type AchievementStats={
 completed_jobs:number;
 rating:number;
 reliability_score:number;
 activity_score:number;
 worker_score:number;
 has5Star:boolean;
};

type Definition={
 id:string;
 category:string;
 icon:string;
 name:string;
 desc:string;
 gate:number;
 test:(s:AchievementStats)=>boolean;
 progress:(s:AchievementStats)=>[number,number];
};

export function achievementUnlocked(a:Definition,s:AchievementStats){
 return s.completed_jobs>=a.gate&&a.test(s);
}
export const ACHIEVEMENTS:Definition[] = [
  {id:'job-1',    category:'Jobs',         icon:'🥇', name:'First Job',           desc:'Complete your very first job.',    gate:1,   test:s=>s.completed_jobs>=1,     progress:s=>[s.completed_jobs,1]},
  {id:'job-10',   category:'Jobs',         icon:'🏅', name:'10 Jobs Completed',   desc:'A seasoned professional.',         gate:10,  test:s=>s.completed_jobs>=10,    progress:s=>[s.completed_jobs,10]},
  {id:'job-25',   category:'Jobs',         icon:'🥈', name:'25 Jobs Completed',   desc:'Making your mark.',                gate:25,  test:s=>s.completed_jobs>=25,    progress:s=>[s.completed_jobs,25]},
  {id:'job-50',   category:'Jobs',         icon:'🥇', name:'50 Jobs Completed',   desc:'Half a century of service!',       gate:50,  test:s=>s.completed_jobs>=50,    progress:s=>[s.completed_jobs,50]},
  {id:'job-100',  category:'Jobs',         icon:'🏆', name:'100 Jobs Completed',  desc:'A true QuickFix veteran.',         gate:100, test:s=>s.completed_jobs>=100,   progress:s=>[s.completed_jobs,100]},

  {id:'rate-5first',category:'Rating',     icon:'⭐', name:'First 5★ Review',     desc:'Earn your first perfect rating.',  gate:1,   test:s=>s.has5Star,              progress:s=>[s.has5Star?1:0,1]},
  {id:'rate-45',  category:'Rating',       icon:'🌟', name:'4.5+ Rated',          desc:'Consistently excellent service.',  gate:5,   test:s=>s.rating>=4.5,           progress:s=>[s.rating,4.5]},
  {id:'rate-48',  category:'Rating',       icon:'💫', name:'4.8+ Rated',          desc:'Near-perfect performance.',        gate:5,   test:s=>s.rating>=4.8,           progress:s=>[s.rating,4.8]},
  {id:'rate-50',  category:'Rating',       icon:'✨', name:'Perfect 5.0 Rating',  desc:'The gold standard.',               gate:5,   test:s=>s.rating>=5.0,           progress:s=>[s.rating,5.0]},

  {id:'rel-90',   category:'Reliability',  icon:'🛡', name:'Reliable Professional',     desc:'Reliability score ≥ 90.',          gate:5,   test:s=>s.reliability_score>=90, progress:s=>[s.reliability_score,90]},
  {id:'rel-95',   category:'Reliability',  icon:'🔰', name:'Trusted Professional',      desc:'Reliability score ≥ 95.',          gate:5,   test:s=>s.reliability_score>=95, progress:s=>[s.reliability_score,95]},
  {id:'rel-100',  category:'Reliability',  icon:'💎', name:'Perfect Reliability', desc:'Reliability score of 100.',        gate:5,   test:s=>s.reliability_score>=100,progress:s=>[s.reliability_score,100]},

  {id:'act-25',   category:'Activity',     icon:'⚡', name:'Active Professional',       desc:'Activity score ≥ 25.',             gate:5,   test:s=>s.activity_score>=25,    progress:s=>[s.activity_score,25]},
  {id:'act-50',   category:'Activity',     icon:'🔥', name:'Super Active',        desc:'Activity score ≥ 50.',             gate:5,   test:s=>s.activity_score>=50,    progress:s=>[s.activity_score,50]},
  {id:'act-75',   category:'Activity',     icon:'💪', name:'Workaholic',          desc:'Activity score ≥ 75.',             gate:5,   test:s=>s.activity_score>=75,    progress:s=>[s.activity_score,75]},

  {id:'wsc-40',   category:'Professional Score', icon:'🥉', name:'Bronze Professional',       desc:'Professional score ≥ 40.',               gate:5,   test:s=>s.worker_score>=40,      progress:s=>[s.worker_score,40]},
  {id:'wsc-60',   category:'Professional Score', icon:'🥈', name:'Silver Professional',       desc:'Professional score ≥ 60.',               gate:5,   test:s=>s.worker_score>=60,      progress:s=>[s.worker_score,60]},
  {id:'wsc-80',   category:'Professional Score', icon:'🥇', name:'Gold Professional',         desc:'Professional score ≥ 80.',               gate:15,  test:s=>s.worker_score>=80,      progress:s=>[s.worker_score,80]},
  {id:'wsc-95',   category:'Professional Score', icon:'💎', name:'Platinum Professional',     desc:'Professional score ≥ 95.',               gate:30,  test:s=>s.worker_score>=95,      progress:s=>[s.worker_score,95]},
];
