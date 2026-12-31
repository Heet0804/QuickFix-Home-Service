import {distanceMeters,type Point} from '../components/customer/booking-lifecycle-logic';

type Pair=[number,number];

export type TrackingCameraMap={
    getSize():{x:number;y:number};
    getZoom():number;
    getBoundsZoom(bounds:Pair[],inside:boolean,padding:Pair):number;
    getContainer():HTMLElement;
    flyTo(center:Pair,zoom:number,options:Record<string,unknown>):void;
    panTo(center:Pair,options:Record<string,unknown>):void;
    stop():void;
    on(events:string,callback:()=>void):void;
    off(events:string,callback:()=>void):void;
};

const history=new WeakMap<
    TrackingCameraMap,
    {worker:Point;target:Point|null;at:number}
>();

export function trackingCamera(
    map:TrackingCameraMap|null,
    worker:Point,
    target?:Point|null,
    force=false
){
    if(!map||!Number.isFinite(worker.lat)||!Number.isFinite(worker.lng))return;

    const size=map.getSize();
    if(size.x<100||size.y<100)return;

    const previous=history.get(map);
    const to=target&&Number.isFinite(target.lat)&&Number.isFinite(target.lng)?target:null;
    const now=Date.now();

    const moved=!previous||distanceMeters(previous.worker,worker)>=5;

    const targetChanged=!previous||!!previous.target!==!!to||
        (!!to&&!!previous.target&&distanceMeters(previous.target,to)>=5);

    if(!force&&previous&&!moved&&!targetChanged)return;
    if(!force&&previous&&now-previous.at<550)return;

    let center:Pair=[worker.lat,worker.lng],zoom=map.getZoom();

    if(to){
        const distance=distanceMeters(worker,to);
        const limit=distance>2000?15:distance>500?16.5:distance>100?18:19;

        const fit=map.getBoundsZoom(
            [[worker.lat,worker.lng],[to.lat,to.lng]],
            false,
            [80,80]
        );

        zoom=Math.min(limit,Number.isFinite(fit)?fit:limit);
        center=[(worker.lat+to.lat)/2,(worker.lng+to.lng)/2];
    }

    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    history.set(map,{
        worker:{...worker},
        target:to?{...to}:null,
        at:now
    });

    if(Math.abs(map.getZoom()-zoom)>=.25){
        map.flyTo(center,zoom,{animate:!reduce,duration:.6});
    }else{
        map.panTo(center,{animate:!reduce,duration:.35});
    }
}

export function trackingGestures(map:TrackingCameraMap,pause:()=>void){
    const el=map.getContainer();

    const touch=(e:TouchEvent)=>{
        if(e.touches.length>=2)pause();
    };

    const control=(e:PointerEvent)=>{
        if(e.target instanceof Element&&
           e.target.closest('.leaflet-control-zoom, .leaflet-control-rotate'))pause();
    };

    const key=(e:KeyboardEvent)=>{
        if(['+','=','-','_','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))pause();
    };

    map.on('dragstart rotatestart',pause);

    el.addEventListener('touchstart',touch,{passive:true});
    el.addEventListener('pointerdown',control,true);
    el.addEventListener('wheel',pause,{passive:true,capture:true});
    el.addEventListener('dblclick',pause,true);
    el.addEventListener('keydown',key,true);

    return ()=>{
        map.off('dragstart rotatestart',pause);
        el.removeEventListener('touchstart',touch);
        el.removeEventListener('pointerdown',control,true);
        el.removeEventListener('wheel',pause,true);
        el.removeEventListener('dblclick',pause,true);
        el.removeEventListener('keydown',key,true);
        history.delete(map);
    };
}
