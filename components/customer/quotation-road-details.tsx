
'use client';
import { qfSvgText } from "@/lib/original-svg-icons";


import {useEffect,useRef,useState} from 'react';
import config from '../../lib/supabase-public.json';
import {verifyOwner} from './use-customer-extras';
import {formatDistance,formatDuration} from './customer-extra-logic';

type Result={distance:number;duration:number};

const cache=new Map<string,{value:Result;timestamp:number}>();

export default function QuotationRoadDetails({
    quoteId,userId
}:{quoteId:string;userId:string}){
    const key=userId+':'+quoteId;

    const cached=cache.get(key);

    const [result,setResult]=useState<Result|null>(
        cached&&Date.now()-cached.timestamp<60000
            ?cached.value:null
    );

    const [loading,setLoading]=useState(false);
    const [error,setError]=useState('');
    const pending=useRef<AbortController|null>(null);

    useEffect(()=>()=>pending.current?.abort(),[]);

    async function load(){
        if(pending.current)return;

        const controller=new AbortController();
        pending.current=controller;

        setLoading(true);
        setError('');

        try{
            const sb=await verifyOwner(userId);
            const session=await sb.auth.getSession();

            if(session.data.session?.user.id!==userId||
                controller.signal.aborted)return;

            const params=new URLSearchParams({
                type:'quotation-routing',
                quote_id:quoteId
            });

            const response=await fetch(
                config.url+'/functions/v1/geoapify-proxy?'+params,
                {
                    headers:{
                        Authorization:'Bearer '+
                            session.data.session.access_token
                    },
                    cache:'no-store',
                    signal:controller.signal
                }
            );

            if(!response.ok)throw Error('Route unavailable');

            const data=await response.json();

            if(typeof data.distance!=='number'||
                typeof data.duration!=='number'||
                !Number.isFinite(data.distance)||
                !Number.isFinite(data.duration)||
                data.distance<0||data.duration<0)
                throw Error('Invalid route result');

            const latest=await sb.auth.getSession();

            if(controller.signal.aborted||
                latest.data.session?.user.id!==userId)return;

            const value={
                distance:data.distance,
                duration:data.duration
            };

            if(cache.size>=200)cache.clear();

            cache.set(key,{value,timestamp:Date.now()});
            setResult(value);

        }catch{
            if(!controller.signal.aborted)
                setError('Route unavailable. Approximate distance is still available.');
        }finally{
            if(pending.current===controller)pending.current=null;

            if(!controller.signal.aborted)setLoading(false);
        }
    }

    return <div className="quotation-route-details">
        {qfSvgText((result?<>
            <div className="quotation-road-distance">{qfSvgText("🛣️ Road distance: ")}{qfSvgText((formatDistance(result.distance)))}
            </div>
            <div className="quotation-eta">{qfSvgText("⏱️ Estimated travel time: ")}{qfSvgText((formatDuration(result.duration)))}
            </div>
            <p className="quotation-route-note">
                Estimate from the professional's location when checked.
                Actual arrival time may vary as the professional moves.
            </p>
        </>:<>
            <button type="button" className="btn quotation-route-btn"
                disabled={loading} onClick={()=>void load()}>
                {qfSvgText((loading?'⏳ Calculating route...':'🛣️ Check Road Distance & ETA'))}
            </button>
            {qfSvgText((error&&<p role="alert">{qfSvgText((error))}</p>))}
        </>))}
    </div>;
}
