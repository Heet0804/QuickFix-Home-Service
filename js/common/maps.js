/* ── SHARED MAP/ROUTING HELPERS (Phase 5.3.6) ────────────────
   Moved from js/customer/index.js and js/worker/dashboard.js.
   These six functions were byte-identical in both files except for
   naming: index.js used the base names, dashboard.js used a "W"
   suffix on each (_fetchRoadRouteW, _fmtDistanceW, etc.) so the two
   files could load independently without colliding as globals.

   To move to a single shared module WITHOUT renaming any existing
   call site in either page-specific file, the canonical logic lives
   once under the original (non-W) name, and each "W" name is kept as
   a plain alias pointing at the same function. This is not a
   behavior change — it is the only way to satisfy "do not rename
   functions" while still sharing one implementation instead of two
   copies of the same code.

   Phase 6.1: no longer requires CONFIG.GEOAPIFY_API_KEY — the key was
   removed from the client and both Geoapify calls below now go through
   the geoapify-proxy Supabase Edge Function instead. Requires
   SUPABASE_URL (js/common/supabase.js) and window.sb to be loaded
   first, for the proxy URL and the caller's session token. No DOM ids,
   no _trkState/_trkStateW, no page-specific globals are referenced
   anywhere in this file. */

/* ── PHASE 4.7: GEOAPIFY REVERSE GEOCODING ───────────────────
   Resolves a lat/lng picked on the pin map to a human-readable
   building/society name. Field preference order per spec: building
   is always shown first if present, then amenity, name, housename,
   street, suburb, locality. Read-only lookup — never writes
   anything, never touches pendBk or Supabase. */
async function _geoapifyReverseGeocode(lat, lng){
  const { data: { session } } = await sb.auth.getSession();
  const url = `${SUPABASE_URL}/functions/v1/geoapify-proxy?type=reverse&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, {
    headers: { 'Authorization': `Bearer ${session?.access_token}` }
  });
  if(!res.ok) throw new Error('Geoapify reverse geocode HTTP '+res.status);
  const data = await res.json();
  const p = data?.features?.[0]?.properties || {};
  return p.building || p.amenity || p.name || p.housename || p.street || p.suburb || p.locality || null;
}

/* Phase 4.7: Geoapify Routing API road route — replaces OSRM.
   Returns an array of [lat,lng] pairs following actual roads/turns/
   junctions, or null on any failure. distance (m) / duration (s) are
   attached as non-enumerable extra properties on the SAME array, so
   the return contract callers rely on (array of [lat,lng] pairs, or
   null) is unchanged. */
async function _fetchRoadRoute(from, to, signal){
  try{
    const { data: { session } } = await sb.auth.getSession();
    const url = `${SUPABASE_URL}/functions/v1/geoapify-proxy?type=routing&from=${from.lat},${from.lng}&to=${to.lat},${to.lng}&mode=drive`;
    const res = await fetch(url, {
      signal,
      headers: { 'Authorization': `Bearer ${session?.access_token}` }
    });
    if(!res.ok) throw new Error('Geoapify routing HTTP '+res.status);
    const data = await res.json();
    const feature = data?.features?.[0];
    const geom = feature?.geometry;
    const coordArrays = geom?.type === 'MultiLineString' ? geom.coordinates
      : geom?.type === 'LineString' ? [geom.coordinates]
      : null;
    if(!coordArrays || !coordArrays.length) throw new Error('Geoapify routing: empty route');
    const coords = coordArrays.flat();
    if(!coords.length) throw new Error('Geoapify routing: empty coordinates');
    const latlngs = coords.map(([lng,lat])=>[lat,lng]);
    Object.defineProperties(latlngs, {
      distance: { value: feature.properties?.distance ?? null, enumerable: false },
      duration: { value: feature.properties?.time ?? null, enumerable: false },
      steps: { value: (feature.properties?.legs || []).flatMap(l=>l.steps || []), enumerable: false }
    });
    return latlngs;
  }catch(e){
    return null;
  }
}

/* Phase 4.5: formatting + panel update helpers. Pure functions, no
   network calls, no map/marker/polyline creation. */
function _fmtDistance(m){
  if(typeof m !== 'number' || !isFinite(m)) return '--';
  return m < 1000 ? Math.round(m)+' m' : (m/1000).toFixed(1)+' km';
}
function _fmtDuration(s){
  if(typeof s !== 'number' || !isFinite(s)) return '--';
  const mins = Math.round(s/60);
  return mins < 1 ? '<1 min' : mins+' min'+(mins===1?'':'s');
}

/* Requirement 8: only re-call Geoapify when the worker actually
   moved. ~10m threshold — smaller than normal GPS jitter would ever
   need to matter, large enough to ignore noise. */
function _metersBetween(a, b){
  if(!a || !b) return Infinity;
  const R = 6371000;
  const dLat = (b.lat - a.lat) * Math.PI/180;
  const dLng = (b.lng - a.lng) * Math.PI/180;
  const s1 = Math.sin(dLat/2)**2 +
    Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLng/2)**2;
  return 2*R*Math.asin(Math.min(1, Math.sqrt(s1)));
}

/* Requirement 5: glide the marker between GPS fixes instead of
   jumping. Pure requestAnimationFrame interpolation — no plugin, no
   marker recreation. Cancels any in-flight animation on the same
   marker first, so back-to-back GPS updates never fight each other
   or leak overlapping rAF loops. */
function _animateMarkerTo(marker, toLat, toLng, duration){
  if(!marker) return;
  if(marker._animFrame) cancelAnimationFrame(marker._animFrame);
  const from = marker.getLatLng();
  const fromLat = from.lat, fromLng = from.lng;
  if(fromLat === toLat && fromLng === toLng) return;
  const start = performance.now();
  function step(now){
    const t = Math.min(1, (now - start) / duration);
    const ease = t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2; /* ease-in-out */
    marker.setLatLng([fromLat + (toLat-fromLat)*ease, fromLng + (toLng-fromLng)*ease]);
    marker._animFrame = (t < 1) ? requestAnimationFrame(step) : null;
  }
  marker._animFrame = requestAnimationFrame(step);
}

/* ── Live speed + ETA ─────────────────────────────────────────
   Pure helpers (no network, no DOM). The professional's phone publishes
   a GPS fix with a timestamp (worker_last_seen). Comparing two
   consecutive fixes gives the real speed; a smoothed speed then turns
   the road distance still to go into an arrival time.
   - same fix seen again by polling: ignored
   - fixes under 2 s apart: ignored (too close to be reliable)
   - fixes over 120 s apart: start over (too old to compare)
   - implied speed over 45 m/s (160 km/h): treated as a GPS glitch
   - movement under 5 m: treated as GPS jitter (standing still) */
function _newSpeedTracker(){
  return { lastPt:null, lastTs:0, speed:null, samples:0 };
}

function _feedSpeedSample(tr, pt, tsMs){
  if(!tr || !pt || typeof tsMs !== 'number' || !isFinite(tsMs)) return tr ? tr.speed : null;
  if(tr.lastPt === null){ tr.lastPt = pt; tr.lastTs = tsMs; return tr.speed; }
  if(tsMs <= tr.lastTs) return tr.speed;
  const dt = (tsMs - tr.lastTs) / 1000;
  if(dt > 120){
    tr.lastPt = pt; tr.lastTs = tsMs; tr.speed = null; tr.samples = 0;
    return tr.speed;
  }
  if(dt < 2) return tr.speed;
  const d = _metersBetween(tr.lastPt, pt);
  let v = d / dt;
  if(v > 45) return tr.speed;
  tr.lastPt = pt; tr.lastTs = tsMs;
  if(d < 5) v = 0;
  tr.speed = tr.speed === null ? v : 0.4 * v + 0.6 * tr.speed;
  tr.samples++;
  return tr.speed;
}

/* Arrival time from live speed. Needs 2+ usable samples and a speed of at
   least 1.5 m/s (5.4 km/h); otherwise (stopped, slow, or too little data)
   it falls back to the routing service's own estimate. Speed is capped at
   28 m/s (100 km/h) so a short burst cannot promise an impossible ETA. */
function _etaFromSpeed(distanceM, tr, routeDurationS){
  const fallback = {
    seconds: (typeof routeDurationS === 'number' && isFinite(routeDurationS)) ? routeDurationS : null,
    live: false,
    speed: null
  };
  if(typeof distanceM !== 'number' || !isFinite(distanceM)) return fallback;
  if(!tr || tr.samples < 2 || tr.speed === null || tr.speed < 1.5) return fallback;
  return { seconds: distanceM / Math.min(tr.speed, 28), live: true, speed: tr.speed };
}

/* ── ALIASES for dashboard.js call sites ──────────────────────
   dashboard.js calls these six functions under their "W"-suffixed
   names. The aliases below point at the exact same function objects
   defined above, so behavior is unchanged and NOTHING in dashboard.js
   needs to be renamed. */
const _geoapifyReverseGeocodeW = _geoapifyReverseGeocode;
const _fetchRoadRouteW = _fetchRoadRoute;
const _fmtDistanceW = _fmtDistance;
const _fmtDurationW = _fmtDuration;
const _metersBetweenW = _metersBetween;
const _animateMarkerToW = _animateMarkerTo;


/* QuickFix adaptive tracking camera */
const _qfCameraHistory = new WeakMap();

function _qfTrackingCamera(map, worker, target, force=false, route){
  if(!map || !worker || !Number.isFinite(worker.lat) || !Number.isFinite(worker.lng)) return;

  const size=map.getSize();
  if(size.x<100 || size.y<100) return;

  const previous=_qfCameraHistory.get(map);
  const to=target && Number.isFinite(target.lat) && Number.isFinite(target.lng)?target:null;
  const now=Date.now();

  const moved=!previous || _metersBetween(previous.worker,worker)>=2;
  const targetChanged=!previous || (!!previous.target!==!!to) ||
    (!!to && !!previous.target && _metersBetween(previous.target,to)>=5);

  const points=route===undefined?previous?.route||[]:route;
  const routeChanged=route!==undefined;
  if(!force && previous && !moved && !targetChanged && !routeChanged) return;

  let center=[worker.lat,worker.lng], zoom=map.getZoom();

  if(to){
    const distance=_metersBetween(worker,to);
    const limit=distance>2000?15:distance>500?16.5:distance>100?18:19;
    const bounds=L.latLngBounds([[worker.lat,worker.lng],[to.lat,to.lng]]);
    for(const pt of points) if(Number.isFinite(pt[0])&&Number.isFinite(pt[1]))bounds.extend(pt);
    const fit=map.getBoundsZoom(bounds,false,[105,105]);
    zoom=Math.min(points.length?limit:Math.min(limit,17.5),Number.isFinite(fit)?fit:limit);
    const mid=bounds.getCenter();
    center=[mid.lat,mid.lng];
  }

  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  _qfCameraHistory.set(map,{
    worker:{lat:worker.lat,lng:worker.lng},
    target:to?{lat:to.lat,lng:to.lng}:null,
    route:points,
    at:now,
    zoomAt:previous?.zoomAt||0,center:previous?.center
  });

  if(!force&&!moved&&!targetChanged&&Math.abs(zoom-map.getZoom())<.25&&previous&&_metersBetween(previous.center||worker,{lat:center[0],lng:center[1]})<3)return;
  _qfCameraHistory.get(map).center={lat:center[0],lng:center[1]};
  const delta=zoom-map.getZoom();
  const changeZoom=force||!previous||delta<=-.5||(delta>=.75&&now-(previous.zoomAt||0)>2200);
  if(changeZoom&&Math.abs(delta)>=.25){
    _qfCameraHistory.get(map).zoomAt=now;
    map.flyTo(center,zoom,{animate:!reduce,duration:.9});
  }else{
    map.panTo(center,{animate:!reduce,duration:.9,easeLinearity:.5});
  }
}

function _qfTrackingGestures(map,pause){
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

  const touch=e=>{if(e.touches.length>=2)pause();};

  const control=e=>{
    if(e.target instanceof Element &&
       e.target.closest('.leaflet-control-zoom, .leaflet-control-rotate'))pause();
  };

  const key=e=>{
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
    _qfCameraHistory.delete(map);
  };
}
