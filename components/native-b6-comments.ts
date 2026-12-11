"use client";
const idPattern=/^[A-Za-z0-9_-]{1,140}$/;
const obj=(x:unknown):Record<string,unknown>=>x&&typeof x==="object"&&!Array.isArray(x)?x as Record<string,unknown>:{};
const clean=(x:unknown,max:number)=>typeof x==="string"?x.replace(/[\x00-\x1f\x7f-\x9f]/g," ").trim().slice(0,max):"";
type Snapshot={allowed:boolean;membership?:string;rows:{id:string;category:string}[]};
export function commentThreadEndpoint(route:string,id:string,snapshot:Snapshot){
 if(!snapshot.allowed||!idPattern.test(id)||!snapshot.rows.some(r=>r.id===id))return null;
 const c=/^\/communities\/([A-Za-z0-9_-]{1,140})$/.exec(route);
 if(c&&snapshot.membership==="MEMBER"&&snapshot.rows.some(r=>r.id===id&&r.category==="POST"))return {url:"/api/community/"+c[1]+"/posts/"+id+"/comments",field:"postId"};
 if(route==="/bons-plans")return {url:"/api/bon-plans/"+id+"/comments",field:"bonPlanId"};
 return null;
}
export async function fetchCommentThread(route:string,id:string,snapshot:Snapshot,opts:RequestInit){
 const target=commentThreadEndpoint(route,id,snapshot);if(!target)throw Error("scope");
 const r=await fetch(target.url,{...opts,redirect:"error"});if(!r.ok)throw Error("comments");
 const payload=obj(await r.json());if(!Array.isArray(payload.comments)||payload.comments.length>100)throw Error("comments");
 const seen=new Set<string>();const comments=payload.comments.map(raw=>{const row=obj(raw),author=obj(row.author);if(typeof row.id!=="string"||!idPattern.test(row.id)||seen.has(row.id)||row[target.field]!==id||typeof row.content!=="string"||!row.content.trim()||row.content.length>1000)throw Error("comment");seen.add(row.id);
 return {id:row.id,author:clean(author.displayName||author.username,180)||"JOBLY",content:clean(row.content,1000),date:clean(row.createdAt,50)};
 });
 return {id,comments,truncated:typeof payload.count==="number"&&payload.count>comments.length||comments.length===100};
}
