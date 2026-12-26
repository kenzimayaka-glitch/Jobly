
const config={GEMINI_API_KEY:"fixture-offline",SUPABASE_URL:"https://ai.invalid",SUPABASE_ANON_KEY:"fixture"};
config.SUPABASE_SERVICE_ROLE_KEY = "isolated-service";
let edge,who,mode,identityFlags,beforeModel;
const calls=[];
async function model(url,init){
  if(beforeModel) await beforeModel();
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
      if (key === config.SUPABASE_SERVICE_ROLE_KEY && key) {
        assert.equal(options.global,undefined);
        assert.equal(options.auth.persistSession,false);
        return db;
      }
      assert.equal(key,config.SUPABASE_ANON_KEY);
      assert.equal(options.global.headers.Authorization,"Bearer fixture");
      return {auth:{getUser:async()=>({data:{user:who?{id:who,app_metadata:identityFlags}:null},error:null})}};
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
    assert.equal(target.search,"");
    assert.ok(new Headers(init.headers).get("x-goog-api-key")===config.GEMINI_API_KEY);
    assert.equal(init.redirect,"error");
    assert.ok(!init.body.includes(config.SUPABASE_SERVICE_ROLE_KEY));
    assert.ok(!new Headers(init.headers).has("X-Jobly-AI-Usage"));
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

const direct=(body,usage)=>edge(new Request("https://ai.invalid/functions/v1/ai-core",{
  method:"POST",headers:{authorization:"Bearer fixture",...(usage?{"X-Jobly-AI-Usage":usage}:{})},
  body:JSON.stringify(body)
}));

test("Edge rejects missing or withdrawn consent, pending identities and missing service configuration",async()=>{
  const owner=who=await account(),count=calls.length;
  const body={operation:"WEB_RESEARCH",input:{query:"fixture"},context:{behavior:{consented:true}}};
  await query(db.from("User").update({privacyAcceptedAt:null}).eq("id",owner));
  assert.equal((await direct(body)).status,403);
  who=await account();
  const key=config.SUPABASE_SERVICE_ROLE_KEY;
  try {
    identityFlags={jobly_activation_pending:true};
    assert.equal((await direct(body)).status,403);
    identityFlags={jobly_managed_v2:true};
    assert.equal((await direct(body)).status,403);
    identityFlags=undefined;
    delete config.SUPABASE_SERVICE_ROLE_KEY;
    assert.equal((await direct(body)).status,503);
  } finally {
    identityFlags=undefined;
    config.SUPABASE_SERVICE_ROLE_KEY=key;
  }
  assert.equal(calls.length,count);
});

test("Edge rejects missing reservation, changed request, wrong operation and a different owner before model contact",async()=>{
  mode="valid";
  const owner=who=await account();
  const phrase="Synthetic consent flow";
  assert.ok((await invoke(owner,phrase)).ok);
  const [entry]=await entries(owner);
  const count=calls.length;
  const body={operation:"LEARNING",input:{goal:phrase},context:{
    profile:{},skills:[],experiences:[],memory:[],behavior:{eventCount:0,consented:true}
  }};
  assert.equal((await direct(body)).status,403);
  assert.equal((await direct({...body,input:{goal:"changed"}},entry.id)).status,403);
  assert.equal((await direct({...body,operation:"MATCHING"},entry.id)).status,403);
  who=await account();
  assert.equal((await direct(body,entry.id)).status,403);
  assert.equal(calls.length,count);
  assert.equal((await entries(owner)).length,1);
  assert.deepEqual(await entries(who),[]);
});

test("Edge CEO authorization requires an active AdminIdentity owned by the verified Auth identity",async()=>{
  mode="valid";
  const body={operation:"CEO_CHAT",input:{message:"Synthèse interne"}};
  const count=calls.length;
  who=await account();
  assert.equal((await direct(body)).status,403);
  const owner=who=await account("ADMIN");
  assert.equal((await direct(body)).status,403);
  await query(db.from("AdminIdentity").insert({ownerUserId:owner,authUserId:owner,active:false}));
  assert.equal((await direct(body)).status,403);
  assert.equal(calls.length,count);
  await query(db.from("AdminIdentity").update({active:true}).eq("ownerUserId",owner));
  const granted=await direct(body);
  assert.equal(granted.status,200);
  assert.equal((await granted.json()).provider,"GEMINI");
  assert.equal(calls.length,count+1);
});

test("CV fallback preserves the expanded repository fields and never invents absent work history", async () => {
  const owner=who=await account();
  mode="unavailable";
  const count=calls.length;
  const reply=await runAiGateway(new next.NextRequest("https://jobly.invalid/api/ai/CV_INTELLIGENCE",{
    method:"POST",headers:{"x-ci-identity":owner,authorization:"Bearer fixture"}
  }),"CV_INTELLIGENCE",{cvText:"Exemple Test\nSkills\nKotlin\nLanguages\nBasque"});
  assert.equal(calls.length,count+1);
  const payload=JSON.parse(calls[count].init.body);
  const prompt=payload.contents[0].parts[0].text;
  assert.ok(prompt.includes("referencesVisible") && prompt.includes("achievements"));
  assert.equal(reply.provider,"DETERMINISTIC");
  assert.equal(reply.credits,0);
  assert.deepEqual(await entries(owner),[]);
  assert.equal(reply.output.profile.experience,"");
  assert.deepEqual(reply.output.profile.languages,["Basque"]);
  assert.equal(reply.output.profile.referencesVisible,false);
  assert.deepEqual(reply.output.profile.references,[]);
});

for(const [op,cost,input] of [
  ["OFFER_INTELLIGENCE",2,{jobTitle:"Fixture"}],
  ["CV_INTELLIGENCE",2,{cvText:"Synthetic CV"}],
  ["MATCHING",1,{jobTitle:"Fixture"}],
  ["APPLICATION_COPILOT",2,{jobTitle:"Fixture"}],
  ["APPLICATION_STRATEGY",2,{stage:"submitted"}],
  ["LEARNING",2,{goal:"Kotlin"}],
  ["INTERVIEW",3,{role:"Developer"}],
  ["CAREER_COMPANION",1,{goal:"Interview"}],
  ["NOTIFICATION",1,{signalType:"offer"}],
]){
  test(op+" settles the original reserved row once and preserves the charge on replay",async()=>{
    const owner=who=await account();
    mode="valid";
    const request=()=>runAiGateway(new next.NextRequest("https://jobly.invalid/api/ai/"+op,{
      method:"POST",headers:{"x-ci-identity":owner,authorization:"Bearer fixture"}
    }),op,input);
    let reserved;
    beforeModel=async()=>{
      const pending=await entries(owner);
      assert.equal(pending.length,1);
      reserved=pending[0];
      assert.equal(reserved.provider,"RESERVED");
      assert.equal(reserved.model,"reservation-v1");
      assert.equal(reserved.operation,op);
      assert.equal(reserved.credits,cost);
    };
    const first=await request().finally(()=>{beforeModel=undefined;});
    assert.ok(reserved?.id);
    assert.equal(first.provider,"GEMINI");
    assert.equal(first.credits,cost);
    assert.equal(first.remaining,30-cost);
    async function verifyPayment(){
      const rows=await entries(owner);
      assert.equal(rows.length,1);
      const [paid]=rows;
      assert.equal(paid.id,reserved.id);
      assert.equal(paid.requestHash,reserved.requestHash);
      assert.equal(paid.operation,op);
      assert.equal(paid.credits,cost);
      assert.equal(paid.provider,"GEMINI");
      assert.equal(paid.model,"fixture-model");
      assert.equal(paid.success,true);
    }
    await verifyPayment();
    assert.equal((await request()).remaining,first.remaining);
    await verifyPayment();
  });
}

test("R07 two-second replay with dated memory reuses one SQL reservation through ai-core", async()=>{
  const owner=who=await account();
  mode="valid";
  const adapter=adapters.get(resolve("lib/jiaContext.ts"));
  const original=adapter.buildJiaContext;
  const file=resolve("lib/jiaContext.ts");
  const {outputText}=ts.transpileModule(readFileSync(file,"utf8"),{
    fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
  });
  let now=Date.parse("2026-12-26T23:59:59Z");
  const api={};
  compileFunction(outputText,["exports","require","Date"],{filename:file})(api,id=>{
    assert.equal(id,"@/lib/careerBrain");
    return {buildCareerBrainContext:async()=>({careerTwin:{gaps:[]}})};
  },class extends Date{static now(){return now}});
  const memory={id:"qa",memory_type:"target",content:{value:"QA"},confidence:0.8,
    last_seen_at:"2026-12-25T23:59:59Z"};
  const local={
    from(table){
      if(table==="User")return db.from(table);
      const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,
        maybeSingle:()=>({data:null}),then:done=>done({data:table==="jia_memory_unified"?[memory]:[]})};
      return q;
    }
  };
  try {
    adapter.buildJiaContext=(_,id,request)=>api.buildJiaContext(local,id,request);
    const first=await invoke(owner,"QA memory");
    assert.equal(first.provider,"GEMINI");
    assert.equal(first.remaining,28);
    const [originalUsage]=await entries(owner);
    now+=2000;
    const replay=await invoke(owner,"QA memory");
    assert.equal(replay.provider,"GEMINI");
    assert.equal(replay.remaining,28);
    const records=await entries(owner);
    assert.equal(records.length,1);
    assert.equal(records[0].id,originalUsage.id);
    assert.equal(records[0].requestHash,originalUsage.requestHash);
    assert.equal(records[0].credits,2);
    memory.content.value="Kotlin";
    const changed=await invoke(owner,"QA memory");
    assert.equal(changed.provider,"GEMINI");
    assert.equal(changed.remaining,26);
    assert.equal((await entries(owner)).length,2);
  } finally {
    adapter.buildJiaContext=original;
  }
});
