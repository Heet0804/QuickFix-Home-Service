
'use client';
import { qfSvgText } from "@/lib/original-svg-icons";


import {useEffect,useRef,useState} from 'react';

import {getBrowserClient} from '../../lib/supabase';
import config from '../../lib/supabase-public.json';
import {CONFIG} from '../../lib/config';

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
};

type Pair=[number,number];

type Layer={
    addTo(map:MapInstance):Layer;
    setLatLngs(points:Pair[]):void;
};

type Marker={
    addTo(map:MapInstance):Marker;
    setLatLng(value:Pair):void;
    getLatLng():Point;
};

type MapInstance={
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
    building
}:{
    worker:Point;
    destination:Point|null;
    userId:string;
    building:string;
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

    const [ready,setReady]=useState(false);
    const [error,setError]=useState('');
    const [follow,setFollow]=useState(true);
    
    const [route,setRoute]=useState<(Route&{origin:Point})|null>(null);
    const followRef=useRef(true);
    const framed=useRef(false);

    const lastRequest=useRef<{
        timestamp:number;
        worker:Point;
        destination:Point;
    }|null>(null);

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
                followRef.current=false;
                map?.stop();
                setFollow(false);
            };

            map.on('dragstart rotatestart',pauseFollow);

            const mapElement=element.current;

            const touchStart=(event:TouchEvent)=>{
                if(event.touches.length>=2)pauseFollow();
            };

            mapElement.addEventListener('touchstart',touchStart,{passive:true});

            touchCleanup=()=>{
                mapElement.removeEventListener('touchstart',touchStart);
            };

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


        if(followRef.current&&framed.current){
            mapRef.current.panTo(
                pair(worker),{animate:true,duration:.25}
            );
        }
        return ()=>cancelAnimationFrame(frame);
    },[ready,worker.lat,worker.lng]);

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

        if(!framed.current){
            if(followRef.current)map.fitBounds(
                [pair(latestWorker.current),pair(target)],
                {padding:[30,30],maxZoom:18}
            );

            framed.current=true;
        }
    },[ready,targetLat,targetLng]);

    useEffect(()=>{
        if(!ready||!destination)return;

        let active=true;
        let controller:AbortController|null=null;
        let running=false;

        async function refresh(){
            if(!active||running||!destination)return;

            const from=latestWorker.current;
            const previous=lastRequest.current;

            if(previous&&(
                Date.now()-previous.timestamp<8000||
                (
                    distanceMeters(previous.worker,from)<10&&
                    distanceMeters(previous.destination,destination)<10
                )
            ))return;

            running=true;

            controller=new AbortController();

            lastRequest.current={
                timestamp:Date.now(),
                worker:from,
                destination
            };

            try{
                const result=await roadRoute(
                    userId,from,destination,controller.signal
                );

                if(!active)return;

                if(!result){
                    lastRequest.current=null;
                    setRoute(null);
                    return;
                }

                setRoute({...result,origin:from});

                const map=mapRef.current;
                const L=library.current;

                if(!map||!L)return;

                if(lineRef.current){
                    lineRef.current.setLatLngs(result.coordinates);
                }else{
                    lineRef.current=L.polyline(result.coordinates,{
                        color:'#2563eb',
                        weight:4,
                        opacity:.85,
                        lineCap:'round',
                        lineJoin:'round'
                    }).addTo(map);
                }
            }catch{
                if(active){
                    lastRequest.current=null;
                    setRoute(null);
                }
            }finally{
                running=false;
            }
        }

        void refresh();

        // Check for movement more frequently while preserving the 8s API throttle.
        const timer=setInterval(()=>void refresh(),2000);

        return ()=>{
            active=false;
            clearInterval(timer);
            controller?.abort();
        };
    },[ready,userId,targetLat,targetLng]);

    return <>
        <div style={{position:'relative'}}>
        <div className="trk-map" ref={element}/>

        {qfSvgText((!follow&&
            <button type="button"
                className="trk-recenter-btn" style={{display:'block'}}
                onClick={()=>{
                    followRef.current=true;
                    setFollow(true);

                    mapRef.current?.panTo(
                        pair(latestWorker.current),
                        {animate:true,duration:.6}
                    );
                }}>
                ⦿ Re-center
            </button>))
        }

        </div>
        <div className="trk-meta">
            <span className="trk-dot"/>
            <span>{qfSvgText((error||'📍 Live tracking'))}</span>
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
      userId={userId} building={building}/>:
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