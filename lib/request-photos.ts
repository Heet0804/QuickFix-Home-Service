import type {SupabaseClient} from "@supabase/supabase-js"; let picked:{category:string;files:File[]}={category:"",files:[]}; export function getPicked(category:string){ if(picked.category!==category)picked={category,files:[]}; return picked.files; } export function setPicked(category:string,files:File[]){ picked={category,files}; } export function takePicked(){ const files=picked.files; picked={category:"",files:[]}; return files; } async function qfShrinkPhoto(file:File):Promise<Blob>{ const bmp=await createImageBitmap(file); const k=Math.min(1,1600/Math.max(bmp.width,bmp.height)); const c=document.createElement("canvas"); c.width=Math.max(1,Math.round(bmp.width*k)); c.height=Math.max(1,Math.round(bmp.height*k)); const x=c.getContext("2d")!; x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(bmp,0,0,c.width,c.height); bmp.close(); return new Promise<Blob>((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error("Photo could not be processed")),"image/jpeg",0.8)); } export async function uploadRequestPhotos(sb:SupabaseClient,requestId:string,files:File[]){ let failed=0; for(let i=0;i<Math.min(files.length,3);i++){ try{ const blob=await qfShrinkPhoto(files[i]); const {error}=await sb.storage.from("request-photos").upload(requestId+"/"+(i+1)+".jpg",blob,{contentType:"image/jpeg"}); if(error) throw error; }catch(err){ console.warn("[QuickFix] Photo upload:",err); failed++; } } return failed; } /* qfv-1 */
export async function showRequestPhotos(sb:SupabaseClient,requestId:string){
  const box=document.createElement("dialog");
  box.className="qfp-dialog";
  box.setAttribute("aria-label","Problem photos and video");
  const head=document.createElement("div"); head.className="qfp-head";
  const title=document.createElement("strong"); title.textContent="Problem photos & video";
  const close=document.createElement("button"); close.type="button"; close.className="qfp-close"; close.textContent="\u00D7"; close.setAttribute("aria-label","Close"); close.onclick=()=>box.close();
  const msg=document.createElement("p"); msg.className="qfp-msg"; msg.textContent="Loading...";
  const grid=document.createElement("div"); grid.className="qfp-grid";
  head.append(title,close); box.append(head,msg,grid);
  box.onclose=()=>box.remove();
  box.onclick=e=>{ if(e.target===box) box.close(); };
  document.body.append(box); box.showModal();
  try{
    const load=async(bucket:string,pattern:RegExp)=>{
      const store=sb.storage.from(bucket);
      const listed=await store.list(requestId);
      if(listed.error) throw listed.error;
      const names=(listed.data||[]).filter(f=>pattern.test(f.name)).map(f=>requestId+"/"+f.name);
      if(!names.length) return [];
      const signed=await store.createSignedUrls(names,3600);
      if(signed.error) throw signed.error;
      return signed.data.map(x=>x.signedUrl||"").filter(Boolean);
    };
    const [photos,videos]=await Promise.all([
      load("request-photos",/[.]jpg$/),
      load("request-videos",/^video[.](mp4|webm|mov)$/)
    ]);
    if(!photos.length && !videos.length){ msg.textContent="No photos or video were added for this request."; return; }
    msg.textContent=photos.length?"Tap a photo to open it full size.":"";
    videos.forEach(url=>{
      const video=document.createElement("video"); video.src=url; video.controls=true; video.playsInline=true; video.preload="metadata";
      grid.append(video);
    });
    photos.forEach((url,i)=>{
      const link=document.createElement("button"); link.type="button";
      link.setAttribute("aria-label","Open problem photo "+(i+1));
      link.style.cssText="border:0;padding:0;background:transparent;cursor:zoom-in;width:100%";
      const img=document.createElement("img"); img.src=url; img.alt="Problem photo "+(i+1);
      link.onclick=()=>{
        grid.querySelectorAll("video").forEach(video=>video.pause());
        const viewer=document.createElement("dialog"); viewer.className="qfp-dialog";
        viewer.setAttribute("aria-label",img.alt);
        const bar=head.cloneNode(true) as HTMLElement;
        const title=bar.querySelector("strong"); if(title)title.textContent=img.alt;
        const back=bar.querySelector("button"); if(back)back.onclick=()=>viewer.close();
        const large=document.createElement("img"); large.src=url; large.alt=img.alt;
        large.style.cssText="display:block;width:100%;max-height:75dvh;object-fit:contain";
        viewer.append(bar,large);
        viewer.onclick=e=>{if(e.target===viewer)viewer.close();};
        viewer.onclose=()=>{viewer.remove();link.focus();};
        document.body.append(viewer); viewer.showModal();
      };
      link.append(img); grid.append(link);
    });
  }catch(err){
    console.warn("[QuickFix] Media:",err);
    msg.textContent="Could not load photos or video. Please try again.";
  }
}
function qfVideoSeconds(file:File):Promise<number>{
  return new Promise((ok,no)=>{
    const v=document.createElement("video");
    const url=URL.createObjectURL(file);
    const timer=setTimeout(()=>done(),10000);
    function done(d?:number){ clearTimeout(timer); URL.revokeObjectURL(url); d?ok(d):no(new Error("Unreadable video")); }
    v.preload="metadata";
    v.onerror=()=>done();
    v.onloadedmetadata=()=>{
      if(Number.isFinite(v.duration)) return done(v.duration);
      v.ondurationchange=()=>{ if(Number.isFinite(v.duration)) done(v.duration); };
      v.currentTime=1e7;
    };
    v.src=url;
  });
}
const QF_VIDEO_TYPES:Record<string,string>={"video/mp4":"mp4","video/webm":"webm","video/quicktime":"mov"};
export async function qfVideoProblem(file:File){
  if(!QF_VIDEO_TYPES[file.type]) return "Please choose an MP4, MOV or WebM video.";
  if(file.size>50*1024*1024) return "Video must be 50 MB or smaller.";
  try{ if(await qfVideoSeconds(file)>60.5) return "Video must be 1 minute or shorter."; }
  catch{ return "Could not read this video. Please choose another."; }
  return "";
}
export async function uploadRequestVideo(sb:SupabaseClient,requestId:string,file:File|null){
  if(!file) return false;
  try{
    if(await qfVideoProblem(file)) return true;
    const {error}=await sb.storage.from("request-videos").upload(requestId+"/video."+QF_VIDEO_TYPES[file.type],file,{contentType:file.type});
    if(error) throw error;
    return false;
  }catch(err){
    console.warn("[QuickFix] Video upload:",err);
    return true;
  }
}
let pickedVideo:{category:string;file:File|null}={category:"",file:null};
export function getVideo(category:string){ return pickedVideo.category===category?pickedVideo.file:null; }
export function setVideo(category:string,file:File|null){ pickedVideo={category,file}; }
export function takeVideo(){ const file=pickedVideo.file; pickedVideo={category:"",file:null}; return file; }