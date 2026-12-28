import {assertEquals} from "jsr:@std/assert@1";
import {publicationDecision} from "./publication-decision.ts";
const now="2026-12-28T06:00:00.000Z";
const row={url:"https://example.test/1",location:"Douala",published:"2026-12-05T00:00:00Z"};
const prior={createdAt:"2026-12-06T00:00:00Z",countryCode:"CM",sourcePublishedAt:row.published,isActive:true};
Deno.test("country needs a reliable place, without assigning the loop market",()=>{
  const good=publicationDecision(row,"fne","CM",now);
  assertEquals(good.countryCode,"CM");
  assertEquals(publicationDecision({...row,location:"",description:"Siège à Douala"},"fne","CM",now).reason,"LOCATION_REVIEW");
  assertEquals(publicationDecision({...row,location:"",description:"Lieu : Douala"},"fne","CM",now).countryCode,"CM");
  assertEquals(publicationDecision(row,"fne","SN",now).reason,"MARKET_CONFLICT");
});
Deno.test("no automatic reactivation, renewal, deadline extension or conversion of estimates",()=>{
  assertEquals(publicationDecision(row,"fne","CM",now,{...prior,isActive:false}).reason,"INACTIVE_REVIEW");
  assertEquals(publicationDecision(row,"fne","CM",now,{...prior,sourcePublishedAt:"2026-11-11T00:00:00Z"}).reason,"PUBLICATION_CHANGED");
  assertEquals(publicationDecision({...row,deadline:"2027-01-02T00:00:00Z"},"fne","CM",now,{...prior,deadline:now}).reason,"DEADLINE_EXTENSION_REVIEW");
  const q=publicationDecision({...row,published:null},"fne","CM",now);
  assertEquals(q.sourcePublishedAt,null);
  assertEquals(publicationDecision({...row,published:null},"fne","CM",now,{...prior,sourcePublishedAt:null,createdAt:"2026-10-21T00:00:00Z"}).reason!==null,true);
  assertEquals(publicationDecision({...row,description:"Date de validité : 22 décembre 2026"},"fne","CM",now).reason!==null,true);
  assertEquals(publicationDecision({...row,published:"2027-01-01T00:00:00Z"},"fne","CM",now).reason!==null,true);
});
