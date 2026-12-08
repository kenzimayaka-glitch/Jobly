/** Local-only read-only guidance. No DOM clicks, no scroll or focus changes. */
export type GuideRect={left:number;top:number;width:number;height:number};
export type GuidePlacement={left:number;top:number;direction:"left"|"right"|"up"|"down"};
export const GUIDE_FADE_MS=180;
export const GUIDE_TARGETS={"jobs-match":"/jobs","jobs-search":"/jobs","jobs-refresh":"/jobs","applications-progress":"/candidatures","applications-email":"/candidatures","career-profile":"/career-os","career-gps":"/career-os","career-gap":"/career-os","recruiter-new-job":"/recruiter/jobs","recruiter-listings":"/recruiter/jobs","partner-copy-referral":"/partner/referral"} as const;
export function guideSelector(id:unknown,path:string):string|null{
 if(typeof id!=="string"||!Object.prototype.hasOwnProperty.call(GUIDE_TARGETS,id)||GUIDE_TARGETS[id as keyof typeof GUIDE_TARGETS]!==path)return null;
 return '[data-jia-guide="'+id+'"]';
}
export function guidePlacement(target:GuideRect,viewport:GuideRect,size=96):GuidePlacement|null{
 if(![target.left,target.top,target.width,target.height,viewport.left,viewport.top,viewport.width,viewport.height,size].every(Number.isFinite)||size<=0||target.width<=0||target.height<=0)return null;
 const right=viewport.left+viewport.width,bottom=viewport.top+viewport.height, gap=14;
 if(target.left<viewport.left||target.top<viewport.top||target.left+target.width>right||target.top+target.height>bottom||viewport.width<size||viewport.height<size)return null;
 const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
 const cx=clamp(target.left+(target.width-size)/2,viewport.left,right-size),cy=clamp(target.top+(target.height-size)/2,viewport.top,bottom-size);
 const options:GuidePlacement[]=[
 {left:target.left-size-gap,top:cy,direction:"right"},
 {left:target.left+target.width+gap,top:cy,direction:"left"},
 {left:cx,top:target.top-size-gap,direction:"down"},
 {left:cx,top:target.top+target.height+gap,direction:"up"}];
 return options.find(p=>p.left>=viewport.left&&p.top>=viewport.top&&p.left+size<=right&&p.top+size<=bottom)??null;
}
export function autonomyGuide(id:string,path:string):string|null{
 const target=id==="jobs_idle_match"?"jobs-match":id==="search_assist"?"jobs-search":id==="application_followup"?"applications-progress":id==="career_next_step"?"career-gps":id==="profile_gap"?"career-profile":null;
 return target&&guideSelector(target,path)?target:null;
}
