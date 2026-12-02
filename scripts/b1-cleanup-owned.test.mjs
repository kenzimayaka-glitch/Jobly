import test from "node:test";
import assert from "node:assert/strict";
import {cleanupOwnedSubscriptions} from "../e2e/b1-cleanup-owned.mjs";
function mock(rows,{failDelete=false,skipDelete=false}={}){
 const actions=[];
 return {rows,actions,from(table){
  assert.equal(table,"Subscription");
  let deleting=false,head=false;const filters=[];
  const q={select(_fields,options){head=!!options?.head;return q},delete(){deleting=true;return q},eq(k,v){filters.push([k,v]);return q},then(resolve){
   const matches=rows.filter(row=>filters.every(([k,v])=>row[k]===v));
   if(deleting){actions.push(filters);if(failDelete)return resolve({error:{code:"23503"}});if(!skipDelete)for(const row of matches)rows.splice(rows.indexOf(row),1);return resolve({error:null});}
   return resolve(head?{error:null,count:matches.length}:{error:null,data:matches});
  }};return q;
 }};
}
test("owned subscription rows are removed before parent; foreign rows preserved",async()=>{
 const db=mock([{id:"a",userId:"u"},{id:"b",userId:"u"},{id:"c",userId:"other"}]);
 assert.equal(await cleanupOwnedSubscriptions(db,"u",["a","b"]),2);
 assert.deepEqual(db.rows,[{id:"c",userId:"other"}]);
 assert.deepEqual(db.actions,[[["id","a"],["userId","u"]],[["id","b"],["userId","u"]]]);
 assert.equal(await cleanupOwnedSubscriptions(db,"u",["a","b"]),0);
});
test("unexpected row denies all deletion",async()=>{const db=mock([{id:"a",userId:"u"},{id:"unknown",userId:"u"}]);await assert.rejects(cleanupOwnedSubscriptions(db,"u",["a"]),/SUBSCRIPTION_OWNERSHIP/);assert.equal(db.actions.length,0);});
test("failed delete and ineffective delete remain red",async()=>{
 await assert.rejects(cleanupOwnedSubscriptions(mock([{id:"a",userId:"u"}],{failDelete:true}),"u",["a"]),/SUBSCRIPTION_DELETE/);
 await assert.rejects(cleanupOwnedSubscriptions(mock([{id:"a",userId:"u"}],{skipDelete:true}),"u",["a"]),/SUBSCRIPTION_REMAINS/);
});
