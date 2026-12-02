// B1 E2E only. The actual JOBLY-E2E Subscription table has no User FK.
// Require exact tracked IDs AND owner, refuse unexpected rows, verify absence
// before deleting the parent. No broad deletes and no schema change.
export async function cleanupOwnedSubscriptions(db,userId,fixtureIds){
  if(typeof userId!=="string"||!userId||!Array.isArray(fixtureIds)||fixtureIds.some(x=>typeof x!=="string"||!x))throw Error("SUBSCRIPTION_FIXTURE_INVALID");
  const ids=new Set(fixtureIds);
  const before=await db.from("Subscription").select("id,userId").eq("userId",userId);
  if(before.error)throw Error("SUBSCRIPTION_READ");
  if(!Array.isArray(before.data)||before.data.some(x=>x.userId!==userId||!ids.has(x.id)))throw Error("SUBSCRIPTION_OWNERSHIP");
  for(const row of before.data){
    const deleted=await db.from("Subscription").delete().eq("id",row.id).eq("userId",userId);
    if(deleted.error)throw Error("SUBSCRIPTION_DELETE");
  }
  const after=await db.from("Subscription").select("id",{count:"exact",head:true}).eq("userId",userId);
  if(after.error||after.count!==0)throw Error("SUBSCRIPTION_REMAINS");
  return before.data.length;
}
