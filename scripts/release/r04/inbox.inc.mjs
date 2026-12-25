// Runner-only continuation of the isolated harness. No network endpoint outside localhost.
const reqText=readFileSync('app/api/recruiter/applications/route.ts','utf8');
const inboxBindings={...bindings,ensureUser:async(_db,auth)=>users.find(u=>u.authUserId===auth.id)};
const inbox=Function(...Object.keys(inboxBindings),load('app/api/recruiter/applications/route.ts',reqText.indexOf('export async function GET'))+'\nreturn GET;')(...Object.values(inboxBindings));
async function inboxRows(key) {
 const res=await inbox(new NextRequest("http://127.0.0.1/api/recruiter/applications?markViewed=0",{headers:{authorization:"Bearer "+key}}));
 assert.equal(res.status,200);
 return (await res.json()).applications;
}
const input={...common,action:'apply',consent:true,revision:prep.revision,version:prep.version};
const submitted=await (await run(token,input)).json();
assert.equal(submitted.state,'RECEIVED');
const [row]=await inboxRows(recruit);
assert.equal(row.id,submitted.reference);
assert.equal(row.directCvAvailable,true);
assert.equal(row.userId,talent.id);
assert.equal(row.viewedAt,null);
assert.equal(row.status,'SUBMITTED');
assert.equal(row.sourceType,'JOBLY');
for(const key of ['document','candidate_account','version','path'])assert.ok(!Object.hasOwn(row,key));
assert.equal((await inboxRows(stranger)).length,0);
const doc={source:'recruiter',reference:row.id,action:'document',owner:recruiter.authUserId};
const good=await run(recruit,doc);
assert.equal(good.status,200);
assert.ok(pdf.equals(Buffer.from(await good.arrayBuffer())));
assert.equal((await run(stranger,{...doc,owner:third.authUserId})).status,403);
assert.equal((await run(token,{...doc,owner})).status,403);
console.log('Verified receipt flag, passive inbox, no PDF inline, exact download and isolation for three accounts');
// On this disposable database, move the application to a different test user.
// The previous candidate attachment must disappear both from the list and from /document.
await read(db.from('Application').update({userId:third.id}).eq('id',row.id).select('id').single());
assert.equal((await inboxRows(recruit))[0].directCvAvailable,false);
assert.equal((await run(recruit,doc)).status,404);
console.log('Candidate mismatch refused by both API endpoints');
