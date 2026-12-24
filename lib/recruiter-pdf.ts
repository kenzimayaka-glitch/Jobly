export async function readJoblyPdf(bytes:Uint8Array,withPhoto=false):Promise<{text:string;total:number;photo:string}>{
  if(bytes.length<5||bytes.length>12*1024*1024||Buffer.from(bytes.subarray(0,5)).toString("ascii")!=="%PDF-")throw Error("PDF invalide.");
  if(process.env.NEXT_PUBLIC_JOBLY_EDGE!=="1"){
    const local=await import("../supabase/functions/jobly-pdf/pdf.ts");
    return local.readJoblyPdf(bytes,withPhoto);
  }
  const origin=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!key||!origin||!["https://mpoyaegtwtmhookdzqdy.supabase.co","https://ofqqrryamslxoqkklraw.supabase.co"].includes(origin))throw Error("PDF indisponible.");
  const response=await fetch(origin+"/functions/v1/jobly-pdf",{
    method:"POST",body:Uint8Array.from(bytes),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(20000),
    headers:{authorization:"Bearer "+key,"content-type":"application/pdf","x-jobly-photo":withPhoto?"1":"0"}
  });
  if(!response.ok)throw Error("PDF indisponible.");
  const result=await response.json();
  if(!result||typeof result.text!=="string"||!Number.isSafeInteger(result.total)||result.total<1||typeof result.photo!=="string"||
    (result.photo&&(!withPhoto||!result.photo.startsWith("data:image/jpeg;base64,")||result.photo.length>682691)))throw Error("PDF invalide.");
  return result;
}
export async function extractRecruiterPdfText(bytes:Uint8Array){
  return (await readJoblyPdf(bytes)).text;
}
