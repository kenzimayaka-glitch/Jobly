import {coverage,planHarvest,finishHarvest} from "./jobly-harvest-plan.mjs";
const test=async()=>{
  let checks=0;
  function verify(b){checks++;if(!b)throw Error("Check "+checks)}
  const now=Date.UTC(2026,11,1),h=3600000;
  const countries=["CM","GA",...Array.from({length:52},(_,i)=>"T"+i)];
  const s={key:"test",url:"https://example.test",status:"active",enabled:true,countries:["CM","GA"],captureMode:"http"};
  const p={approved:true,authorizationRef:"fixture",expiresAt:now+864000000,maxRunsPerDay:2,intervalMs:h,countries:s.countries};
  const input={sources:[s],countries,now,policy:{test:p},state:{}};
  const rows=coverage([s],countries,["test"],{CM:285});
  verify(rows.length===54&&rows[0].remaining===15&&rows[1].remaining===null);
  verify(!planHarvest({...input,policy:{}}).dispatch.length);
  for(const change of [{enabled:false},{shadowCrawlEligible:true},{status:"retired"},{renderRequired:true}]){
    verify(!planHarvest({...input,sources:[{...s,...change}]}).dispatch.length);
  }
  const a=planHarvest(input);
  verify(a.alerts[0].reason==="NO_RECENT_YIELD"&&a.dispatch[0].country==="CM");
  verify(!planHarvest({...input,monthly:{CM:301,GA:300}}).dispatch.length);
  const reservation=a.dispatch[0].reservation;
  verify(!planHarvest({...input,state:{test:reservation}}).dispatch.length);
  const failed=finishHarvest(reservation,{now,success:false,accepted:0,retryAfterMs:2*h});
  const replay=(time,state)=>planHarvest({...input,now:time,state:{test:state}});
  verify(!replay(now+h,failed).dispatch.length);
  const second=replay(now+2*h,failed).dispatch[0];
  verify(second.country==="GA");
  const failedAgain=finishHarvest(second.reservation,{now:now+2*h,success:false,accepted:0});
  verify(!replay(now+6*h,failedAgain).dispatch.length);
  const next=replay(now+24*h,failedAgain).dispatch[0];
  const exhausted=finishHarvest(next.reservation,{now:now+24*h,success:false,accepted:0});
  verify(replay(now+48*h,exhausted).alerts.some(a=>a.reason==="REVIEW_RETRIES"));
  verify(!replay(now+48*h,exhausted).dispatch.length);
  verify(!planHarvest({...input,now:p.expiresAt}).dispatch.length);
  return checks;
};
console.log("plan checks",await test());
