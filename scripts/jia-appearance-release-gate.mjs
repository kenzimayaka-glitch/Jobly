// Server/CI-only release guard. Reference observations never authorize a runtime asset.
const digest=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
const signature=x=>JSON.stringify([x.outfit,x.hairstyle,[...new Set(x.accessories)].sort()]);
export function appearanceReleaseErrors(catalog,manifest,release,catalogSha,verifyAsset){
 const errors=[];
 if(!catalog||!Array.isArray(catalog.references)||!catalog.ultraCatalog)return ["Missing appearance catalogue"];
 const refs=new Map();
 for(const f of manifest.files){const group=refs.get(f.gitBlobSha1)||[];group.push(f.path);refs.set(f.gitBlobSha1,group);}
 const seen=new Set(),observed=[];
 for(const r of catalog.references){
  if(seen.has(r.sha)||!refs.has(r.sha)||!Array.isArray(r.paths)||JSON.stringify([...r.paths].sort())!==JSON.stringify([...refs.get(r.sha)].sort()))errors.push("Reference provenance mismatch");
  seen.add(r.sha);
  if(r.reviewStatus!=="VISUALLY_CLASSIFIED_REFERENCE_ONLY"||!r.outfit||!r.hairstyle||!Array.isArray(r.accessories))errors.push("Reference not fully classified: "+r.sha);
  else observed.push(r);
 }
 if(seen.size!==refs.size)errors.push("Missing reference classification entries");
 if(release.appearanceCatalogSha256!==catalogSha)errors.push("Release is not bound to exact appearance catalogue");
 if(!digest(release.identitySha256))errors.push("Missing immutable identity digest");
 const u=catalog.ultraCatalog;
 const valid=[];
 const ids=new Set();
 for(const look of u.approvedCombinations||[]){
  if(!look||typeof look.id!=="string"||ids.has(look.id)||look.status!=="QUALIFIED"||!digest(look.identitySha256)||look.identitySha256!==release.identitySha256||!digest(look.assetSha256)||!look.rigPassed||!look.visualPassed||!look.rightsCleared||!Array.isArray(look.accessories)||!look.reviewer||!look.evidence){errors.push("Unqualified appearance entry");continue;}
  ids.add(look.id);
  try{verifyAsset(look);valid.push(look);}catch(e){errors.push("Appearance asset verification failed: "+e.message);}
 }
 if(!valid.length)errors.push("No qualified rotating appearance");
 for(const [category,field] of [["outfits","outfit"],["hairstyles","hairstyle"],["accessories","accessories"]]){
  const list=u[category];
  if(!Array.isArray(list)){errors.push("Missing category "+category);continue;}
  const expected=new Set(observed.flatMap(r=>field==="accessories"?r[field]:[r[field]]));
  const listed=new Set(list.map(r=>r.id));
  for(const id of expected)if(!listed.has(id))errors.push("Missing catalogue variant: "+id);
  for(const id of listed)if(!valid.some(l=>field==="accessories"?l[field].includes(id):l[field]===id))errors.push("Unused qualified variant: "+id);
 }
 const signatures=new Set(valid.map(signature));
 for(const r of observed)if(!signatures.has(signature(r)))errors.push("Observed combination not qualified: "+r.sha);
 return [...new Set(errors)];
}
