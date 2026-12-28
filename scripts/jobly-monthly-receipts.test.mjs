import {monthlyReceipts} from "./jobly-monthly-receipts.mjs";
import {AFRICA_COUNTRIES} from "../supabase/functions/discover-jobs/source-registry.ts";
import assert from "node:assert/strict";
import test from "node:test";
const countries=AFRICA_COUNTRIES.map(x=>x.code);
const asOf="2026-12-28T12:00:00Z";
const hash=i=>Number(i).toString(16).padStart(64,"0");
const item=(i,code="CM")=>({type:"EMPLOI",country:code,locationCountry:code,sourcePublishedAt:"2026-12-01T01:00:00Z",
  firstPublishedAt:"2026-12-01T01:30:00Z",currentlyVisible:true,readBack:true,dateKind:"SOURCE",vacancyKey:hash(i),
  canonicalUrlKey:hash(1000+i),contentKey:hash(2000+i),licenseProof:hash(1),publicationProof:hash(2),placeProof:hash(3),sourceProof:hash(4)});
function run(events,complete=false){return monthlyReceipts({countries,asOf,events,complete})}
test("fold cross-source chains, isolate markets, refuse backdating and missing evidence",()=>{
  const a=item(1),b={...item(2),vacancyKey:a.vacancyKey},c={...item(3),contentKey:b.contentKey};
  const other={...item(4,"SN"),contentKey:item(5).contentKey};
  const r=run([a,b,c,other,item(5),{...item(6),placeProof:null},{...item(7),dateKind:"ESTIMATED"},
    {...item(8),sourcePublishedAt:"2026-11-21T00:00:00Z"},{...item(9),deadline:"2026-12-01T01:10:00Z"},
    {...item(10),deadline:"2026-12-08T00:00:00Z"},{...item(11),sourcePublishedAt:"2027-01-01T00:00:00Z"}]);
  assert.equal(run([{...item(8),deadline:"2026-02-31T00:00:00Z"}]).reasons.date,1);
  const cm=r.rows.find(x=>x.country==="CM");
  assert.deepEqual([cm.distinct,cm.open,cm.closed,cm.duplicates,cm.conflicts],[2,1,1,2,1]);
  assert.equal(r.reasons.cross_country,1);assert.equal(r.reasons.unverified,2);assert.equal(r.reasons.date,1);
  assert.equal(r.reasons.closed_at_publication,1);assert.equal(r.reasons.other_month,1);
  assert.equal(r.deficit,16198);assert(!JSON.stringify(r).includes(a.vacancyKey))
});
test("surplus does not offset other countries and partial history stays provisional",()=>{
  const rows=Array.from({length:310},(_,i)=>item(i+1));
  assert.equal(run(rows).confirmed,0);
  const r=run(rows,true);assert.equal(r.confirmed,1);assert.equal(r.deficit,15900);assert.equal(r.rows.length,54)
});
