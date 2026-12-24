import { Buffer } from "node:buffer";
import {getDocumentProxy, extractText, extractImages} from "unpdf";

type Picture={width:number;height:number;data:Uint8Array};
function score({width,height}:Picture){
  return width*height+(width/height>=.55 && width/height<=.95?300000:0);
}
async function portrait(image:Picture){
  const {encode}=await import("jpeg-js");
  const scale=Math.min(1,640/Math.max(image.width,image.height));
  const width=Math.max(1,Math.round(image.width*scale)),height=Math.max(1,Math.round(image.height*scale));
  const data=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const src=4*(Math.floor(y*image.height/height)*image.width+Math.floor(x*image.width/width));
    const dst=4*(y*width+x);
    data.set(image.data.subarray(src,src+4),dst);
  }
  for(let quality=82;quality>=50;quality-=8){
    const jpeg=encode({width,height,data},quality).data;
    if(jpeg.length<=500*1024)return "data:image/jpeg;base64,"+Buffer.from(jpeg).toString("base64");
  }
  return "";
}
export async function readJoblyPdf(bytes:Uint8Array,withPhoto=false){
  if(bytes.byteLength<5||bytes.byteLength>12*1024*1024||Buffer.from(bytes.subarray(0,5)).toString("ascii")!=="%PDF-")throw Error("PDF invalide.");
  const doc=await getDocumentProxy(Uint8Array.from(bytes),{useWasm:false,disableFontFace:true,maxImageSize:16000000});
  try {
    const {text,totalPages}=await extractText(doc);
    let photo="";
    if(withPhoto)try{
      let best:Picture|undefined;
      for(let i=1;i<=Math.min(totalPages,2);i++){
        for(const img of await extractImages(doc,i)){
          if(img.width>=100&&img.height>=100&&img.data.length===img.width*img.height*4&&(!best||score(img)>score(best)))best=img;
        }
      }
      if(best)photo=await portrait(best);
    }catch{/* A malformed image must not discard the text. */}
    return {text:text.join("\n\n").replace(/\u0000/g," ").trim(),total:totalPages,photo};
  }finally{await doc.loadingTask.destroy()}
}
export async function extractRecruiterPdfText(bytes:Uint8Array){
  return (await readJoblyPdf(bytes)).text;
}
