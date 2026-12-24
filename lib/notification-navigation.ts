/** Notification links are data, never commands. Allow only existing non-privileged internal destinations. */
export function notificationDestination(value:unknown):string|null{
 if(typeof value!=="string"||!value.startsWith("/")||value.startsWith("//")||/[\\\x00-\x20]/.test(value))return null;
 try{
  const u=new URL(value,"https://jobly.invalid");
  if(u.origin!=="https://jobly.invalid"||/%(?:2f|5c|00)/i.test(u.pathname))return null;
  const path=u.pathname;
  if(!/^\/(?:dashboard|jobs|candidatures|applications|opportunities|career|download|career-os|career-brain|career-journey|ai|talent|recruiter|partner|abonnement|bons-plans|events|communities|campus|support|settings|institution)(?:\/|$)/.test(path))return null;
  return path+u.search+u.hash;
 }catch{return null;}
}
