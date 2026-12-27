import type {SupabaseClient} from "@supabase/supabase-js"; let picked:{category:string;files:File[]}={category:"",files:[]}; export function getPicked(category:string){ if(picked.category!==category)picked={category,files:[]}; return picked.files; } export function setPicked(category:string,files:File[]){ picked={category,files}; } export function takePicked(){ const files=picked.files; picked={category:"",files:[]}; return files; } async function qfShrinkPhoto(file:File):Promise<Blob>{ const bmp=await createImageBitmap(file); const k=Math.min(1,1600/Math.max(bmp.width,bmp.height)); const c=document.createElement("canvas"); c.width=Math.max(1,Math.round(bmp.width*k)); c.height=Math.max(1,Math.round(bmp.height*k)); const x=c.getContext("2d")!; x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(bmp,0,0,c.width,c.height); bmp.close(); return new Promise<Blob>((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error("Photo could not be processed")),"image/jpeg",0.8)); } export async function uploadRequestPhotos(sb:SupabaseClient,requestId:string,files:File[]){ let failed=0; for(let i=0;i<Math.min(files.length,3);i++){ try{ const blob=await qfShrinkPhoto(files[i]); const {error}=await sb.storage.from("request-photos").upload(requestId+"/"+(i+1)+".jpg",blob,{contentType:"image/jpeg"}); if(error) throw error; }catch(err){ console.warn("[QuickFix] Photo upload:",err); failed++; } } return failed; } export async function showRequestPhotos(sb:SupabaseClient,requestId:string){
  const box=document.createElement("dialog");
  box.className="qfp-dialog";
  box.setAttribute("aria-label","Problem photos");
  const head=document.createElement("div"); head.className="qfp-head";
  const title=document.createElement("strong"); title.textContent="Problem photos";
  const close=document.createElement("button"); close.type="button"; close.className="qfp-close"; close.textContent="\u00D7"; close.setAttribute("aria-label","Close"); close.onclick=()=>box.close();
  const msg=document.createElement("p"); msg.className="qfp-msg"; msg.textContent="Loading photos...";
  const grid=document.createElement("div"); grid.className="qfp-grid";
  head.append(title,close); box.append(head,msg,grid);
  box.onclose=()=>box.remove();
  box.onclick=e=>{ if(e.target===box) box.close(); };
  document.body.append(box); box.showModal();
  try{
    const store=sb.storage.from("request-photos");
    const listed=await store.list(requestId);
    if(listed.error) throw listed.error;
    const names=(listed.data||[]).filter(f=>f.name.endsWith(".jpg")).map(f=>requestId+"/"+f.name);
    if(!names.length){ msg.textContent="No photos were added for this request."; return; }
    const signed=await store.createSignedUrls(names,600);
    if(signed.error) throw signed.error;
    msg.textContent="Tap a photo to open it full size.";
    signed.data.forEach((item,i)=>{
      if(!item.signedUrl) return;
      const link=document.createElement("a"); link.href=item.signedUrl; link.target="_blank"; link.rel="noopener noreferrer";
      const img=document.createElement("img"); img.src=item.signedUrl; img.alt="Problem photo "+(i+1);
      link.append(img); grid.append(link);
    });
  }catch(err){
    console.warn("[QuickFix] Photos:",err);
    msg.textContent="Could not load photos. Please try again.";
  }
}