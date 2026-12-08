// Local-only extraction; no upload, no biometric processing. Requires ffmpeg/ffprobe.
import {readFileSync,mkdirSync,writeFileSync,existsSync} from "node:fs";
import {resolve,basename,join,sep} from "node:path";
import {spawnSync} from "node:child_process";
import {gitBlobSha1} from "./jia-ultra-asset-core.mjs";
const root=process.cwd(),manifest=JSON.parse(readFileSync("assets/jia/ultra/reference-manifest.json")),arg=process.argv[2];
if(!arg)throw Error("Provide an output directory outside the repository (private local workspace).");
const out=resolve(arg);if(out===root||out.startsWith(root+sep))throw Error("Output must be outside the repository.");
if(existsSync(out))throw Error("Choose a fresh output directory.");
for(const f of manifest.files){const b=readFileSync(f.path);if(gitBlobSha1(b)!==f.gitBlobSha1)throw Error("Reference integrity mismatch: "+f.path);}
mkdirSync(out,{recursive:true,mode:0o700});
const run=(exe,args)=>{const r=spawnSync(exe,args,{encoding:"utf8",maxBuffer:8*1024*1024});if(r.status!==0)throw Error(exe+" failed: "+(r.stderr||r.error?.message));return r.stdout;};
const seen=new Set(),index=[];
for(const f of manifest.files){if(seen.has(f.gitBlobSha1))continue;seen.add(f.gitBlobSha1);const key=basename(f.path).replace(/\.[^.]+$/,"");
 if(f.kind==="photo"){index.push({source:f.path,sha:f.gitBlobSha1,kind:"photo",review:"pending"});continue;}
 const meta=JSON.parse(run("ffprobe",["-v","error","-show_streams","-show_format","-of","json",f.path]));
 const video=meta.streams.find(s=>s.codec_type==="video");if(!video)throw Error("No video stream");
 const dest=join(out,key);mkdirSync(dest,{mode:0o700});
 run("ffmpeg",["-hide_banner","-loglevel","error","-i",f.path,"-map","0:v:0","-vf","fps=1","-map_metadata","-1","-q:v","2",join(dest,"frame-%05d.jpg")]);
 index.push({source:f.path,sha:f.gitBlobSha1,kind:"video",width:video.width,height:video.height,duration:meta.format?.duration,frames:dest,review:"pending"});
}
writeFileSync(join(out,"review-index.json"),JSON.stringify(index,null,2),{mode:0o600});console.log("Private review workspace prepared. No face model or approval generated.");
