// A04-P1: technical video qualification only. No identity inference, no external upload.
import {readFileSync,mkdtempSync,readdirSync,rmSync,realpathSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve,sep} from "node:path";
import {spawnSync} from "node:child_process";
import {gitBlobSha1,sha256} from "./jia-ultra-asset-core.mjs";
const manifestBytes=readFileSync("assets/jia/ultra/reference-manifest.json");
const manifest=JSON.parse(manifestBytes), refs=manifest.files.filter(f=>f.kind==="video");
const seen=new Set(), errors=[], rows=[];
const temp=mkdtempSync(join(tmpdir(),"jobly-jia-video-"));
const run=(exe,args)=>{const r=spawnSync(exe,args,{encoding:"utf8",maxBuffer:8*1024*1024,timeout:180000});if(r.error||r.status!==0)throw Error(exe+" failed: "+(r.error?.code||r.status));return r.stdout;};
try{
 for(const [i,f] of refs.entries()){
  try{
   if(!/^assets\/jia\/reference-photos\/[\w.-]+\.mp4$/i.test(f.path)||seen.has(f.gitBlobSha1))throw Error("Invalid or duplicate reference");
   seen.add(f.gitBlobSha1);
   if(!realpathSync(f.path).startsWith(resolve(manifest.sourceRoot)+sep))throw Error("Reference outside source root");
   const bytes=readFileSync(f.path);
   if(bytes.length!==f.bytes||gitBlobSha1(bytes)!==f.gitBlobSha1)throw Error("Integrity mismatch");
   const p=JSON.parse(run("ffprobe",["-v","error","-select_streams","v:0","-show_streams","-show_format","-of","json",f.path]));
   const v=p.streams?.[0], duration=Number(p.format?.duration);
   if(!v||!v.width||!v.height||!Number.isFinite(duration)||duration<=0)throw Error("Invalid video metadata");
   // Full video decode, including all frames, with errors fatal. No audio or decoded output retained.
   const progress=run("ffmpeg",["-nostdin","-v","error","-xerror","-i",f.path,"-map","0:v:0","-an","-sn","-dn","-progress","pipe:1","-nostats","-f","null","-"]);
   const frames=Number([...progress.matchAll(/^frame=\s*(\d+)\s*$/gm)].at(-1)?.[1]);
   if(!Number.isSafeInteger(frames)||frames<1||!progress.includes("progress=end"))throw Error("Incomplete decode");
   // Private 2 fps contact-frame preparation, no upload or public artifact; always remove afterwards.
   const prefix="video-"+String(i+1).padStart(2,"0")+"-";
   run("ffmpeg",["-nostdin","-v","error","-xerror","-i",f.path,"-map","0:v:0","-vf","fps=2:start_time=0:round=up","-map_metadata","-1","-q:v","2",join(temp,prefix+"%06d.jpg")]);
   const samples=readdirSync(temp).filter(n=>n.startsWith(prefix));
   if(samples.length===0)throw Error("No extracted review frame");
   rows.push({id:i+1,sourceSha:f.gitBlobSha1,width:v.width,height:v.height,durationSeconds:duration,codec:v.codec_name,fps:v.avg_frame_rate,rotation:v.side_data_list?.find(s=>s.rotation!==undefined)?.rotation??0,decodedFrames:frames,reviewFrames:samples.length,visualReview:"pending"});
   for(const n of samples)rmSync(join(temp,n));
  }catch(e){errors.push({id:i+1,error:e.message});}
 }
 if(refs.length!==manifest.counts.video||seen.size!==manifest.counts.uniqueVideo)errors.push({error:"Manifest video count mismatch"});
 console.log(JSON.stringify({schema:1,manifestSha256:sha256(manifestBytes),technicalPass:errors.length===0&&rows.length===refs.length,visualReview:"pending",rows,errors},null,2));
 if(errors.length||rows.length!==refs.length)process.exitCode=1;
}finally{rmSync(temp,{recursive:true,force:true});}
