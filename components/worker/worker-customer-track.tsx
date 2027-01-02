
'use client';
import { qfSvgText } from "@/lib/original-svg-icons";


import {useEffect,useRef,useState} from 'react';

import {getBrowserClient} from '../../lib/supabase';
import config from '../../lib/supabase-public.json';
import {CONFIG} from '../../lib/config';
import {trackingCamera,trackingGestures,type TrackingCameraMap} from '../../lib/tracking-camera';

import {loadLeaflet} from '../customer/location-picker';
import type {Booking as WorkerBooking} from './dashboard-logic';
import {formatDistance,formatDuration,easeMarker} from '../customer/customer-extra-logic';

import {distanceMeters,point,type Point} from '../customer/booking-lifecycle-logic';

let workerRotationReady:Promise<void>|null=null;

async function loadWorkerLeaflet(){
    const L=await loadLeaflet();

    if(!workerRotationReady){
        const css=document.createElement('link');
        css.rel='stylesheet';
        css.href='/assets/vendor/leaflet-rotate-0.3.0/leaflet-rotate.css';

        const script=document.createElement('script');
        script.src='/assets/vendor/leaflet-rotate-0.3.0/leaflet-rotate.js';

        function load(resource:HTMLLinkElement|HTMLScriptElement){
            return new Promise<void>((resolve,reject)=>{
                resource.onload=()=>resolve();
                resource.onerror=()=>reject(Error('Map rotation resource failed.'));
                document.head.appendChild(resource);
            });
        }

        workerRotationReady=Promise.all([load(css),load(script)])
            .then(()=>{})
            .catch(error=>{
                css.remove();
                script.remove();
                workerRotationReady=null;
                throw error;
            });
    }

    await workerRotationReady;
    return L;
}

type WorkerGPSFix={
    workerId:string;
    lat:number;
    lng:number;
    timestamp:number;
    accuracy:number;
};

type Pair=[number,number];

type Layer={
    addTo(map:MapInstance):Layer;
    setLatLngs(points:Pair[]):void;
    setStyle(options:Record<string,unknown>):void;
};

type Marker={
    addTo(map:MapInstance):Marker;
    setLatLng(value:Pair):void;
    getLatLng():Point;
};

type MapInstance=TrackingCameraMap & {
    setView(value:Pair,zoom:number):MapInstance;
    fitBounds(values:Pair[],options:Record<string,unknown>):void;
    invalidateSize():void;
    panTo(value:Pair,options?:Record<string,unknown>):void;
    remove():void;
    stop():void;
    on(event:string,callback:()=>void):void;
};

type Leaflet={
    map(element:HTMLElement,options:Record<string,unknown>):MapInstance;
    tileLayer(url:string,options:Record<string,unknown>):{
        addTo(map:MapInstance):unknown
    };
    marker(value:Pair,options:Record<string,unknown>):Marker;
    polyline(values:Pair[],options:Record<string,unknown>):Layer;
    divIcon(options:Record<string,unknown>):unknown;
};

const pair=(value:Point):Pair=>[value.lat,value.lng];

function workerRouteDeviation(point:Point,coordinates:Pair[]){
    const y=111195;
    const x=y*Math.cos(point.lat*Math.PI/180);
    let best=Infinity;

    for(let i=1;i<coordinates.length;i++){
        const ax=(coordinates[i-1][1]-point.lng)*x;
        const ay=(coordinates[i-1][0]-point.lat)*y;
        const bx=(coordinates[i][1]-point.lng)*x;
        const by=(coordinates[i][0]-point.lat)*y;
        const dx=bx-ax;
        const dy=by-ay;

        const t=Math.max(0,Math.min(1,
            -(ax*dx+ay*dy)/(dx*dx+dy*dy||1)
        ));

        best=Math.min(best,Math.hypot(ax+t*dx,ay+t*dy));
    }

    return best;
}


function qfRemainingRoute(points:Pair[],position:Point,previous=0){
    if(points.length<2)return null;

    const sy=111195;
    const sx=sy*Math.cos(position.lat*Math.PI/180);

    let total=0;
    let best:{progress:number;offset:number}|null=null;

    const segments:{
        i:number;a:Pair;b:Pair;length:number;start:number
    }[]=[];

    for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],
            ax=(a[1]-position.lng)*sx,
            ay=(a[0]-position.lat)*sy;

        const dx=(b[1]-a[1])*sx,
            dy=(b[0]-a[0])*sy,
            length=Math.hypot(dx,dy);

        if(length<.01)continue;

        const x=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(length*length)));
        const progress=total+x*length;
        const offset=Math.hypot(ax+x*dx,ay+x*dy);

        segments.push({i,a,b,length,start:total});

        if(progress>=previous-20&&(!best||offset<best.offset-3))
            best={progress,offset};

        total+=length;
    }

    if(!best||!total)return null;

    const progress=Math.min(total,Math.max(previous,best.progress));
    const s=segments.find(s=>progress<=s.start+s.length)||segments[segments.length-1];

    const x=Math.max(0,Math.min(1,(progress-s.start)/s.length));

    const first:Pair=[
        s.a[0]+x*(s.b[0]-s.a[0]),
        s.a[1]+x*(s.b[1]-s.a[1])
    ];

    const remaining:Pair[]=total-progress<3?[]:[first,...points.slice(s.i)];

    return {
        points:remaining,
        progress,
        offset:best.offset,
        ratio:Math.max(0,1-progress/total)
    };
}

type Route={
    coordinates:Pair[];
    distance:number|null;
    duration:number|null;
    steps:{text:string;distance:number}[];
};

async function roadRoute(
    userId:string,
    from:Point,
    to:Point,
    signal:AbortSignal
):Promise<Route|null>{
    const sb=getBrowserClient();
    const verified=await sb.auth.getUser();

    if(verified.error||verified.data.user?.id!==userId)return null;

    const session=await sb.auth.getSession();

    if(session.data.session?.user.id!==userId)return null;

    const query=new URLSearchParams({
        type:'routing',
        from:from.lat+','+from.lng,
        to:to.lat+','+to.lng,
        mode:'drive'
    });

    const response=await fetch(
        config.url+'/functions/v1/geoapify-proxy?'+query,
        {
            signal,
            headers:{
                Authorization:'Bearer '+session.data.session.access_token
            }
        }
    );

    if(!response.ok)return null;

    const data=await response.json();
    const feature=data?.features?.[0];

    const coordinateArrays=
        feature?.geometry?.type==='MultiLineString'
            ?feature.geometry.coordinates
            :feature?.geometry?.type==='LineString'
                ?[feature.geometry.coordinates]
                :null;

    if(!Array.isArray(coordinateArrays))return null;

    const coordinates:Pair[]=[];

    for(const raw of coordinateArrays.flat()){
        if(!Array.isArray(raw))continue;
        const value=point(raw[1],raw[0]);

        if(value)coordinates.push(pair(value));
    }

    if(coordinates.length<2)return null;

    const distance=feature.properties?.distance;
    const duration=feature.properties?.time;

    return {
        coordinates,
        steps:((feature.properties?.legs??[]) as {steps?:{distance?:number;instruction?:{text?:string}}[]}[])
            .flatMap(leg=>leg.steps??[])
            .flatMap(step=>step.instruction?.text
                ?[{text:step.instruction.text,distance:step.distance??0}]:[]),
        distance:typeof distance==='number'&&
            Number.isFinite(distance)?distance:null,
        duration:typeof duration==='number'&&
            Number.isFinite(duration)?duration:null
    };
}

function Directions({steps}:{steps:Route['steps']}){
    if(!steps.length)return null;

    return <div className="trk-dir">
        <div className="trk-dir-next">
            <small>{steps[1]?'Next turn in '+formatDistance(steps[0].distance):'Now'}</small>
            <span>{(steps[1]??steps[0]).text}</span>
        </div>
    </div>;
}

function TrackingMap({
    worker,
    destination,
    userId,
    building,
    fix
}:{
    worker:Point;
    destination:Point|null;
    userId:string;
    building:string;
    fix:WorkerGPSFix|null;
}){
    const element=useRef<HTMLDivElement>(null);

    const mapRef=useRef<MapInstance|null>(null);
    const markerRef=useRef<Marker|null>(null);
    const customerRef=useRef<Marker|null>(null);
    const lineRef=useRef<Layer|null>(null);
    const library=useRef<Leaflet|null>(null);

    const initialWorker=useRef(worker);
    const latestWorker=useRef(worker);
    latestWorker.current=worker;

    const latestFix=useRef(fix);
    latestFix.current=fix;

    const [ready,setReady]=useState(false);
    const [error,setError]=useState('');
    const [follow,setFollow]=useState(true);

    const [route,setRoute]=useState<(Route&{origin:Point})|null>(null);
    const [routeStatus,setRouteStatus]=useState('Loading route...');
    const followRef=useRef(true);
    const framed=useRef(false);



    useEffect(()=>{
        let alive=true;
        let map:MapInstance|null=null;
        let timer:ReturnType<typeof setTimeout>|null=null;
        let touchCleanup:(()=>void)|null=null;

        void loadWorkerLeaflet().then(raw=>{
            if(!alive||!element.current)return;

            const L=raw as unknown as Leaflet;

            library.current=L;

            map=L.map(element.current,{
                zoomControl:true,
                attributionControl:true,
                dragging:true,
                touchZoom:true,
                rotate:true,
                bearing:0,
                touchRotate:true,
                dragRotate:true,
                shiftKeyRotate:true,
                rotateControl:{
                    position:'bottomleft',
                    behavior:'reset',
                    closeOnZeroBearing:true
                },
                zoomSnap:.5
            }).setView(pair(initialWorker.current),CONFIG.TRACKING_ZOOM);

            mapRef.current=map;

            L.tileLayer(
                'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                {
                    maxZoom:19,
                    className:'qf-map-tiles',
                    attribution:'&copy; OpenStreetMap contributors'
                }
            ).addTo(map);

            const workerIcon=L.divIcon({
                className:'worker-marker',
                html:"<div style=\"width:22px;height:22px;border-radius:50%;background:#ff6b35;border:3px solid white;box-shadow:0 0 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:12px;color:#fff\"><svg class=\"qf-svg-icon\" data-qf-icon=\"wrench\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z\"/></svg></div>",
                iconSize:[28,28],
                iconAnchor:[14,14]
            });

            markerRef.current=L.marker(
                pair(latestWorker.current),
                {icon:workerIcon}
            ).addTo(map);

            const pauseFollow=()=>{
                if(!followRef.current)return;
                followRef.current=false;
                map?.stop();
                setFollow(false);
            };

            touchCleanup=trackingGestures(map,pauseFollow);

            timer=setTimeout(()=>map?.invalidateSize(),420);

            setReady(true);
        }).catch(()=>{
            if(alive)setError('Unable to load tracking map. Please try again.');
        });

        return ()=>{
            alive=false;

            if(timer)clearTimeout(timer);

            touchCleanup?.();
            map?.remove();

            mapRef.current=null;
            markerRef.current=null;
            customerRef.current=null;
            lineRef.current=null;
            library.current=null;
        };
    },[]);

    useEffect(()=>{
        if(!ready||!mapRef.current||!markerRef.current)return;


        const marker=markerRef.current;
        const from=marker.getLatLng();
        let frame=0;

        if(matchMedia('(prefers-reduced-motion: reduce)').matches){
            marker.setLatLng(pair(worker));
        }else{
            const start=performance.now();

            function tick(now:number){
                const progress=Math.min(1,(now-start)/250);
                const ease=easeMarker(progress);

                marker?.setLatLng([
                    from.lat+(worker.lat-from.lat)*ease,
                    from.lng+(worker.lng-from.lng)*ease
                ]);

                if(progress<1)frame=requestAnimationFrame(tick);
            }

            frame=requestAnimationFrame(tick);
        }


        if(followRef.current&&(framed.current||!destination)){
            trackingCamera(
                mapRef.current,
                worker,
                customerRef.current?.getLatLng()
            );
        }
        return ()=>cancelAnimationFrame(frame);
    },[ready,worker.lat,worker.lng,destination?.lat,destination?.lng]);

    const targetLat=destination?.lat;
    const targetLng=destination?.lng;

    useEffect(()=>{
        const target=point(targetLat,targetLng);
        const map=mapRef.current;
        const L=library.current;

        if(!ready||!target||!map||!L)return;

        if(!customerRef.current){
            const icon=L.divIcon({
                className:'customer-marker',
                html:"<div style=\"width:20px;height:20px;border-radius:50%;background:#2f9e5c;border:3px solid white;box-shadow:0 0 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:11px;color:#fff\"><svg class=\"qf-svg-icon\" data-qf-icon=\"home\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 10.5 12 3l9 7.5\"/><path d=\"M5 9.5V20h14V9.5\"/><path d=\"M10 20v-6h4v6\"/></svg></div>",
                iconSize:[28,28],
                iconAnchor:[14,14]
            });

            customerRef.current=L.marker(
                pair(target),{icon}
            ).addTo(map);
        }else customerRef.current.setLatLng(pair(target));

        if(followRef.current){
            trackingCamera(map,latestWorker.current,target,!framed.current);
        }
        framed.current=true;
    },[ready,targetLat,targetLng]);

    useEffect(()=>{
        if(!destination)return;
        setRoute(null);
        setRouteStatus('Loading route...');

        let active=true;
        let running=false;
        let controller:AbortController|null=null;

        let routePoints:Pair[]|null=null;
        let remainingPoints:Pair[]|null=null;
        let fullRoute:Route|null=null;
        let routeProgress=0;
        let routeOrigin:Point|null=null;

        function trimRoute(from:Point,force=false){
            const fix=latestFix.current;

            if(!routePoints||!fullRoute||!routeOrigin||!fix||
                Date.now()-fix.timestamp>12000||
                !Number.isFinite(fix.accuracy)||fix.accuracy>50)return;

            const r=qfRemainingRoute(routePoints,from,routeProgress);

            if(!r||r.offset>Math.max(30,fix.accuracy*1.5))return;

            if(!force&&r.progress-routeProgress<.5)return;

            routeProgress=r.progress;
            remainingPoints=r.points;

            let passed=(fullRoute.distance??0)*(1-r.ratio);

            const steps=fullRoute.steps.filter(step=>{
                if(passed>=step.distance){
                    passed-=step.distance;
                    return false;
                }
                return true;
            });

            if(steps.length)
                steps[0]={...steps[0],distance:Math.max(0,steps[0].distance-passed)};

            setRoute({
                ...fullRoute,
                origin:routeOrigin,
                coordinates:r.points,
                distance:fullRoute.distance===null?null:fullRoute.distance*r.ratio,
                duration:fullRoute.duration===null?null:fullRoute.duration*r.ratio,
                steps
            });
        }
        let lastAttempt=0;
        let lastOrigin:Point|null=null;
        let lastDeviationFix=0;
        let offRouteCount=0;
        let rerouteNeeded=false;
        let runningDetour=false;

        let failures=0;
        let retryAt=0;

        function markUpdating(message:string){
            setRouteStatus(message);
            setRoute(null);

            // Preserve the previous road geometry but hide stale directions.
            lineRef.current?.setStyle({opacity:.35});
        }

        async function refresh(){
            if(!active||!destination||document.hidden)return;
            const now=Date.now();
            const from=latestWorker.current;
            const currentFix=latestFix.current;

            if(routePoints&&currentFix&&
                currentFix.timestamp>lastDeviationFix&&
                now-currentFix.timestamp<=12000&&
                currentFix.timestamp<=now+5000){

                lastDeviationFix=currentFix.timestamp;

                if(Number.isFinite(currentFix.accuracy)&&
                    currentFix.accuracy<=50){

                    const deviation=workerRouteDeviation({
                        lat:currentFix.lat,
                        lng:currentFix.lng
                    },remainingPoints&&remainingPoints.length>=2?remainingPoints:routePoints);

                    const accuracy=currentFix.accuracy;
                    const threshold=Math.max(18,accuracy*1.2);
                    const confident=accuracy<=20&&deviation>Math.max(22,accuracy*1.5);
                    offRouteCount=confident?2:deviation>threshold
                        ?offRouteCount+1
                        :0;
                }else{
                    offRouteCount=0;
                }
            }

            const detour=offRouteCount>=2||rerouteNeeded;

            if(detour){
                if(!rerouteNeeded&&!failures)
                    markUpdating('Route changed - recalculating...');
                rerouteNeeded=true;
            }else if(!failures){
                trimRoute(from);
            }

            if(running){
                if(detour&&!runningDetour&&lastOrigin&&distanceMeters(lastOrigin,from)>=15)
                    controller?.abort();
                return;
            }

            const interval=detour?1500:8000;

            if(lastAttempt&&now-lastAttempt<interval)return;
            if(now<retryAt)return;

            if(routePoints&&!detour&&!failures&&lastOrigin&&
                distanceMeters(lastOrigin,from)<10)return;

            running=true;
            runningDetour=detour;
            lastAttempt=now;
            lastOrigin=from;

            controller=new AbortController();

            try{
                const signal=AbortSignal.any([
                    controller.signal,
                    AbortSignal.timeout(12000)
                ]);

                const result=await roadRoute(
                    userId,from,destination,signal
                );

                if(!active||controller.signal.aborted)return;

                if(!result||result.coordinates.length<2){
                    throw Error('Road route unavailable.');
                }

                const latest=latestWorker.current;
                const freshFix=latestFix.current;
                if(distanceMeters(from,latest)>=15&&freshFix&&
                    Date.now()-freshFix.timestamp<=12000&&freshFix.timestamp<=Date.now()+5000&&
                    Number.isFinite(freshFix.accuracy)&&freshFix.accuracy<=50&&
                    workerRouteDeviation(latest,result.coordinates)>Math.max(24,freshFix.accuracy*1.5)){
                    rerouteNeeded=true;
                    offRouteCount=2;
                    markUpdating('Route changed - recalculating...');
                    return;
                }

                routePoints=result.coordinates;
                remainingPoints=result.coordinates;
                fullRoute=result;
                routeOrigin=from;
                routeProgress=0;
                offRouteCount=0;
                rerouteNeeded=false;
                failures=0;
                retryAt=0;

                setRoute({...result,origin:from});
                trimRoute(latestWorker.current,true);
                setRouteStatus('');

            }catch{
                if(active&&!controller?.signal.aborted){
                    failures++;

                    retryAt=Date.now()+
                        Math.min(30000,3000*Math.pow(2,failures-1));

                    markUpdating('Route unavailable - retrying...');
                }
            }finally{
                running=false;
            }
        }

        void refresh();

        // Check locally every second without increasing ordinary API calls.
        const timer=setInterval(()=>void refresh(),1000);

        return ()=>{
            active=false;
            clearInterval(timer);
            controller?.abort();
        };
    },[userId,targetLat,targetLng]);

    useEffect(()=>{
        if(!ready||!mapRef.current||!library.current)return;

        if(!route){
            lineRef.current?.setLatLngs([]);
            if(followRef.current)trackingCamera(mapRef.current,latestWorker.current,customerRef.current?.getLatLng(),false,[]);
            return;
        }

        if(lineRef.current){
            lineRef.current.setLatLngs(route.coordinates);
            lineRef.current.setStyle({opacity:.85});
        }else{
            lineRef.current=library.current.polyline(route.coordinates,{
                color:'#2563eb',
                weight:4,
                opacity:.85,
                lineCap:'round',
                lineJoin:'round'
            }).addTo(mapRef.current);
        }
        if(followRef.current)trackingCamera(mapRef.current,latestWorker.current,
            customerRef.current?.getLatLng(),false,route.coordinates);
    },[ready,route]);

    return <>
        <div style={{position:'relative'}}>
        <div className="trk-map" ref={element}/>

        {qfSvgText((!follow&&
            <button type="button"
                className="trk-recenter-btn" style={{display:'block'}}
                onClick={()=>{
                    followRef.current=true;
                    setFollow(true);

                    trackingCamera(
                        mapRef.current,
                        latestWorker.current,
                        customerRef.current?.getLatLng(),
                        true,route?.coordinates??[]
                    );
                }}>
                ⦿ Re-center
            </button>))
        }

        </div>
        <div className="trk-meta">
            <span className="trk-dot"/>
            <span>{qfSvgText((error||routeStatus||'📍 Live tracking'))}</span>
        </div>

        <div className="trk-building">{qfSvgText((building?'🏠 '+building:''))}</div>
        <Directions steps={route?.steps??[]}/>
        <div className="trk-eta-panel" style={{display:'flex',gap:'1rem'}}>
            <span>{qfSvgText("🚗 Distance to Customer")}<br/>
                <b>{qfSvgText((formatDistance(route?.distance??null)))}</b>
            </span>

            <span>{qfSvgText("⏱ ETA")}<br/>
                <b>{qfSvgText((formatDuration(route?.duration??null)))}</b>
            </span>
        </div>
    </>;
}


export function CustomerTrack({
 booking,userId
}:{
 booking:WorkerBooking;
 userId:string;
}){
 const [open,setOpen]=useState(false);
 const [fallback,setFallback]=useState<Point|null>(null);
 const [building,setBuilding]=useState('');

 const exact=point(booking.customer_lat,booking.customer_lng);
 const [localFix,setLocalFix]=useState<WorkerGPSFix|null>(null);

 useEffect(()=>{
    function receive(event:Event){
        const fix=(event as CustomEvent<WorkerGPSFix>).detail;

        if(!fix||fix.workerId!==userId||
            !point(fix.lat,fix.lng)||
            !Number.isFinite(fix.timestamp)||
            Date.now()-fix.timestamp>30000||
            fix.timestamp>Date.now()+5000)return;

        setLocalFix(previous=>
            previous?.workerId===userId&&previous.timestamp>=fix.timestamp
                ?previous
                :fix
        );
    }

    window.addEventListener('qf:worker-gps',receive);

    return ()=>{
        window.removeEventListener('qf:worker-gps',receive);
    };
 },[userId]);

 const worker=localFix&&localFix.workerId===userId&&
    Date.now()-localFix.timestamp<=30000
        ?point(localFix.lat,localFix.lng)
        :point(booking.worker_live_lat,booking.worker_live_lng);
 const areaId=booking.area_id??booking.areaId;
 const target=exact??fallback;
 const accepted=booking.status==='Accepted';

 useEffect(()=>{
  setFallback(null);

  if(!open||!accepted||exact||areaId==null)return;

  let active=true;

  void (async()=>{
   const sb=getBrowserClient();
   const auth=await sb.auth.getUser();

   if(auth.error||auth.data.user?.id!==userId||!active)return;

   const r=await sb.from('areas')
    .select('lat,lng').eq('id',areaId).single();

   if(active&&!r.error)
    setFallback(point(r.data?.lat,r.data?.lng));
  })().catch(()=>{});

  return ()=>{active=false;};
 },[open,accepted,userId,areaId,exact?.lat,exact?.lng]);

 useEffect(()=>{
  setBuilding('');

  if(!open||!accepted||!target)return;

  let active=true;
  const controller=new AbortController();

  void (async()=>{
   const sb=getBrowserClient();
   const verified=await sb.auth.getUser();

   if(!active||verified.error||verified.data.user?.id!==userId)
    return;

   const session=await sb.auth.getSession();

   if(!active||session.data.session?.user.id!==userId)return;

   const params=new URLSearchParams({
    type:'reverse',
    lat:String(target.lat),
    lon:String(target.lng)
   });

   const r=await fetch(
    config.url+'/functions/v1/geoapify-proxy?'+params,
    {
     signal:controller.signal,
     headers:{
      Authorization:'Bearer '+session.data.session.access_token
     }
    }
   );

   if(!active||!r.ok)return;

   const data=await r.json();
   const p=data?.features?.[0]?.properties||{};

   if(active)setBuilding(String(
    p.building||p.amenity||p.name||p.housename||
    p.street||p.suburb||p.locality||''
   ));
  })().catch(()=>{});

  return ()=>{
   active=false;
   controller.abort();
  };
 },[open,accepted,userId,target?.lat,target?.lng]);

 if(!accepted)return null;

 return <>
  <button className={'trk-toggle'+(open?' open':'')}
   id={'trkc-btn-'+booking.id}
   aria-expanded={open} onClick={()=>setOpen(x=>!x)}>{qfSvgText("📍 Track Customer ")}<span className="trk-arr">{qfSvgText((open?'▲':'▼'))}</span>
  </button>

  <div className={'trk-wrap'+(open?' open':'')}
   id={'trkc-wrap-'+booking.id}>
   <div className="trk-body">

    {qfSvgText((open&&(worker&&target?
     <TrackingMap worker={worker} destination={target}
      userId={userId} building={building}
      fix={localFix?.workerId===userId?localFix:null}/>:
     <>
      <div className="trk-map"/>
      <div className="trk-meta">
       <span className="trk-dot"/>
       {qfSvgText((!worker?'Waiting for your location...':'Customer location unavailable'))}
      </div>
      <div className="trk-eta-panel">
       <span>{qfSvgText("🚗 Distance to Customer")}<br/><b>--</b></span>
       <span>{qfSvgText("⏱ ETA")}<br/><b>--</b></span>
      </div>
     </>)))}

   </div>
  </div>
 </>;
}