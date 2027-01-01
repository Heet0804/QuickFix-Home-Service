'use client'; import {takePicked,uploadRequestPhotos,takeVideo,uploadRequestVideo} from "../../lib/request-photos";

import {useEffect,useRef,useState} from 'react';
import {getBrowserClient} from '../../lib/supabase';

import {
    type Area,type Field,type Fields,type Point,type Preference,
    draftFields,emptyFields,
    emergencyCategories,
    istDate,dateString,isEmergency,currentSlot,workingHours,
    buildSlots,qfUtensilRequest,qfCleaningRequest,
    BOOKING_PROBLEM_PLACEHOLDERS,
    cleanAddress,addressMatchesArea,geocodeAddress
} from './booking-logic';

type AreaState='loading'|'ready'|'empty'|'error';

type PendingRequest={
    category:string;
    date:string;
    time:string;
    address:string;
    description:string;
    areaId:number;
    emergency:boolean;
    recurrence:string|null;
    preference:Preference|null;
};

type PinState={
    mode:'reuse'|'map';
    start:Point;
    saved:Point|null;
};

export function useBooking({
    category,
    userId,
    preference,
    notify,
    onSuccess
}:{
    category:string;
    userId:string;
    preference:Preference|null;
    notify:(message:string)=>void;
    onSuccess:()=>void;
}){
    const key='qf_booking_draft:'+userId+':'+category;

    const [fields,setFields]=useState<Fields>({...emptyFields});
    const [restored,setRestored]=useState(false);

    const [areas,setAreas]=useState<Area[]>([]);
    const [areaState,setAreaState]=useState<AreaState>('loading');

    const [now,setNow]=useState(()=>new Date());

    const [invalid,setInvalid]=useState<string[]>([]);
    const [addressWarning,setAddressWarning]=useState('');

    const [busy,setBusy]=useState(false);
    const busyRef=useRef(false);

    const [pin,setPin]=useState<PinState|null>(null);
    const pending=useRef<PendingRequest|null>(null);

    const alive=useRef(true);
    const abort=useRef<AbortController|null>(null);

    const draftCleared=useRef(false);
    const areasVersion=useRef(0);

    const emergency=isEmergency(now);
    const today=dateString(istDate(now));

    const maximum=istDate(now);
    maximum.setDate(maximum.getDate()+30);

    const maxDate=dateString(maximum);

    const slots=buildSlots(fields.bkDate,now);

    const needsPeople=category==='Househelp'&&
        fields.bkHhWork.split(',').some(x=>x!==''&&x!=='other');

    const placeholder=BOOKING_PROBLEM_PLACEHOLDERS[category]||
        'Describe the issue you need help with...';

    useEffect(()=>{
        alive.current=true;

        try{
            const raw=sessionStorage.getItem(key);

            if(raw){
                const draft=JSON.parse(raw);

                if(
                    Number.isFinite(draft.updatedAt)&&
                    Date.now()-draft.updatedAt<120000&&
                    draft.fields
                ){
                    const next={...emptyFields};

                    for(const field of draftFields){
                        if(typeof draft.fields[field]==='string'){
                            next[field]=draft.fields[field];
                        }
                    }

                    const currentDate=dateString(istDate());

                    if(
                        isEmergency()||
                        next.bkDate<currentDate||
                        next.bkDate>maxDate
                    ){
                        next.bkDate='';
                        next.bkTime='';
                    }

                    if(!buildSlots(next.bkDate).includes(next.bkTime)){
                        next.bkTime='';
                    }

                    if(isEmergency()||preference){
                        next.bkRecurrence='';
                    }

                    setFields(next);
                }else{
                    sessionStorage.removeItem(key);
                }
            }
        }catch{}

        setRestored(true);

        const timer=setInterval(()=>setNow(new Date()),1000);

        void loadAreas();

        return ()=>{
            alive.current=false;
            areasVersion.current++;
            abort.current?.abort();
            clearInterval(timer);
        };
    },[]);

    useEffect(()=>{
        if(!restored||draftCleared.current)return;

        try{
            sessionStorage.setItem(key,JSON.stringify({
                updatedAt:Date.now(),
                fields:{
                    ...fields,
                    bkDate:emergency?'':fields.bkDate,
                    bkTime:emergency?'':fields.bkTime
                }
            }));
        }catch{}
    },[fields,restored,emergency,key]);

    useEffect(()=>{
        if(emergency){
            setFields(old=>({
                ...old,bkDate:'',bkTime:'',bkRecurrence:''
            }));
        }
    },[emergency]);

    async function loadAreas(){
        const version=++areasVersion.current;

        setAreaState('loading');

        try{
            const {data,error}=await getBrowserClient()
                .from('areas')
                .select('id,name,lat,lng')
                .order('name',{ascending:true})
                .abortSignal(AbortSignal.timeout(10000));

            if(error)throw error;

            if(!alive.current||version!==areasVersion.current)return;

            const rows=(data||[]) as Area[];

            setAreas(rows);
            setAreaState(rows.length?'ready':'empty');

            setFields(old=>({
                ...old,
                bkArea:rows.some(row=>String(row.id)===old.bkArea)
                    ?old.bkArea:''
            }));
        }catch{
            if(!alive.current||version!==areasVersion.current)return;

            setAreaState('error');
            setAreas([]);
        }
    }

    function change(field:Field,value:string){
        if(busyRef.current||pin)return;

        setInvalid(old=>old.filter(id=>id!==field));

        if(field==='bkAddr'||field==='bkArea'){
            setAddressWarning('');
        }

        setFields(old=>{
            const next={...old,[field]:value};

            if(field==='bkDate')next.bkTime='';

            return next;
        });
    }

    function mark(message:string,ids:string[]=[]){
        setInvalid(ids);
        notify(message);
    }

    async function verifiedUser(){
        const {data,error}=await getBrowserClient().auth.getUser();

        if(error||data.user?.id!==userId){
            throw new Error(
                'Your session changed. Please sign in again.'
            );
        }
    }

    async function begin(){
        if(busyRef.current||pin)return;

        const currentEmergency=isEmergency();

        if(
            currentEmergency&&
            !emergencyCategories.includes(category)
        ){
            mark('Choose a service marked 24/7 during emergency hours.');
            return;
        }

        const date=currentEmergency
            ?dateString(istDate())
            :fields.bkDate;

        const time=currentEmergency
            ?currentSlot()
            :fields.bkTime;

        const address=fields.bkAddr.trim();
        const description=fields.bkNotes.trim();

        const missing=[
            !date?'bkDate':'',
            !time?'bkTime':'',
            !address?'bkAddr':'',
            !fields.bkArea?'bkArea':''
        ].filter(Boolean);

        if(missing.length){
            mark('⚠️ Please fill in all required fields',missing);
            return;
        }

        if(description.length<5||description.length>1000){
            mark(
                '⚠️ Please describe your problem in 5–1000 characters.',
                ['bkNotes']
            );
            return;
        }

        if(!currentEmergency&&(
            date<today||
            date>maxDate||
            !buildSlots(date).includes(time)||
            !workingHours(time)
        )){
            if(date<today||date>maxDate)
                mark('Choose a booking date within the available range.',['bkDate']);
            else
                mark('Choose an available time slot. Your previous slot may have expired.',['bkTime']);
            return;
        }

        const cleaning=qfCleaningRequest(
            category,fields.bkCleaningWorkload,
            fields.bkCleaningAreas,description,fields.bkCleaningBathrooms,fields.bkCleaningHall,fields.bkCleaningKitchen
        );

        if(!cleaning.ok){
            mark(cleaning.error,[cleaning.field]);
            return;
        }

        const utensils=qfUtensilRequest(
            category,fields.bkUtensilWorkload,
            fields.bkUtensilPeople,cleaning.notes,fields.bkHhWork,fields.bkClothesCount
        );

        if(!utensils.ok){
            mark(utensils.error,[utensils.field]);
            return;
        }

        const area=areas.find(row=>String(row.id)===fields.bkArea);

        if(
            !area||
            area.lat==null||
            area.lng==null||
            !Number.isFinite(Number(area.lat))||
            !Number.isFinite(Number(area.lng))
        ){
            mark(
                '⚠️ Selected area has no coordinates — cannot validate assignment.',
                ['bkArea']
            );
            return;
        }

        const areaId=Number(area.id);

        if(!Number.isSafeInteger(areaId)||areaId<1){
            mark('Please select a valid service area.',['bkArea']);
            return;
        }

        busyRef.current=true;
        setBusy(true);
        setAddressWarning('');

        const controller=new AbortController();

        abort.current=controller;

        try{
            await verifiedUser();

            const cleaned=cleanAddress(address);

            let geo=await geocodeAddress(cleaned,controller.signal);

            if(!alive.current||controller.signal.aborted)return;

            if(!geo){
                geo={
                    lat:Number(area.lat),
                    lng:Number(area.lng),
                    locality:area.name
                };

                notify(
                    "📍 We couldn't pinpoint your building automatically. Please drag the pin to your exact location on the next screen."
                );
            }

            if(!addressMatchesArea(geo.locality||cleaned,area.name)){
                setAddressWarning(
                    '⚠️ This address does not belong to the selected area. Please choose the correct area.'
                );

                setInvalid(['bkAddr']);
                return;
            }

            await verifiedUser();

            const {data:saved}=await getBrowserClient()
                .from('users')
                .select('saved_address,saved_area_id,saved_lat,saved_lng')
                .eq('id',userId)
                .single();

            if(!alive.current||controller.signal.aborted)return;

            const savedPoint=
                saved&&
                saved.saved_address===address&&
                saved.saved_lat!=null&&
                saved.saved_lng!=null&&
                Number.isFinite(Number(saved.saved_lat))&&
                Number.isFinite(Number(saved.saved_lng))
                    ?{
                        lat:Number(saved.saved_lat),
                        lng:Number(saved.saved_lng)
                    }
                    :null;

            pending.current={
                category,date,time,address,
                description:utensils.notes,
                areaId,
                emergency:currentEmergency,
                recurrence:currentEmergency||preference
                    ?null
                    :['weekly','monthly'].includes(fields.bkRecurrence)
                        ?fields.bkRecurrence
                        :null,
                preference
            };

            setPin({
                mode:savedPoint?'reuse':'map',
                start:{lat:geo.lat,lng:geo.lng},
                saved:savedPoint
            });
        }catch(error){
            if(alive.current){
                mark(
                    error instanceof Error
                        ?error.message
                        :'Could not prepare booking. Please try again.'
                );
            }
        }finally{
            busyRef.current=false;

            if(alive.current)setBusy(false);
        }
    }

    function cancelPin(){
        if(busyRef.current)return;

        pending.current=null;
        setPin(null);
    }

    function pinAgain(){
        setPin(old=>old?{...old,mode:'map'}:null);
    }

    async function submit(point:Point,saveLocation:boolean){
        if(busyRef.current||!pending.current)return;

        const request=pending.current;

        if(
            !Number.isFinite(point.lat)||
            !Number.isFinite(point.lng)||
            Math.abs(point.lat)>90||
            Math.abs(point.lng)>180
        ){
            mark('⚠️ Please confirm your location.');
            return;
        }

        if(
            request.emergency!==isEmergency()||
            (
                request.emergency&&
                request.date!==dateString(istDate())
            )
        ){
            cancelPin();

            mark(
                'Service hours changed. Review the booking date and time, then try again.'
            );

            return;
        }

        busyRef.current=true;
        setBusy(true);

        try{
            await verifiedUser();

            if(!alive.current)return;

            const sb=getBrowserClient();

            const base={
                p_category:request.category,
                p_description:request.description,
                p_date:request.date,
                p_time:request.time,
                p_address:request.address,
                p_area_id:request.areaId,
                p_customer_lat:point.lat,
                p_customer_lng:point.lng,
                p_is_emergency:request.emergency
            };

            if(request.preference&&(
                request.preference.userId!==userId||
                request.preference.is_emergency!==request.emergency
            )){
                throw new Error(
                    'Service hours or account changed. Reopen the completed booking and try again.'
                );
            }

            if(saveLocation){
                await sb.from('users').update({
                    saved_address:request.address,
                    saved_area_id:request.areaId,
                    saved_lat:point.lat,
                    saved_lng:point.lng
                }).eq('id',userId);
            }

            await verifiedUser();

            if(!alive.current)return;

            const response=request.preference
                ?await sb.rpc('post_preferred_request',{
                    ...base,
                    p_booking_id:request.preference.bookingId,
                    p_expected_fee:request.preference.preference_fee
                })
                :await sb.rpc('post_request',{
                    ...base,
                    p_payment_method:null,
                    p_recurrence:request.recurrence
                });

            if(response.error)throw response.error;

            if(!response.data?.success){
                throw new Error(
                    response.data?.error||'Unable to submit service request.'
                );
            }

            const failedPhotos=await uploadRequestPhotos(sb,String(response.data.id),takePicked());
            const video=takeVideo(); if(video)notify('Uploading video, please wait...');
            const failedVideo=await uploadRequestVideo(sb,String(response.data.id),video); draftCleared.current=true;
            sessionStorage.removeItem(key);

            pending.current=null;

            if(alive.current){
                setPin(null);
                notify('✅ Request submitted successfully!'); if(failedPhotos)notify("Request submitted, but some photos did not upload.");
                if(failedVideo)notify("Request submitted, but the video did not upload.");
                onSuccess();
            }
        }catch(error){
            if(alive.current){
                const message=error instanceof Error
                    ?error.message
                    :typeof error==='object'&&error!==null&&'message' in error
                        ?String(error.message)
                        :'Unable to submit request.';

                notify('⚠️ '+message);
            }
        }finally{
            busyRef.current=false;

            if(alive.current)setBusy(false);
        }
    }

    const areaPlaceholder={
        loading:'Loading areas…',
        ready:'Select your area…',
        empty:'No service areas available',
        error:'Could not load areas'
    }[areaState];

    const areaNote={
        loading:'Loading service areas…',
        ready:'',
        empty:'No service areas are currently configured.',
        error:'Could not load service areas. Please retry.'
    }[areaState];

    const slotPlaceholder=
        fields.bkDate===today&&!slots.length
            ?'No more slots today — pick tomorrow'
            :'Select time…';

    return {
        fields,areas,areaState,
        areaPlaceholder,areaNote,
        emergency,today,maxDate,
        slots,slotPlaceholder,
        needsPeople,placeholder,
        invalid,addressWarning,busy,
        pin,begin,change,loadAreas,
        cancelPin,pinAgain,submit
    };
}
