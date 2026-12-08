// Independent release gate: do not enable until the isolated schema + native Auth gates pass.
export const MANAGED_ACTIVATION_ENABLED=process.env.NEXT_PUBLIC_JOBLY_MANAGED_ACTIVATION_ENABLED==="true";
export const ACTIVATION_CODE_TTL=600;
export const ACTIVATION_GRANT_TTL=300;
export const ACTIVATION_INVITE_TTL=72*3600;
export const ACTIVATION_MAX_ATTEMPTS=5;
export const isActivationCode=(value:unknown):value is string=>typeof value==="string"&&/^[0-9]{6}$/.test(value);
