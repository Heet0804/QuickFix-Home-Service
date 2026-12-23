export type Validation=
    {ok:true;notes:string}|
    {ok:false;field:string;error:string};

export type Area={
    id:number|string;
    name:string;
    lat:number;
    lng:number;
};

export type Point={lat:number;lng:number};

export type Preference={
    bookingId:string;
    userId:string;
    worker_name:string;
    preference_fee:number;
    is_emergency:boolean;
};

export const emergencyCategories=[
    'Electrician','Plumber','Locksmith',
    'Appliance Repair','Househelp','Cleaner'
];

export const draftFields=[
    'bkUtensilWorkload','bkUtensilPeople',
    'bkCleaningWorkload','bkCleaningAreas','bkCleaningBathrooms','bkCleaningHall','bkCleaningKitchen','bkHhWork','bkClothesCount',
    'bkNotes','bkAddr','bkArea',
    'bkDate','bkTime','bkRecurrence'
] as const;

export type Field=typeof draftFields[number];

export type Fields=Record<Field,string>;

export const emptyFields:Fields={
    bkUtensilWorkload:'',
    bkUtensilPeople:'',
    bkCleaningWorkload:'',
    bkCleaningAreas:'',
    bkCleaningBathrooms:'',bkCleaningHall:'',bkCleaningKitchen:'',bkHhWork:'',bkClothesCount:'',
    bkNotes:'',
    bkAddr:'',
    bkArea:'',
    bkDate:'',
    bkTime:'',
    bkRecurrence:''
};

export function istDate(now=new Date()){
    return new Date(
        now.toLocaleString('en-US',{timeZone:'Asia/Kolkata'})
    );
}

export function dateString(d:Date){
    return d.getFullYear()+'-'+
        String(d.getMonth()+1).padStart(2,'0')+'-'+
        String(d.getDate()).padStart(2,'0');
}

export function workingHours(time:string){
    const [h,m]=time.split(':').map(Number);
    const minute=h*60+m;

    return minute>=510&&minute<1230;
}

export function isEmergency(now=new Date()){
    const d=istDate(now);
    const minutes=d.getHours()*60+d.getMinutes();

    return minutes>=1230||minutes<510;
}

export function currentSlot(){
    const d=istDate();

    return String(d.getHours()).padStart(2,'0')+':'+
        String(d.getMinutes()).padStart(2,'0');
}

export function formatTime(time:string){
    if(!time)return '';

    const [h,m]=time.split(':').map(Number);

    return (h%12||12)+':'+String(m).padStart(2,'0')+
        (h<12?' AM':' PM');
}

export function buildSlots(date:string,now=new Date()){
    const d=istDate(now);

    const current=d.getHours()*60+d.getMinutes();
    const isToday=date===dateString(d);

    const slots:string[]=[];

    for(let minute=510;minute<1230;minute+=15){
        if(isToday&&minute<=current)continue;

        slots.push(
            String(Math.floor(minute/60)).padStart(2,'0')+':'+
            String(minute%60).padStart(2,'0')
        );
    }

    return slots;
}

const QF_UTENSIL_WORKLOADS:Record<string,string>=Object.freeze({
  light:'Light',
  regular:'Regular',
  heavy:'Heavy'
});

export function qfUtensilRequest(category:string,workload:string,people:string,description:string,work:string,clothes:string):Validation{
  if(category!=='Househelp') return {ok:true,notes:description};
  const w=String(work).split(',').filter(Boolean);
  const bad=(field:string,error:string):Validation=>({ok:false,field,error});
  if(!w.length) return bad('bkHhWork','Select at least one type of work.');
  const parts:string[]=[];
  if(w.includes('utensils')){
    if(!Object.hasOwn(QF_UTENSIL_WORKLOADS,workload)) return bad('bkUtensilWorkload','Select the utensil washing workload.');
    parts.push('Utensil washing: '+QF_UTENSIL_WORKLOADS[workload]);
  }
  if(w.includes('clothes')){
    if(!clothes) return bad('bkClothesCount','Select the number of clothes.');
    parts.push('Clothes washing: '+clothes);
  }
  if(w.includes('veg')) parts.push('Vegetable cutting');
  if(w.includes('other')) parts.push('Other (see description)');
  if(w.some(x=>x!=='other')){
    const n=Number(people);
    if(!/^[0-9]+$/.test(String(people).trim())||n<1||n>1000) return bad('bkUtensilPeople','Enter number of people from 1 to 1000.');
    parts.push('People: '+n);
  }
  const notes=parts.join(' | ')+'\n\n'+description;
  if(notes.length>1000) return bad('bkNotes','Please shorten your description.');
  return {ok:true,notes};
}
const QF_CLEANING_WORKLOADS:Record<string,string>=Object.freeze({light:'Light',regular:'Regular',deep:'Deep'});
export function qfCleaningRequest(category:string,workload:string,rooms:string,description:string,bathrooms:string,hall:string,kitchen:string):Validation{
  if(category!=='Cleaner') return {ok:true,notes:description};
  const bad=(field:string,error:string):Validation=>({ok:false,field,error});
  if(!Object.hasOwn(QF_CLEANING_WORKLOADS,workload)) return bad('bkCleaningWorkload','Select the cleaning workload.');
  const valid=(v:string)=>/^[0-9]+$/.test(String(v).trim())&&Number(v)<=1000;
  if(!valid(rooms)) return bad('bkCleaningAreas','Enter number of rooms (0 or more).');
  if(!valid(bathrooms)) return bad('bkCleaningBathrooms','Enter number of bathrooms (0 or more).');
  if(!['Yes','No'].includes(hall)) return bad('bkCleaningHall','Select Yes or No for the hall.');
  if(!['Yes','No'].includes(kitchen)) return bad('bkCleaningKitchen','Select Yes or No for the kitchen.');
  if(!Number(rooms)&&!Number(bathrooms)&&hall==='No'&&kitchen==='No') return bad('bkCleaningAreas','Select at least one area to clean.');
  const notes='Cleaning | Rooms: '+Number(rooms)+' | Bathrooms: '+Number(bathrooms)+' | Hall: '+hall+' | Kitchen: '+kitchen+' | Workload: '+QF_CLEANING_WORKLOADS[workload]+'\n\n'+description;
  if(notes.length>1000) return bad('bkNotes','Please shorten your description.');
  return {ok:true,notes};
}
export const BOOKING_PROBLEM_PLACEHOLDERS:Readonly<Record<string,string>>=Object.freeze({
  'Electrician':'Example: My ceiling fan runs at full speed, but the airflow is very low.',
  'Plumber':'Example: My kitchen tap is leaking even when it is fully closed.',
  'Carpenter':'Example: My wardrobe door is loose and does not close properly.',
  'Painter':'Example: The paint on my bedroom walls is peeling and needs repainting.',
  'Cleaner':'Example: My kitchen needs deep cleaning to remove grease and stains.',
  'Househelp':'Example: Cook lunch for 4 people and iron 20 clothes.',
  'Mason':'Example: There are cracks in my wall that need repair.',
  'Pest Control':'Example: There are cockroaches in my kitchen, especially at night.',
  'Appliance Repair':'Example: My AC needs servicing, my refrigerator is not cooling, or my washing machine is leaking.',
  'Locksmith':'Example: My main door lock is jammed and the key is difficult to turn.',
  'Packers & Movers':'Example: I need help packing and moving my household items to a new address.'
});



export function cleanAddress(raw:string){
    const flatWords=/^(flat|apt|apartment|room|unit|door|house)\b/i;
    const wingSuffix=/\s+(wing|floor|flr)$/i;
    const flatPattern=/^[A-Za-z]{0,3}[-\/]?\d+[-\/]?[A-Za-z]{0,3}$/;

    return raw.split(',').map(p=>p.trim()).filter(p=>{
        if(!p||flatWords.test(p))return false;

        const stripped=p.replace(wingSuffix,'').trim();

        return !(/\d/.test(stripped)&&flatPattern.test(stripped));
    }).join(', ');
}

export function addressMatchesArea(value:string,areaName:string){
    if(!areaName)return false;

    const normalize=(s:string)=>
        s.toLowerCase().replace(/[^a-z0-9 ]/g,'').trim();

    return normalize(value).includes(normalize(areaName));
}

export type Geocode=Point&{locality:string|null};

export async function geocodeAddress(
    cleaned:string,
    signal:AbortSignal
):Promise<Geocode|null>{
    const parts=cleaned.split(',').map(p=>p.trim()).filter(Boolean);

    for(let i=0;i<Math.max(parts.length-1,1);i++){
        if(signal.aborted)return null;

        const query=parts.slice(i).join(', ');

        if(!query)return null;

        const url=
            'https://nominatim.openstreetmap.org/search'+
            '?format=json&limit=1&countrycodes=in&addressdetails=1&q='+
            encodeURIComponent(query);

        try{
            const response=await fetch(url,{
                headers:{Accept:'application/json'},
                signal:AbortSignal.any([signal,AbortSignal.timeout(10000)])
            });

            if(!response.ok)return null;

            const data=await response.json();

            if(Array.isArray(data)&&data.length){
                const row=data[0];

                const lat=Number.parseFloat(String(row.lat));
                const lng=Number.parseFloat(String(row.lon));

                if(!Number.isFinite(lat)||!Number.isFinite(lng))return null;

                const a=row.address||{};

                const locality=[
                    a.neighbourhood,a.suburb,a.locality,
                    a.city_district,a.quarter,a.city
                ].filter(Boolean).join(' ');

                return {lat,lng,locality:locality||null};
            }

            if(i+1<Math.max(parts.length-1,1)){
                await new Promise(resolve=>setTimeout(resolve,1100));
            }
        }catch{
            return null;
        }
    }

    return null;
}
