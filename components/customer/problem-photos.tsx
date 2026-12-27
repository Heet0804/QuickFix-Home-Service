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

  return <>
    <div className="fg">
      <label className="flabel" htmlFor="qfProblemPhotos">Photos of the problem (optional, up to 3)</label>
      <input key={reset} className="finput" type="file" id="qfProblemPhotos" accept="image/jpeg,image/png,image/webp" multiple disabled={disabled} onChange={e=>{
        const files=Array.from(e.currentTarget.files||[]);
        if(files.length>3){ e.currentTarget.value=""; setPicked(category,[]); setCount(0); setNote("Please choose up to 3 photos."); return; }
        setPicked(category,files); setCount(files.length); setNote("");
      }}/>
      <div className="qf-static-font-size-color-3" role="status">{note||(count?count+" photo(s) selected":"Helps professionals quote accurately. Avoid faces and documents.")}</div>
    </div>
    <div className="fg">
      <label className="flabel" htmlFor="qfProblemVideo">Video of the problem (optional, max 1 minute, 50 MB)</label>
      <input key={reset} className="finput" type="file" id="qfProblemVideo" accept="video/mp4,video/webm,video/quicktime" disabled={disabled} onChange={async e=>{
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
      <div className="qf-static-font-size-color-3" role="status">{videoNote||"One short video helps explain sound or movement."}</div>
    </div>
  </>;
}