// Adaptation FAMILLE-NAXA 3632bdbafc7279c5248c7ca1c999ac96030fbc64.
export const JOBLY_IDENTITY_V2 = process.env.NEXT_PUBLIC_JOBLY_IDENTITY_V2_ENABLED === "true";
export const JOBLY_PREFIX = "JB-";
export function canonicalJoblyIdentifier(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const login = value.trim().normalize("NFKC").toUpperCase();
  if (!login.startsWith(JOBLY_PREFIX)) return null;
  const suffix = login.slice(3);
  return login.length <= 40 && suffix.length >= 2 && /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(suffix) ? login : null;
}
export function initialJoblyIdentifier(familyName: string, sequence=1): string | null {
  if (!Number.isSafeInteger(sequence) || sequence<1 || sequence>999999) return null;
  const name=familyName.trim().normalize("NFKD").replace(/\p{M}/gu,"").toUpperCase();
  if (!/^[A-Z][A-Z '\u2019-]*$/.test(name)) return null;
  const normalized=name.replace(/[^A-Z]+/g,"-").replace(/-$/,"");
  if(normalized.length<2 || normalized.length>31) return null;
  return canonicalJoblyIdentifier(JOBLY_PREFIX+normalized+(sequence===1?"":String(sequence)));
}
export function validateIdentityPassword(value: string): string | null {
  const length=Array.from(value).length;
  if(length<8) return "Le mot de passe doit contenir au moins 8 caractères.";
  if(length>64 || new TextEncoder().encode(value).length>72) return "Le mot de passe est trop long.";
  if(!/\S/u.test(value)) return "Choisissez un mot de passe qui ne contient pas uniquement des espaces.";
  return null;
}
export function validateIdentitySetup(fields: unknown): {ok:true;identifier:string}|{ok:false;error:string} {
  if(!fields || typeof fields!=="object" || Array.isArray(fields) || Object.keys(fields).sort().join(",")!=="confirmation,identifier,password") return {ok:false,error:"INVALID_SETUP_FIELDS"};
  const v=fields as Record<string,unknown>;
  const identifier=canonicalJoblyIdentifier(v.identifier);
  if(!identifier) return {ok:false,error:"INVALID_IDENTIFIER"};
  if(typeof v.password!=="string" || validateIdentityPassword(v.password)) return {ok:false,error:"INVALID_PASSWORD"};
  if(v.password!==v.confirmation) return {ok:false,error:"PASSWORD_MISMATCH"};
  return {ok:true,identifier};
}
