'use client';
import {useEffect,useRef} from 'react';
import {getBrowserClient} from '../../lib/supabase';
/* qf-media-1 : admin photos and videos of customers and professionals */
type Row=Record<string,any>;
type Item={url:string;label:string;video?:boolean};
type Job={evidenceFolders:string[];requestId:string|null;bookingId:string|null;arrivalUrl:string|null;completionUrl:string|null;service:string;customer:string;worker:string;created:string};

async function qfMediaPages(query:(a:number,b:number)=>PromiseLike<{data:Row[]|null;error:unknown}>){
  const all:Row[]=[];
  for(let from=0;;from+=500){
    const {data,error}=await query(from,from+499);
    if(error) throw error;
    all.push(...(data||[]));
    if((data||[]).length<500) return all;
  }
}

async function qfMediaFolders(bucket:string,folder=""){
  const sb=getBrowserClient();
  const names:string[]=[];
  for(let offset=0;;offset+=100){
    const {data,error}=await sb.storage.from(bucket).list(folder,{limit:100,offset,sortBy:{column:'name',order:'asc'}});
    if(error) throw error;
    (data||[]).forEach(f=>{ if(!f.name.startsWith('.')) names.push(f.name); });
    if((data||[]).length<100) return names;
  }
}

async function qfMediaByIds(table:string,columns:string,ids:string[]){
  const sb=getBrowserClient();
  const all:Row[]=[];
  for(let i=0;i<ids.length;i+=100){
    const {data,error}=await sb.from(table).select(columns).in('id',ids.slice(i,i+100));
    if(error) throw error;
    all.push(...((data||[]) as unknown as Row[]));
  }
  return all;
}

async function qfEvidenceFolders(){
  const result=new Map<string,string[]>();
  for(const worker of await qfMediaFolders('qf-price-evidence')){
    if(!/^[0-9a-f-]{36}$/i.test(worker))continue;
    for(const booking of await qfMediaFolders('qf-price-evidence',worker)){
      if(!/^[A-Za-z0-9-]+$/.test(booking))continue;
      const folders=result.get(booking)||[];
      folders.push(worker+'/'+booking);result.set(booking,folders);
    }
  }
  return result;
}

async function qfMediaJobs():Promise<Job[]>{
  const sb=getBrowserClient();
  const columns='id,user_id,worker_id,worker_name,service,created_at,arrival_photo_url,completion_photo_url';
  const [photos,videos,workerVideos,evidenceFolders,photoBookings]=await Promise.all([
    qfMediaFolders('request-photos'),
    qfMediaFolders('request-videos'),
    qfMediaFolders('booking-videos'),
    qfEvidenceFolders(),
    qfMediaPages((a,b)=>sb.from('bookings').select(columns)
      .or('arrival_photo_url.not.is.null,completion_photo_url.not.is.null').order('id').range(a,b))
  ]);

  const requestIds=[...new Set(photos.concat(videos))].filter(id=>/^[0-9a-f-]{36}$/.test(id));
  const requests=await qfMediaByIds('service_requests','id,user_id,category,booking_id,created_at',requestIds);

  const bookings=new Map(photoBookings.map(b=>[String(b.id),b]));
  const missing=[...new Set(workerVideos.concat([...evidenceFolders.keys()],requests.map(r=>r.booking_id).filter(Boolean)))]
    .filter(id=>!bookings.has(String(id)));
  (await qfMediaByIds('bookings',columns,missing)).forEach(b=>bookings.set(String(b.id),b));

  const videoSet=new Set(workerVideos);
  const jobs=new Map<string,{booking:Row|null;requestId:string|null;request?:Row}>();
  bookings.forEach((b,id)=>{
    if(b.arrival_photo_url||b.completion_photo_url||videoSet.has(id)||evidenceFolders.has(id)) jobs.set(id,{booking:b,requestId:null});
  });
  requests.forEach(r=>{
    const booking=r.booking_id?bookings.get(String(r.booking_id)):null;
    const key=booking?String(booking.id):'request:'+r.id;
    jobs.set(key,{booking:booking||null,requestId:r.id,request:r});
  });

  const list=[...jobs.values()];
  const userIds=[...new Set(list.map(j=>j.booking?.user_id||j.request?.user_id).filter(Boolean))];
  const workerIds=[...new Set(list.map(j=>j.booking?.worker_id).filter(Boolean))];
  const [users,workers]=await Promise.all([
    qfMediaByIds('users','id,name',userIds),
    qfMediaByIds('workers','id,name',workerIds)
  ]);
  const userName=new Map(users.map(u=>[u.id,u.name]));
  const workerName=new Map(workers.map(w=>[w.id,w.name]));

  return list.map(j=>({
    requestId:j.requestId,
    evidenceFolders:j.booking?evidenceFolders.get(String(j.booking.id))||[]:[],
    bookingId:j.booking?String(j.booking.id):null,
    arrivalUrl:j.booking?.arrival_photo_url||null,
    completionUrl:j.booking?.completion_photo_url||null,
    service:j.booking?.service||j.request?.category||'Service',
    customer:userName.get(j.booking?.user_id||j.request?.user_id)||'Customer',
    worker:j.booking?(workerName.get(j.booking.worker_id)||j.booking.worker_name||'Professional'):'Not booked yet',
    created:j.booking?.created_at||j.request?.created_at
  })).sort((a,b)=>String(b.created).localeCompare(String(a.created)));
}

async function qfMediaFolderFiles(bucket:string,folder:string){
  const sb=getBrowserClient();
  const store=sb.storage.from(bucket);
  const paths=(await qfMediaFolders(bucket,folder)).map(name=>({path:folder+'/'+name,name}));
  if(!paths.length) return [];
  const signed=await store.createSignedUrls(paths.map(p=>p.path),3600);
  if(signed.error) throw signed.error;
  return signed.data.map((s,i)=>({url:s.signedUrl as string,name:paths[i].name})).filter(x=>x.url);
}

async function qfMediaBookingPhoto(url:string|null){
  const sb=getBrowserClient();
  if(!url) return null;
  const path=decodeURIComponent(String(url).split('/booking-photos/')[1]||'').split('?')[0];
  if(!path) return null;
  const {data,error}=await sb.storage.from('booking-photos').createSignedUrl(path,3600);
  if(error) return null;
  return data.signedUrl;
}

function qfMediaSection(panel:HTMLElement,title:string,items:Item[]){
  const heading=document.createElement('h4');
  heading.textContent=title;
  const grid=document.createElement('div');
  grid.className='qfm-grid';
  items.forEach(item=>{
    const figure=document.createElement('figure');
    const caption=document.createElement('figcaption');
    caption.textContent=item.label;
    if(item.video){
      const video=document.createElement('video');
      video.src=item.url;
      video.controls=true;
      video.playsInline=true;
      video.preload='metadata';
      figure.append(video,caption);
    }else{
      const link=document.createElement('a');
      link.href=item.url;
      link.target='_blank';
      link.rel='noopener noreferrer';
      const img=document.createElement('img');
      img.src=item.url;
      img.alt=item.label;
      link.append(img);
      figure.append(link,caption);
    }
    grid.append(figure);
  });
  if(!items.length){
    const none=document.createElement('p');
    none.textContent='Nothing uploaded.';
    grid.append(none);
  }

  const group=document.createElement('section');
  group.className='qfm-media-group tablewrap';
  group.append(heading,grid);
  panel.append(group);
}

async function qfOpenAdminMedia(job:Job,trigger:HTMLButtonElement){
  const root=trigger.closest('.qfm-list');
  if(!(root instanceof HTMLElement)||!root.contains(trigger))return;

  const previous=Array.from(root.childNodes);
  const previousScroll=window.scrollY;

  const panel=document.createElement('section');
  panel.className='qfm-detail';
  panel.setAttribute('aria-labelledby','qfm-detail-title');

  const head=document.createElement('div');
  head.className='qfm-head';

  const title=document.createElement('h2');
  title.id='qfm-detail-title';
  title.textContent=job.service+' - '+job.customer;
  title.tabIndex=-1;

  const back=document.createElement('button');
  back.type='button';
  back.className='btn bo bs';
  back.textContent='Back to Photos & Videos';

  back.onclick=()=>{
    if(!root.contains(panel))return;
    panel.querySelectorAll('video').forEach(v=>v.pause());
    root.replaceChildren(...previous);
    trigger.focus({preventScroll:true});
    window.scrollTo({top:previousScroll,behavior:'auto'});
  };

  const meta=document.createElement('p');
  meta.className='qfm-detail-meta';
  meta.textContent='Professional: '+job.worker+
    (job.created?' | '+new Date(job.created).toLocaleDateString('en-IN'):'');

  const status=document.createElement('p');
  status.setAttribute('role','status');
  status.textContent='Loading photos and videos...';

  head.append(title,back);
  panel.append(head,meta,status);
  root.replaceChildren(panel);

  title.focus({preventScroll:true});
  panel.scrollIntoView({block:'nearest'});
  try{
    const none=Promise.resolve([] as {url:string;name:string}[]);
    const [photos,videos,workerVideos,before,after,evidence]=await Promise.all([
      job.requestId?qfMediaFolderFiles('request-photos',job.requestId):none,
      job.requestId?qfMediaFolderFiles('request-videos',job.requestId):none,
      job.bookingId?qfMediaFolderFiles('booking-videos',job.bookingId):none,
      qfMediaBookingPhoto(job.arrivalUrl),
      qfMediaBookingPhoto(job.completionUrl),
      Promise.all(job.evidenceFolders.map(folder=>qfMediaFolderFiles('qf-price-evidence',folder))).then(groups=>groups.flat())
    ]);
    if(!panel.isConnected||!root.contains(panel))return;
    status.remove();
    qfMediaSection(panel,'Customer: '+job.customer,
      photos.map((p,i)=>({url:p.url,label:'Problem photo '+(i+1)}))
        .concat(videos.map(v=>({url:v.url,label:'Problem video',video:true}))));
    const work:Item[]=[];
    if(before) work.push({url:before,label:'Before photo'});
    if(after) work.push({url:after,label:'After photo'});
    workerVideos.forEach(v=>work.push({url:v.url,label:v.name.startsWith('arrival')?'Before video':'After video',video:true}));
    evidence.forEach((p,i)=>work.push({url:p.url,label:'Price adjustment photo '+(i+1)}));
    qfMediaSection(panel,'Professional: '+job.worker,work);
  }catch(e){
    console.error('admin media:',e);
    if(panel.isConnected&&root.contains(panel))status.textContent='Could not load media. Go back and try again.';
  }
}

export default function AdminMedia(){
  const rootRef=useRef<HTMLDivElement>(null);

  useEffect(()=>{
    const root=rootRef.current;
    if(!root) return;
    let live=true;
    root.textContent='Loading photos and videos...';
    void (async()=>{
      try{
        const jobs=await qfMediaJobs();
        if(!live) return;
        root.textContent=jobs.length?'':'No photos or videos yet.';
        jobs.forEach(job=>{
          const row=document.createElement('div');
          row.className='qfm-row';
          const info=document.createElement('div');
          const name=document.createElement('strong');
          name.textContent=job.service;
          const meta=document.createElement('small');
          meta.textContent='Customer: '+job.customer+' | Professional: '+job.worker+
            (job.created?' | '+new Date(job.created).toLocaleDateString('en-IN'):'');
          info.append(name,meta);
          const view=document.createElement('button');
          view.type='button';
          view.className='btn bo bs';
          view.textContent='View';
          view.onclick=()=>{ void qfOpenAdminMedia(job,view); };
          row.append(info,view);
          root.append(row);
        });
      }catch(e){
        console.error('admin media list:',e);
        if(live) root.textContent='Could not load media. Open this tab again to retry.';
      }
    })();
    return ()=>{
      live=false;
      root.replaceChildren();
    };
  },[]);

  return <div ref={rootRef} className="qfm-list"/>;
}
