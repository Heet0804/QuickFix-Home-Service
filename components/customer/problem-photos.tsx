"use client";
/* qfv-1 */
import {useEffect,useState} from "react";
import {getPicked,setPicked,getVideo,setVideo,qfVideoProblem} from "../../lib/request-photos";

export default function ProblemPhotos({category,disabled}:{category:string;disabled:boolean}){
  const [count,setCount]=useState(0);
  const [note,setNote]=useState("");
  const [videoNote,setVideoNote]=useState("");
  const [reset,setReset]=useState(0);

  useEffect(()=>{
    const n=getPicked(category).length;
    const video=getVideo(category);
    setCount(n); setNote(""); setVideoNote(video?"Video selected":"");
    if(!n||!video)setReset(v=>v+1);
  },[category]);

  return <div className="fg">
    <span className="flabel">Add photos or video (optional)</span>
    <div className="qfm-grid">
      <label className="qfm-tile">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h3l2-2h6l2 2h3v12H4z"/><circle cx="12" cy="13" r="3.5"/></svg>
        <strong>Photos</strong><small>Up to 3</small>
        <input key={reset} className="qfm-input" type="file" id="qfProblemPhotos" aria-label="Photos of the problem" accept="image/jpeg,image/png,image/webp" multiple disabled={disabled} onChange={e=>{
          const files=Array.from(e.currentTarget.files||[]);
          if(files.length>3){ e.currentTarget.value=""; setPicked(category,[]); setCount(0); setNote("Please choose up to 3 photos."); return; }
          setPicked(category,files); setCount(files.length); setNote("");
        }}/>
      </label>
      <label className="qfm-tile">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 10l6-3v10l-6-3z"/></svg>
        <strong>Video</strong><small>Max 1 min, 50 MB</small>
        <input key={reset} className="qfm-input" type="file" id="qfProblemVideo" aria-label="Video of the problem" accept="video/mp4,video/webm,video/quicktime" disabled={disabled} onChange={async e=>{
          const input=e.currentTarget;
          const file=input.files?.[0]||null;
          setVideo(category,null); setVideoNote(file?"Checking video...":"");
          if(!file)return;
          const problem=await qfVideoProblem(file);
          if(input.files?.[0]!==file)return;
          if(problem)input.value="";
          else setVideo(category,file);
          setVideoNote(problem||"Video selected");
        }}/>
      </label>
    </div>
    <div className="qf-static-font-size-color-3">Helps professionals quote accurately. Avoid faces and documents.</div>
    <div className="qfm-note" role="status">{note||(count?count+" photo(s) selected":"")}</div>
    <div className="qfm-note" role="status">{videoNote}</div>
  </div>;
}