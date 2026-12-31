
'use client';
import { qfSvgText } from "@/lib/original-svg-icons";


import {useEffect,useRef,useState} from 'react';

import {getBrowserClient} from '../../lib/supabase';
import config from '../../lib/supabase-public.json';
import {CONFIG} from '../../lib/config';
import {trackingCamera,trackingGestures,type TrackingCameraMap} from '../../lib/tracking-camera';

import {loadLeaflet} from './location-picker';
import {newSpeed,feedSpeed,estimateEta,remainingDistance,formatDistance,formatDuration,easeMarker} from './customer-extra-logic';

import {
    distanceMeters,
    freshWorker,
    point,
    revealBooking,
    type Booking,
    type Point
} from './booking-lifecycle-logic';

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

type MapInstance=TrackingCameraMap & {
    setView(value:Pair,zoom:number):MapInstance;
    fitBounds(values:Pair[],options:Record<string,unknown>):void;
    invalidateSize():void;
    panTo(value:Pair,options?:Record<string,unknown>):void;
    remove():void;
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
        distance:typeof distance==='number'&&
            Number.isFinite(distance)?distance:null,
        duration:typeof duration==='number'&&
            Number.isFinite(duration)?duration:null
    };
}

function TrackingMap({
    worker,
    destination,
    userId,
    timestamp,
    live
}:{
    worker:Point;
    destination:Point|null;
    userId:string;
    timestamp:string|null;
    live:boolean;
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
    const [speed,setSpeed]=useState(newSpeed);

    useEffect(()=>{
        setSpeed(previous=>feedSpeed(
            previous,
            {lat:worker.lat,lng:worker.lng},
            Date.parse(timestamp||'')
        ));
    },[worker.lat,worker.lng,timestamp]);

    const remaining=route&&live
        ?remainingDistance(route.distance,route.origin,worker)
        :null;

    const eta=estimateEta(remaining,speed,live?route?.duration??null:null);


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
        let gestureCleanup:(()=>void)|null=null;

        void loadLeaflet().then(raw=>{
            if(!alive||!element.current)return;

            const L=raw as unknown as Leaflet;

            library.current=L;

            map=L.map(element.current,{
                zoomControl:true,
                attributionControl:true,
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
                html:"<div style=\"width:22px;height:22px;border-radius:50%;background:#ff6b35;border:3px solid white;display:flex;align-items:center;justify-content:center\"><svg class=\"qf-svg-icon\" data-qf-icon=\"wrench\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z\"/></svg></div>",
                iconSize:[28,28],
                iconAnchor:[14,14]
            });

            markerRef.current=L.marker(
                pair(latestWorker.current),
                {icon:workerIcon}
            ).addTo(map);

            gestureCleanup=trackingGestures(map,()=>{
                followRef.current=false;
                map?.stop();
                setFollow(false);
            });

            timer=setTimeout(()=>map?.invalidateSize(),420);

            setReady(true);
        }).catch(()=>{
            if(alive)setError('Unable to load tracking map. Please try again.');
        });

        return ()=>{
            alive=false;

            if(timer)clearTimeout(timer);

            gestureCleanup?.();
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
                const progress=Math.min(1,(now-start)/900);
                const ease=easeMarker(progress);

                marker?.setLatLng([
                    from.lat+(worker.lat-from.lat)*ease,
                    from.lng+(worker.lng-from.lng)*ease
                ]);

                if(progress<1)frame=requestAnimationFrame(tick);
            }

            frame=requestAnimationFrame(tick);
        }


        if(followRef.current&&live&&(framed.current||!destination)){
            trackingCamera(
                mapRef.current,
                worker,
                customerRef.current?.getLatLng()
            );
        }
        return ()=>cancelAnimationFrame(frame);
    },[ready,worker.lat,worker.lng,live,destination?.lat,destination?.lng]);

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
                html:"<div style=\"width:22px;height:22px;border-radius:50%;background:#198754;border:3px solid white;display:flex;align-items:center;justify-content:center\"><svg class=\"qf-svg-icon\" data-qf-icon=\"home\" viewBox=\"0 0 24 24\" width=\"1em\" height=\"1em\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M3 10.5 12 3l9 7.5\"/><path d=\"M5 9.5V20h14V9.5\"/><path d=\"M10 20v-6h4v6\"/></svg></div>",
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

        const timer=setInterval(()=>void refresh(),8000);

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

                    trackingCamera(
                        mapRef.current,
                        latestWorker.current,
                        customerRef.current?.getLatLng(),
                        true
                    );
                }}>
                ⦿ Re-center
            </button>))
        }

        </div>
        <div className="trk-meta">
            <span className="trk-dot"/>
            <span>{qfSvgText((error||(live?'':'Last known location, updated '+Math.max(1,Math.round((Date.now()-Date.parse(timestamp||''))/60000))+' min ago')||'📍 Live professional location'))}</span>
        </div>

        <div className="trk-eta-panel qf-static-display-gap-7 qf-trk-eta-stack">
            <span>{qfSvgText("🚗 Distance Remaining")}<br/>
                <b>{qfSvgText((formatDistance(remaining)))}</b>
            </span>

            <span>{qfSvgText("⏱ ETA")}<br/>
                <b>{qfSvgText((formatDuration(eta.seconds)))}</b>
                {live&&eta.live&&eta.speed!==null&&
                    <small className="qf-trk-speed">{Math.round(eta.speed*3.6)} km/h</small>
                }
            </span>
        </div>
    </>;
}

export default function BookingTracking({
    booking,userId
}:{
    booking:Booking;
    userId:string;
}){
    const [fallback,setFallback]=useState<Point|null>(null);

    const revealed=revealBooking(booking);

    const live=!!freshWorker(booking);
    const worker=point(booking.worker_live_lat,booking.worker_live_lng);

    const exact=point(
        booking.customer_lat,booking.customer_lng
    );

    const areaId=booking.area_id;

    useEffect(()=>{
        if(!revealed||!worker||exact||areaId===null)return;

        let alive=true;

        void getBrowserClient().from('areas')
            .select('lat,lng')
            .eq('id',areaId)
            .single()
            .then(({data,error})=>{
                if(alive&&!error){
                    setFallback(point(data?.lat,data?.lng));
                }
            });

        return ()=>{alive=false;};
    },[revealed,!!worker,!!exact,areaId]);

    if(!revealed)return <div className="trk-map">
        <div className="trk-lock qf-static-height-width">
            <div className="qf-static-font-size">{qfSvgText("🔒")}</div>
            <div className="qf-static-font-size-font-weight-9">
                Tracking unlocks<br/>
                10 minutes before your booking.
            </div>
        </div>
    </div>;

    if(!worker)return <>
        <div className="trk-map"/>
        <div className="trk-meta">
            <span className="trk-dot"/>
            Waiting for {qfSvgText((booking.worker_last_seen?'updated ':''))}
            professional location...
        </div>
    </>;

    return <TrackingMap
        worker={worker}
        destination={exact??fallback}
        userId={userId}
        timestamp={booking.worker_last_seen}
        live={live}
    />;
}
