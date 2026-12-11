export const campusCategories=["ALL","INTERNSHIP","ALTERNANCE","STUDENT_JOB"] as const;
export type CampusCategory=typeof campusCategories[number];
export type CampusPageRequest={page:number;category:CampusCategory};
export function parseCampusPage(page:string|null,category:string|null):CampusPageRequest|null{
 const p=page===null?"1":page,c=category??"ALL";
 if(!/^[1-9][0-9]{0,3}$/.test(p)||!campusCategories.some(x=>x===c))return null;
 return {page:Number(p),category:c as CampusCategory};
}
export function sliceCampus<T extends {category:string}>(items:T[],request:CampusPageRequest,limit=50){
 const rows=request.category==="ALL"?items:items.filter(x=>x.category===request.category);
 const total=rows.length,offset=(request.page-1)*limit;
 return {items:rows.slice(offset,offset+limit),total,page:request.page,category:request.category,hasPrevious:request.page>1,hasNext:offset+limit<total};
}
