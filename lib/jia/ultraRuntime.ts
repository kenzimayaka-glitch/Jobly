/** Public runtime contract. No private review evidence or source media in client bundle. */
export type UltraCandidate = Readonly<{asset:string;sha256:string}>;
export function resolveUltraCandidate(value:unknown):UltraCandidate|null {
 if(!value||typeof value!=="object")return null;
 const {asset,sha256}=value as Record<string,unknown>;
 if(typeof asset!=="string"||!/^\/jia\/ultra\/[\w.-]+\.glb$/.test(asset)||typeof sha256!=="string"||!/^[a-f0-9]{64}$/.test(sha256))return null;
 return {asset,sha256};
}
