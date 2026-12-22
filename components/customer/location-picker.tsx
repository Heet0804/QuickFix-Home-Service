'use client';
import { qfSvgText } from "@/lib/original-svg-icons";


import {useEffect,useRef,useState} from 'react';
import type {Point} from './booking-logic';

interface MapInstance{
    setView(point:[number,number],zoom:number):MapInstance;
    on(event:'click',callback:(event:{latlng:Point})=>void):MapInstance;
    remove():void;
    invalidateSize():void;
}

interface MarkerInstance{
    addTo(map:MapInstance):MarkerInstance;
    setLatLng(point:Point):MarkerInstance;
    getLatLng():Point;
}

interface Leaflet{
    map(element:HTMLElement,options:{
        zoomControl:boolean;
        attributionControl:boolean;
        zoomSnap:number;
    }):MapInstance;

    tileLayer(url:string,options:{
        maxZoom:number;
        className:string;
        attribution:string;
    }):{addTo(map:MapInstance):unknown};

    marker(point:[number,number],options:{
        draggable:boolean;
    }):MarkerInstance;
}

let leafletPromise:Promise<Leaflet>|null=null;

export function loadLeaflet():Promise<Leaflet>{
    if(leafletPromise)return leafletPromise;

    const w=window as Window&{L?:Leaflet};

    if(w.L)return Promise.resolve(w.L);

    const css=document.createElement('link');
    css.rel='stylesheet';
    css.href='/assets/vendor/leaflet-1.9.4/leaflet.css';
    css.integrity='sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
    css.crossOrigin='anonymous';

    const script=document.createElement('script');
    script.src='/assets/vendor/leaflet-1.9.4/leaflet.js';
    script.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
    script.crossOrigin='anonymous';

    function load(element:HTMLLinkElement|HTMLScriptElement){
        return new Promise<void>((resolve,reject)=>{
            element.onload=()=>resolve();
            element.onerror=()=>reject(
                new Error('Unable to load map resources.')
            );

            document.head.appendChild(element);
        });
    }

    leafletPromise=Promise.all([load(css),load(script)]).then(()=>{
        if(!w.L)throw new Error('Unable to load Leaflet.');

        return w.L;
    }).catch(error=>{
        css.remove();
        script.remove();
        leafletPromise=null;

        throw error;
    });

    return leafletPromise;
}

export default function LocationPicker({
    start,
    busy,
    onConfirm,
    onCancel
}:{
    start:Point;
    busy:boolean;
    onConfirm:(point:Point)=>void;
    onCancel:()=>void;
}){
    const element=useRef<HTMLDivElement>(null);
    const markerRef=useRef<MarkerInstance|null>(null);

    const [ready,setReady]=useState(false);
    const [error,setError]=useState('');

    useEffect(()=>{
        let alive=true;
        let map:MapInstance|null=null;
        let timer:ReturnType<typeof setTimeout>|null=null;

        void loadLeaflet().then(L=>{
            if(!alive||!element.current)return;

            map=L.map(element.current,{
                zoomControl:true,
                attributionControl:true,
                zoomSnap:.5
            }).setView([start.lat,start.lng],18);

            L.tileLayer(
                'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                {
                    maxZoom:19,
                    className:'qf-map-tiles',
                    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                }
            ).addTo(map);

            const marker=L.marker(
                [start.lat,start.lng],
                {draggable:true}
            ).addTo(map);

            markerRef.current=marker;

            map.on('click',event=>marker.setLatLng(event.latlng));

            timer=setTimeout(()=>map?.invalidateSize(),420);

            setReady(true);
        }).catch(()=>{
            if(alive)setError('Unable to load the map. Please try again.');
        });

        return ()=>{
            alive=false;

            if(timer)clearTimeout(timer);

            markerRef.current=null;
            map?.remove();
        };
    },[start.lat,start.lng]);

    return <div
        className="overlay on"
        id="pinLocationModal"
        role="dialog"
        aria-modal="true"
        aria-label="Pin Your Exact Building Location"
        onClick={e=>{
            if(e.target===e.currentTarget&&!busy)onCancel();
        }}
        onKeyDown={e=>{
            if(e.key==='Escape'&&!busy)onCancel();
        }}
    >
        <div className="modal qf-static-max-width-3">
            <div className="mico qf-static-background">
                <svg className="ic" aria-hidden="true">
                    <use href="#i-home"/>
                </svg>
            </div>

            <h2>Pin Your Exact Building Location</h2>

            <p className="qf-static-font-size-color-8">
                Drag the marker, or tap the map, to place it exactly on your building.
            </p>

            <div
                ref={element}
                id="pinMapEl"
                className="qf-static-width-height-2"
            />

            {qfSvgText((error&&<p role="alert">{qfSvgText((error))}</p>))}

            <button
                className="btn bp bfull blg"
                id="confirmPinBtn"
                disabled={!ready||busy}
                onClick={()=>{
                    const point=markerRef.current?.getLatLng();

                    if(point)onConfirm({lat:point.lat,lng:point.lng});
                }}
            >
                {qfSvgText((busy?'Submitting request...':'Confirm Location'))}
            </button>

            <button
                type="button"
                className="btn bo bfull"
                disabled={busy}
                onClick={onCancel}
            >
                Cancel
            </button>
        </div>
    </div>;
}
