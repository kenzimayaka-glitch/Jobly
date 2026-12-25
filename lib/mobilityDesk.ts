const uuid=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export function assignmentFolder(provider:string,assignment:string){
  if(!uuid.test(provider)||!uuid.test(assignment))throw new Error("INVALID_REFERENCE");
  return "assignment-evidence/v1/"+provider+"/"+assignment;
}
export function evidenceFile(slot:string|null){
  return slot && /^[123]$/.test(slot) ? slot+".jpg":null;
}
export function evidenceBytes(value:unknown){
  if(typeof value!=="string"||value.length>1398104||value.length<40||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))return null;
  const bytes=Buffer.from(value,"base64");
  if(bytes.length>1048576||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes[bytes.length-2]!==255||bytes[bytes.length-1]!==217)return null;
  return bytes;
}
export function housingUpdate(body:Record<string,unknown>){
  if(typeof body.id!=="string"||!uuid.test(body.id))return null;
  if(typeof body.updatedAt!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(body.updatedAt)||!Number.isFinite(Date.parse(body.updatedAt)))return null;
  const title=typeof body.title==="string"?body.title.trim():"";
  const city=typeof body.city==="string"?body.city.trim():"";
  const description=typeof body.description==="string"?body.description.trim():"";
  const priceAmount=body.priceAmount,serviceCapacity=body.serviceCapacity,status=body.status;
  if(!title||!city||title.length>100||city.length>80||description.length>2000)return null;
  if(priceAmount!==null&&(typeof priceAmount!=="number"||!Number.isSafeInteger(priceAmount)||priceAmount<0||priceAmount>999999999))return null;
  if(serviceCapacity!==null&&(typeof serviceCapacity!=="number"||!Number.isSafeInteger(serviceCapacity)||serviceCapacity<0||serviceCapacity>999999))return null;
  if(status!=="ACTIVE"&&status!=="PAUSED")return null;
  return {id:body.id,updatedAt:body.updatedAt,patch:{title,city,description:description||null,priceAmount,serviceCapacity,status}};
}
