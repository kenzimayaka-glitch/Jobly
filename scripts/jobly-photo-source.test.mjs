import {stripTypeScriptTypes} from "node:module";
import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const read=p=>readFileSync(p,"utf8");
const js=s=>stripTypeScriptTypes(s.replace(/^import .*$/gm,"").replace(/^export /gm,""));
const server=read("lib/server-auth.ts");
const profile=read("app/api/profile/route.ts");
const source=js(server.slice(server.indexOf("export async function ensureUser("),server.indexOf("export function cleanStrings")))+
  "\n"+js(read("lib/profile-photo-privacy.ts"))+
  "\n"+js(profile.slice(profile.indexOf("export async function GET("),profile.indexOf("export async function PUT(")));
const owner="11111111-1111-1111-1111-111111111111";
const path=owner+"/22222222-2222-2222-2222-222222222222.jpg";

async function profileFixture(mode){
  const row={id:"synthetic",authUserId:owner,profilePhotoStoragePath:path,profilePhotoVisibility:"PRIVATE",profilePhotoUrl:null};
  if(mode==="foreign")row.profilePhotoStoragePath=path.replace(owner,"33333333-3333-3333-3333-333333333333");
  if(mode==="legacy")row.profilePhotoStoragePath="legacy:"+owner+"/archived_test";
  if(mode==="absent"||mode==="oldUrl")row.profilePhotoStoragePath=null;
  if(mode==="oldUrl")row.profilePhotoUrl="https://fixture.invalid/old";
  const calls=[];
  const db={from(name){
    return {
      select(columns){assert.equal(columns,"*");return this},
      eq(key,id){assert.equal(key,name==="User"?"authUserId":"userId");assert.equal(id,name==="User"?owner:row.id);return this},
      order(){return {data:[]}},maybeSingle(){return {data:name==="User"?row:null}}
    };
  },storage:{
    getBucket:async bucket=>({data:{public:mode==="public"||bucket==="profile-photos"}}),
    from:bucket=>({createSignedUrl:async(key,ttl)=>{
      calls.push({bucket,key,ttl});
      if(mode==="sourceError")return {error:{},data:null};
      if(mode==="heroError"&&key.endsWith(".hero.png"))throw Error("offline derivative");
      return {data:{signedUrl:key.endsWith(".hero.png")?"fixture-hero":"fixture-source"}};
    }})
  }};
  const get=Function("getAuthUser","adminClient","NextResponse",source+"\nreturn GET;")(
    async()=>({id:owner}),()=>db,{json:(data,opt)=>({data,opt})});
  const result=await get({});
  assert.equal(result.opt.headers["Cache-Control"],"private, no-store");
  return {user:result.data.user,calls};
}

test("owner GET keeps the private source if the optional hero cannot be signed",async()=>{
  const both=await profileFixture("normal");
  assert.equal(both.user.heroPhotoUrl,"fixture-hero");
  const {user,calls}=await profileFixture("heroError");
  assert.equal(user.profilePhotoUrl,"fixture-source");
  assert.equal(user.heroPhotoUrl,null);
  assert.equal(user.profilePhotoUnavailable,false);
  assert.deepEqual(calls,[path,path+".hero.png"].map(key=>({key,bucket:"profile-photos-private",ttl:60})));
});
test("empty, old, foreign, public-bucket and failed storage remain distinct and fail closed",async()=>{
  for(const mode of ["absent","oldUrl","legacy","foreign","public","sourceError"]){
    const {user,calls}=await profileFixture(mode);
    assert.equal(user.profilePhotoUrl,null);assert.equal(user.heroPhotoUrl,null);
    assert.equal(user.profilePhotoLegacy,["legacy","oldUrl"].includes(mode));
    assert.equal(user.profilePhotoUnavailable,["foreign","public","sourceError"].includes(mode));
    assert.equal(calls.length,mode==="sourceError"?1:0);
  }
});
