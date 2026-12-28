import fs from "node:fs"
import assert from "node:assert/strict"
import {createHash} from "node:crypto"
const read=p=>JSON.parse(fs.readFileSync("assets/jia/ultra/"+p+".json"))
const list=read("reference-manifest").files, c=read("appearance-catalog")
assert.equal(list.length,117)
const refs=new Map(c.references.map(r=>[r.sha,r]))
assert.equal(refs.size,116)
const looks=new Set()
for(const file of list){
 const data=fs.readFileSync(file.path)
 const digest=createHash("sha1").update("blob "+data.length+"\0").update(data).digest("hex")
 assert.equal(digest,file.gitBlobSha1)
 const r=refs.get(digest)
 assert.ok(r.paths.includes(file.path)&&r.reviewStatus==="VISUALLY_CLASSIFIED_REFERENCE_ONLY"&&r.outfit&&r.hairstyle)
 for(const [type,key] of [["outfits",r.outfit],["hairstyles",r.hairstyle],...r.accessories.map(x=>["accessories",x])]){
   assert.ok(c.ultraCatalog[type].some(t=>t.id===key && t.referenceShas.includes(digest)))
 }
 looks.add(JSON.stringify([r.outfit,r.hairstyle,[...r.accessories].sort()]))
}
assert.equal(looks.size,c.ultraCatalog.observedCombinations.length)
assert.equal(c.counts.qualifiedUltraLooks,c.ultraCatalog.approvedCombinations.length)
if(read("release-candidate").status==="blocked")assert.equal(read("runtime-candidate").asset,null)
console.log("Inventory verified",list.length,refs.size,looks.size,"qualified",c.counts.qualifiedUltraLooks)
