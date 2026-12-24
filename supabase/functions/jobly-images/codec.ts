import {initializeImageMagick,ImageMagick,MagickFormat,ResourceLimits} from "@imagemagick/magick-wasm";
import {Resvg,initWasm} from "@resvg/resvg-wasm";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
const req=createRequire(import.meta.url);
const assets:Record<string,[string,string]>={
 "@resvg/resvg-wasm/index_bg.wasm":["@resvg/resvg-wasm@2.6.2/index_bg.wasm","22bf6e9f9a100d972da0411a69c5ba504367fc1fa87b3b64e3f35e53926d2d70"],
 "@imagemagick/magick-wasm/magick.wasm":["@imagemagick/magick-wasm@0.0.47/dist/x86/magick.wasm","c4a8388424d5cd4989918ac953bb977d6c7ddccc1a76ad2a95fe3eeda86c0157"],
 "dejavu-fonts-ttf/ttf/DejaVuSans.ttf":["dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans.ttf","7da195a74c55bef988d0d48f9508bd5d849425c1770dba5d7bfc6ce9ed848954"],
 "dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf":["dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans-Bold.ttf","e6476c1b80502924294eed40894c5b18e06c181444ca953e5334262df9c27724"]
};
async function asset(name:string){
 if(!("Deno" in globalThis))return readFile(req.resolve(name));
 const [path,expected]=assets[name];
 const res=await fetch("https://cdn.jsdelivr.net/npm/"+path,{redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error("asset "+name+" "+res.status);
 const data=await res.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data)),b=>b.toString(16).padStart(2,"0")).join("");
 if(digest!==expected)throw Error("integrity "+name);
 return new Uint8Array(data);
}
let init:Promise<void>|undefined;
let fonts:Promise<Uint8Array[]>|undefined;
async function initialize(){
 await initializeImageMagick(await asset("@imagemagick/magick-wasm/magick.wasm"));
 ResourceLimits.listLength=2n;
 ResourceLimits.disk=0n;
 ResourceLimits.memory=160000000n;
}
async function initializeSvg(){
 await initWasm(await asset("@resvg/resvg-wasm/index_bg.wasm"));
 return Promise.all(["DejaVuSans.ttf","DejaVuSans-Bold.ttf"].map(n=>asset("dejavu-fonts-ttf/ttf/"+n)));
}
export async function transform(input:Uint8Array,mime:string){
 if(mime==="image/svg+xml"){
  const svg=new TextDecoder().decode(input);
  if(!svg.startsWith("<svg ")||/<(?:script|foreignObject|!DOCTYPE)|(?:href\s*=\s*["'](?!data:image\/png;base64,))/i.test(svg))throw Error("invalid svg");
  const dims=svg.match(/width="(\d+)" height="(\d+)"/);
  if(!dims||!["640x1280","2160x4320","4320x8640"].includes(dims[1]+"x"+dims[2]))throw Error("dimensions");
  const fontBuffers=await (fonts??=initializeSvg());
  const encoder=await import("jpeg-js");
  const renderer=new Resvg(svg,{font:{fontBuffers,defaultFontFamily:"DejaVu Sans",sansSerifFamily:"DejaVu Sans"}});
  try{
   const image=renderer.render();
   try{
    return Uint8Array.from(encoder.encode({data:image.pixels,width:image.width,height:image.height},94).data);
   }finally{image.free()}
  }finally{renderer.free()}
 }
 const format=mime==="image/png"?MagickFormat.Png:mime==="image/jpeg"?MagickFormat.Jpeg:mime==="image/webp"?MagickFormat.WebP:null;
 if(!format)throw Error("format");
 const signature=(start:number,n:number)=>String.fromCharCode(...input.subarray(start,start+n));
 if(format===MagickFormat.Png&&(signature(1,3)!=="PNG"||new DataView(input.buffer,input.byteOffset,input.byteLength).getUint32(16)*new DataView(input.buffer,input.byteOffset,input.byteLength).getUint32(20)>16000000))throw Error("PNG");
 if(format===MagickFormat.Jpeg&&(input[0]!==255||input[1]!==216))throw Error("JPEG");
 if(format===MagickFormat.WebP&&(signature(0,4)!=="RIFF"||signature(8,4)!=="WEBP"))throw Error("WebP");
 if(format===MagickFormat.Png||format===MagickFormat.WebP){
  const png=format===MagickFormat.Png;
  const view=new DataView(input.buffer,input.byteOffset,input.byteLength);
  for(let offset=png?8:12;offset+8<=input.length;){
   const name=signature(offset+(png?4:0),4);
   if(name==="acTL"||name==="ANIM"||name==="ANMF")throw Error("animation");
   const size=view.getUint32(offset+(png?0:4),!png);
   offset+=size+(png?12:8+size%2);
  }
 }
 await (init??=initialize());
 return ImageMagick.read(input,format,img=>{
  if(img.width*img.height>16000000||!img.width||!img.height)throw Error("dimensions");
  img.autoOrient();
  if(Math.max(img.width,img.height)>1600)img.resize(1600,1600);
  img.strip();img.quality=85;
  return img.write(format,data=>Uint8Array.from(data));
 });
}
