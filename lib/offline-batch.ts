/** Stay below both existing server limits; preserve chronological order. */
export function offlineBatch<T>(operations:readonly T[]):T[]{
 const result:T[]=[];let size=2;
 for(const op of operations){
  const cost=JSON.stringify(op).length+(result.length?1:0);
  if(result.length>=100||size+cost>900_000)break;
  result.push(op);size+=cost;
 }
 return result;
}
