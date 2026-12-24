export async function joblyImage(input:Uint8Array,mime:string):Promise<Buffer>{
 if(process.env.NEXT_PUBLIC_JOBLY_EDGE!=="1"){
  const {transform}=await import("../supabase/functions/jobly-images/codec.ts");
  return Buffer.from(await transform(input,mime));
 }
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key||!["https://ofqqrryamslxoqkklraw.supabase.co","https://mpoyaegtwtmhookdzqdy.supabase.co"].includes(url))throw Error("Service image indisponible");
 const response=await fetch(url+"/functions/v1/jobly-images",{method:"POST",body:Uint8Array.from(input),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(30000),headers:{"content-type":mime,Authorization:"Bearer "+key}});
 if(!response.ok||response.headers.get("content-type")!==(mime==="image/svg+xml"?"image/jpeg":mime))throw Error("Conversion impossible");
 return Buffer.from(await response.arrayBuffer());
}
