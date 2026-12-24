import init from './espeak-0.3.5/espeak-ng.js'
function wavBase64(parts,count,rate){
 const bytes=new Uint8Array(44+2*count),view=new DataView(bytes.buffer)
 const label=(offset,text)=>bytes.set(new TextEncoder().encode(text),offset)
 label(0,'RIFF');label(8,'WAVEfmt ');label(36,'data')
 for(const [i,n] of [[4,bytes.length-8],[16,16],[24,rate],[28,2*rate],[40,2*count]])view.setUint32(i,n,true)
 for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(i,n,true)
 let offset=44
 for(const part of parts)for(const sample of part){view.setInt16(offset,sample,true);offset+=2}
 let binary=''
 for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
 return btoa(binary)
}
self.onmessage=async({data:{text,profile}})=>{
 try{
  if(!text.trim()||text.includes('\0')||new TextEncoder().encode(text).length>2048)throw Error()
  const module=await init(), engine=new module.eSpeakNGWorker()
  if(engine.set_voice(profile.engine)!==0)throw Error()
  engine.set_rate(profile.speed);engine.set_pitch(profile.pitch);engine.set_range(55)
  const rate=engine.get_samplerate(),parts=[],events=[]
  if(!Number.isInteger(rate)||rate<8000||rate>48000)throw Error()
  let count=0,overflow=false
  engine.synthesize(text,(samples,markers)=>{
   count+=samples.length
   for(const marker of markers)if(marker.type==='phoneme')events.push({atMs:marker.audio_position,phoneme:marker.id})
   if(count>30*rate||events.length>9000){overflow=true;return true}
   parts.push(samples)
   return false
  })
  if(overflow||!count||events.length<2)throw Error()
  self.postMessage({profileId:profile.id,durationMs:count*1000/rate,events,audioBase64:wavBase64(parts,count,rate)})
 }catch{self.postMessage(null)}
}
