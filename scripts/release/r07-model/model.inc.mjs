
const config={GEMINI_API_KEY:"fixture-offline",SUPABASE_URL:"https://ai.invalid",SUPABASE_ANON_KEY:"fixture"};
let edge,who,mode;
const calls=[];
async function model(url,init){
  const target=new URL(url);
  calls.push({target,init});
  if(mode==="unavailable")return Response.json({error:{message:"no model"}},{status:503});
  if(mode==="empty")return Response.json({candidates:[]});
  if(mode==="invalid")return Response.json({candidates:[{content:{parts:[{text:"{}"}]}}]});
  const result=JSON.stringify({reply:"Fixture answer to training plan",suggestedActions:[],confidence:"HIGH"});
  return Response.json({modelVersion:"fixture-model",usageMetadata:{totalTokenCount:55},candidates:[{content:{
    parts:[{text:result.slice(0,10)},{text:result.slice(10)}]
  }}]});
}
function loadCore(filename){
  const file=resolve("ai-core",filename);
  const {outputText}=ts.transpileModule(readFileSync(file,"utf8"),{
    fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
  });
  const api={};
  compileFunction(outputText,["exports","require","Deno","fetch"],{filename:file})(api,id=>{
    if(id==="./jia-reasoning.ts")return loadCore("jia-reasoning.ts");
    assert.equal(id,"https://esm.sh/@supabase/supabase-js@2");
    return {createClient:(url,key,options)=>{
      assert.equal(url,config.SUPABASE_URL);
      assert.equal(key,config.SUPABASE_ANON_KEY);
      assert.equal(options.global.headers.Authorization,"Bearer fixture");
      return {auth:{getUser:async()=>({data:{user:who?{id:who}:null},error:null})}};
    }};
  },{env:{get:key=>config[key]},serve:handler=>{edge=handler}},model);
  return api;
}
loadCore("index.ts");
test("ai-core rejects missing and expired authorization before contacting a model",async()=>{
  for(const headers of [{},{authorization:"Bearer fixture"}]){
    const res=await edge(new Request("https://ai.invalid/functions/v1/ai-core",{method:"POST",headers,body:"{}"}));
    assert.equal(res.status,401);
  }
  assert.equal(calls.length,0);
});
test("Gateway to ai-core to simulated Gemini, two text parts and one credit entry on replay",async()=>{
  const id=who=await account();
  mode="valid";
  for(let i=0;i<2;i++){
    const reply=await invoke(id,"Kotlin lessons");
    assert.ok(reply.ok);
    assert.equal(reply.provider,"GEMINI");
    assert.equal(reply.output.reply,"Fixture answer to training plan");
    const rows=await entries(id);
    assert.equal(rows.length,1);
    assert.equal(rows[0].model,"fixture-model");
    assert.equal(rows[0].provider,"GEMINI");
    assert.equal(rows[0].credits,reply.credits);
    assert.equal(rows[0].success,true);
  }
  assert.ok(calls.length>=1);
  for(const {target,init} of calls){
    assert.equal(target.origin,"https://generativelanguage.googleapis.com");
    assert.equal(target.pathname,"/v1beta/models/gemini-2.5-flash:generateContent");
    assert.equal(target.searchParams.get("key"),config.GEMINI_API_KEY);
    assert.equal(init.method,"POST");
    const payload=JSON.parse(init.body);
    assert.equal(payload.generationConfig.responseMimeType,"application/json");
    assert.ok(payload.contents[0].parts[0].text.includes("Kotlin lessons"));
    assert.ok(!init.body.includes(id) && !init.body.includes("Bearer fixture"));
  }
});
test("Invalid response object and foreign session give no usable result and no credit debit",async()=>{
  const id=who=await account();
  mode="invalid";
  assert.equal((await invoke(id,"invalid result")).ok,false);
  assert.deepEqual(await entries(id),[]);
  who=await account();
  mode="valid";
  assert.equal((await invoke(id,"wrong account")).ok,false);
  assert.deepEqual(await entries(id),[]);
});
test("Empty Gemini or HTTP 503 is identified as a local fallback and never attributed to Gemini",async()=>{
  for(mode of ["empty","unavailable"]){
    const id=who=await account();
    const count=calls.length;
    const reply=await invoke(id,"Offline fallback");
    assert.equal(calls.length,count+1);
    assert.equal(reply.provider,"DETERMINISTIC");
    assert.equal(reply.credits,0);
    assert.equal(reply.remaining,30);
    assert.deepEqual(await entries(id),[]);
    assert.ok(Object.keys(reply.output).length>0);
    console.log("Fallback",mode,"returned with zero debit and no reservation");
  }
});
test("A fallback after generation cannot erase the first debit or mislabel the model",async()=>{
  const id=who=await account("TALENT",2);
  mode="valid";
  const paid=await invoke(id,"shared prompt");
  assert.equal(paid.credits,2);
  const previous=await entries(id);
  assert.equal(previous.length,1);
  mode="unavailable";
  const fallback=await invoke(id,"shared prompt");
  assert.equal(fallback.provider,"DETERMINISTIC");
  assert.equal(fallback.credits,0);
  assert.equal(fallback.remaining,0);
  assert.deepEqual(await entries(id),previous);
});
test("Repeated offline fallback leaves the last credits available for an actual model response",async()=>{
  const id=who=await account("TALENT",2);
  mode="empty";
  for(const goal of ["first","first","second"]){
    const offline=await invoke(id,goal);
    assert.equal(offline.provider,"DETERMINISTIC");
    assert.equal(offline.credits,0);
    assert.equal(offline.remaining,2);
  }
  assert.deepEqual(await entries(id),[]);
  mode="valid";
  const generated=await invoke(id,"second");
  assert.equal(generated.provider,"GEMINI");
  assert.equal(generated.remaining,0);
  assert.equal((await entries(id)).length,1);
});
