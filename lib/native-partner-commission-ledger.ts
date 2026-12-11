// Read-only bounded ledger projection. Never report partial totals as complete.
export const COMMISSION_PAGE_SIZE=50;
export const COMMISSION_MAX_ROWS=20000;
export const COMMISSION_MAX_PAGE=COMMISSION_MAX_ROWS/COMMISSION_PAGE_SIZE;
const BATCH=500;
type Row={id:string;event:string;createdAt:string;status:string;amount:number;currency:string};
type Batch={data:unknown;count:number|null;error:unknown};
export async function readNativeCommissionLedger(load:(start:number,end:number)=>Promise<Batch>,page=1){
 if(!Number.isSafeInteger(page)||page<1||page>COMMISSION_MAX_PAGE)throw Error("COMMISSION_PAGE");
 let total:number|null=null,offset=0;
 const seen=new Set<string>(),history:Row[]=[],totals={payable:0,paid:0,pending:0};
 do {
  const batch=await load(offset,offset+BATCH-1);
  if(batch.error||!Array.isArray(batch.data)||typeof batch.count!=="number"||!Number.isSafeInteger(batch.count)||batch.count<0||batch.count>COMMISSION_MAX_ROWS||(total!==null&&total!==batch.count))throw Error("COMMISSION_LOOKUP");
  total=batch.count;
  if(batch.data.length!==Math.min(BATCH,Math.max(0,total-offset)))throw Error("COMMISSION_INCOMPLETE");
  for(const value of batch.data){
   if(!value||typeof value!=="object"||Array.isArray(value))throw Error("COMMISSION_ROW");
   const c=value as Row;
   if(typeof c.id!=="string"||!/^[A-Za-z0-9_-]{1,140}$/.test(c.id)||seen.has(c.id)||typeof c.event!=="string"||!c.event.trim()||typeof c.createdAt!=="string"||!Number.isFinite(Date.parse(c.createdAt))||typeof c.status!=="string"||!/^[A-Z_]{1,40}$/.test(c.status)||c.currency!=="XAF"||typeof c.amount!=="number"||!Number.isFinite(c.amount)||c.amount<0)throw Error("COMMISSION_ROW");
   const index=seen.size;seen.add(c.id);
   if(c.status==="PAID")totals.paid+=c.amount;
   else if(c.status==="PAYABLE"||c.status==="PAYMENT_EXECUTED")totals.payable+=c.amount;
   else totals.pending+=c.amount;
   if(index>=(page-1)*COMMISSION_PAGE_SIZE&&index<page*COMMISSION_PAGE_SIZE)history.push({id:c.id,event:c.event,createdAt:c.createdAt,status:c.status,amount:c.amount,currency:c.currency});
  }
  offset+=batch.data.length;
 }while(total!==null&&offset<total);
 if(total===null||seen.size!==total||Object.values(totals).some(v=>!Number.isFinite(v)||v>Number.MAX_SAFE_INTEGER))throw Error("COMMISSION_TOTAL");
 return {totals,history,total,page,hasPrevious:page>1,hasNext:page*COMMISSION_PAGE_SIZE<total};
}
