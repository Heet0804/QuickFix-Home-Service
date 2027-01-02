import {distanceMeters,type Point} from '../components/customer/booking-lifecycle-logic';

type Pair=[number,number];

export type TrackingCameraMap={
    getSize():{x:number;y:number};
    getZoom():number;
    getBoundsZoom(bounds:Pair[],inside:boolean,padding:Pair):number;
    getContainer():HTMLElement;
    touchGestures?:{
        enabled():boolean;
        _ROTATION_THRESHOLD:number;
        _ROT_DECAY:number;
        _ROT_MAX_VELOCITY:number;
        _ROT_MIN_VELOCITY:number;
        _ROT_VELOCITY_SMOOTH:number;
        _ROT_STALE_MS:number;
    };
    flyTo(center:Pair,zoom:number,options:Record<string,unknown>):void;
    panTo(center:Pair,options:Record<string,unknown>):void;
    stop():void;
    on(events:string,callback:()=>void):void;
    off(events:string,callback:()=>void):void;
};

const history=new WeakMap<
    TrackingCameraMap,
    {worker:Point;target:Point|null;at:number;zoomAt:number;route:Pair[];center?:Point}
>();

export function trackingCamera(
    map:TrackingCameraMap|null,
    worker:Point,
    target?:Point|null,
    force=false,
    route?:Pair[]
){
    if(!map||!Number.isFinite(worker.lat)||!Number.isFinite(worker.lng))return;

    const size=map.getSize();
    if(size.x<100||size.y<100)return;

    const previous=history.get(map);
    const to=target&&Number.isFinite(target.lat)&&Number.isFinite(target.lng)?target:null;
    const now=Date.now();

    const moved=!previous||distanceMeters(previous.worker,worker)>=2;

    const targetChanged=!previous||!!previous.target!==!!to||
        (!!to&&!!previous.target&&distanceMeters(previous.target,to)>=5);

    const points=route??previous?.route??[];
    const routeChanged=route!==undefined;
    if(!force&&previous&&!moved&&!targetChanged&&!routeChanged)return;

    let center:Pair=[worker.lat,worker.lng],zoom=map.getZoom();

    if(to){
        const distance=distanceMeters(worker,to);
        const limit=distance>2000?15:distance>500?16.5:distance>100?18:19;

        let south=Math.min(worker.lat,to.lat),north=Math.max(worker.lat,to.lat);
        let west=Math.min(worker.lng,to.lng),east=Math.max(worker.lng,to.lng);
        for(const [lat,lng] of points){
            if(!Number.isFinite(lat)||!Number.isFinite(lng))continue;
            south=Math.min(south,lat);north=Math.max(north,lat);
            west=Math.min(west,lng);east=Math.max(east,lng);
        }
        const fit=map.getBoundsZoom([[south,west],[north,east]],false,[105,105]);

        zoom=Math.min(points.length?limit:Math.min(limit,17.5),Number.isFinite(fit)?fit:limit);
        center=[(south+north)/2,(west+east)/2];
    }

    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    history.set(map,{
        worker:{...worker},
        target:to?{...to}:null,
        at:now,
        zoomAt:previous?.zoomAt||0,route:points,center:previous?.center
    });

    const nextCenter={lat:center[0],lng:center[1]};
    if(!force&&!moved&&!targetChanged&&Math.abs(zoom-map.getZoom())<.25&&previous?.center&&distanceMeters(previous.center,nextCenter)<3)return;
    history.get(map)!.center=nextCenter;
    const delta=zoom-map.getZoom();
    const changeZoom=force||!previous||delta<=-.5||(delta>=.75&&now-(previous.zoomAt||0)>2200);
    if(changeZoom&&Math.abs(delta)>=.25){
        history.get(map)!.zoomAt=now;
        map.flyTo(center,zoom,{animate:!reduce,duration:.9});
    }else{
        map.panTo(center,{animate:!reduce,duration:.9,easeLinearity:.5});
    }
}

export function trackingGestures(map:TrackingCameraMap,pause:()=>void){
    const el=map.getContainer();
    const rotation=map.touchGestures;
    if(rotation?.enabled()){
        rotation._ROTATION_THRESHOLD=5*Math.PI/180;
        rotation._ROT_DECAY=.008;
        rotation._ROT_MAX_VELOCITY=.18;
        rotation._ROT_MIN_VELOCITY=.008;
        rotation._ROT_VELOCITY_SMOOTH=.3;
        rotation._ROT_STALE_MS=100;
    }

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

    el.addEventListener('touchstart',touch,{passive:true,capture:true});
    el.addEventListener('pointerdown',control,true);
    el.addEventListener('wheel',pause,{passive:true,capture:true});
    el.addEventListener('dblclick',pause,true);
    el.addEventListener('keydown',key,true);

    return ()=>{
        map.off('dragstart rotatestart',pause);
        el.removeEventListener('touchstart',touch,true);
        el.removeEventListener('pointerdown',control,true);
        el.removeEventListener('wheel',pause,true);
        el.removeEventListener('dblclick',pause,true);
        el.removeEventListener('keydown',key,true);
        history.delete(map);
    };
}
