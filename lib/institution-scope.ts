export type InstitutionSummary={id:string;name:string;city:string|null;type:string|null;active:boolean};
export function selectInstitutionScope(rows:InstitutionSummary[],requested:string|null){
 const active=rows.filter(row=>row.active===true).sort((a,b)=>a.id.localeCompare(b.id));
 const selected=requested?active.find(row=>row.id===requested):active[0];
 return selected?{institutions:active,institution:selected}:null;
}
