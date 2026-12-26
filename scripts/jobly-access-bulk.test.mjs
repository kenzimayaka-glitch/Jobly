// GitHub Actions integration tests. No production approval is inferred from simulated providers.
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { fixture } from "./jobly-access-fixture.mjs";

const signup = "auth/android-signup", login = "auth/username/login";
const prefs = "notifications/preferences", device = "notifications/device";
const password = "synthetic-fixture-passphrase", username = "JB-TEST";
const fid = "c" + "q".repeat(21);

async function start({call, email, state}) {
  const response = await call(signup,"POST",{action:"start",email:" " + email.toUpperCase() + " "});
  assert.deepEqual(response,{requested:true});
  assert.equal(state.mailbox.length,1);
  const mail = state.mailbox[0];
  assert.equal(mail.to,email);
  assert.equal(mail.callback,"https://ci.example.invalid/auth/callback");
  return { action:"confirm",email,code:mail.code,password,privacyAccepted:true };
}

async function createAccount(ctx) {
  const { call, state, tables, email } = ctx;
  const confirm = await start(ctx);
  const identity = await call(signup,"POST",confirm);
  assert.ok(state.sessions.has(identity.access_token));
  assert.equal(state.authUpdates,1);
  assert.ok(state.requests.some(url => url.startsWith("https://api.pwnedpasswords.com/range/")));
  const fields = { firstName:"Synthetic",lastName:"Test",country:"cm",phone:"000000000",username:"jb-test",privacyAccepted:true,email };
  const profile = await call("auth/complete-signup","POST",fields,identity.access_token);
  assert.equal(profile.ok,true);
  assert.equal(profile.username,username);
  assert.equal(profile.profile.country,"CM");
  assert.equal(tables.User.length,1);
  assert.equal(tables.User[0].authUserId,state.authUser.id);
  assert.ok(tables.User[0].privacyAcceptedAt);
  assert.equal(tables.Profile.length,1);
  assert.equal(tables.Profile[0].userId,profile.userId);
  return { token:identity.access_token,userId:profile.userId,fields,confirm };
}

test("R01 • real signup, OTP fixture, profile completion, sign-in and new device session",async () => {
  const ctx = fixture();
  const {call,tables,state} = ctx;
  const account = await createAccount(ctx);
  const again = await call("auth/complete-signup","POST",account.fields,account.token);
  assert.equal(again.userId,account.userId);
  assert.equal(tables.User.length,1);
  assert.equal(tables.Profile.length,1);
  await call(signup,"POST",account.confirm,undefined,401);
  assert.equal(state.authUpdates,1);
  state.sessions.delete(account.token);
  await call("auth/identity-status","GET",undefined,account.token,401);
  await call(login,"POST",{username,password:"incorrect"},undefined,401);
  const session = await call(login,"POST",{username:username.toLowerCase(),password});
  assert.ok(session.refresh_token);
  assert.notEqual(session.access_token,account.token);
  const status = await call("auth/identity-status","GET",undefined,session.access_token);
  assert.deepEqual(status,{userId:account.userId,hasUsername:true,needsSetup:false});
});

test("R01 • consent, valid OTP and matching email are mandatory",async () => {
  const ctx = fixture();
  const body = await start(ctx);
  await ctx.call(signup,"POST",{...body,privacyAccepted:false},undefined,400);
  await ctx.call(signup,"POST",{...body,code:"99999999"},undefined,401);
  assert.equal(ctx.state.authUpdates,0);
  const session = await ctx.call(signup,"POST",body);
  const profile = {firstName:"Synthetic",lastName:"Test",country:"CM",phone:"000000000",username,privacyAccepted:true};
  await ctx.call("auth/complete-signup","POST",{...profile,email:"different@example.invalid"},session.access_token,400);
  assert.equal(ctx.tables.User.length,0);
  assert.equal(ctx.tables.Profile.length,0);
});

test("R01 • disabled production gate and rate limiting do not trigger mail",async () => {
  const {call,state,email,env} = fixture();
  env.VERCEL_ENV = "production";
  const body = {action:"start",email};
  await call(signup,"POST",body,undefined,503);
  env.VERCEL_ENV = "preview";
  state.limited = true;
  const denied = await call(signup,"POST",body,undefined,429);
  assert.equal(denied.retryAfterSeconds,23);
  assert.equal(state.mailbox.length,0);
});

test("R01 • an existing identity cannot be reset during signup",async () => {
  const ctx = fixture();
  const body = await start(ctx);
  ctx.state.authUser.created_at = new Date(Date.now()-660000).toISOString();
  ctx.state.authUser.email_confirmed_at = new Date(Date.now()-600000).toISOString();
  ctx.state.password = "previous-synthetic-password";
  await ctx.call(signup,"POST",body,undefined,409);
  assert.equal(ctx.state.password,"previous-synthetic-password");
  assert.equal(ctx.state.sessions.size,0);
  assert.equal(ctx.state.authUpdates,0);
});

test("R01 • an older unconfirmed identity still needs a fresh first confirmation",async()=>{
  const ctx=fixture();
  const body=await start(ctx);
  ctx.state.authUser.created_at=new Date(Date.now()-660000).toISOString();
  const identity=await ctx.call(signup,"POST",body);
  assert.ok(ctx.state.sessions.has(identity.access_token));
  assert.equal(ctx.state.authUpdates,1);
  await ctx.call(signup,"POST",body,undefined,401);
  assert.equal(ctx.state.authUpdates,1);
});

async function pushScenario() {
  const ctx = fixture();
  const {call,tables,state} = ctx;
  const {token,userId} = await createAccount(ctx);
  assert.equal((await call(prefs,"GET",undefined,token)).preferences.push,false);
  assert.equal((await call(prefs,"PATCH",{push:true,applications:true},token)).preferences.push,true);
  assert.deepEqual(await call(device,"POST",{platform:"android",fid},token),{ok:true});
  const binding = tables.JoblyNotificationDevice[0];
  assert.equal(binding.userId,userId);
  const notice = { id:randomUUID(),userId,type:"OFFER",locale:"fr",readAt:null,pushSentAt:null,
    title:"Private title",body:"Private content",channels:{push:true},link:"/applications" };
  tables.Notification.push(notice);
  const row = { ...binding,notificationId:notice.id,attempts:0,state:"pending",lease:null };
  tables.JoblyPushDelivery.push(row);
  state.claims.push({...row});
  const run = () => call("cron/jobly-notifications","GET",undefined,"fixture-cron");
  return {...ctx,run,row,notice,token};
}

test("R03 • consent, session binding, intercepted FCM delivery, inbox, open and unsubscribe",async () => {
  const {state,call,run,token,notice,row,tables} = await pushScenario();
  const result = await run();
  assert.deepEqual(result.push,{enabled:true,sent:1,failed:0,skipped:0,deferred:0,claimed:1,batches:1,stop:"drained",mayHaveMore:false});
  assert.equal(state.deliveries.length,1);
  const message = state.deliveries[0];
  assert.equal(message.fid,fid);
  assert.deepEqual(message.data,{id:notice.id,title:"Jobly",body:"Une nouvelle notification vous attend."});
  assert.equal(message.android.ttl,"3600s");
  assert.equal(row.state,"sent");
  assert.equal(row.lease,null);
  assert.ok(notice.pushSentAt);
  assert.equal(notice.pushSentAt,row.sentAt);
  assert.equal((await run()).push.sent,0);
  assert.equal(state.deliveries.length,1);
  const other = {...notice,id:randomUUID(),userId:randomUUID()};
  tables.Notification.push(other);
  const inbox = await call("notifications","GET",undefined,token);
  assert.equal(inbox.count,1);
  assert.equal(inbox.notifications[0].id,notice.id);
  await call("notifications","PATCH",{id:other.id,open:true},token,404);
  assert.equal(other.readAt,null);
  const opened = await call("notifications","PATCH",{id:notice.id,open:true},token);
  assert.equal(opened.destination,"/applications");
  assert.equal(opened.stale,false);
  assert.ok(opened.notification.readAt);
  const repeated = await call("notifications","PATCH",{id:notice.id,open:true},token);
  assert.equal(repeated.notification.readAt,opened.notification.readAt);
  await call(device,"DELETE",undefined,token);
  assert.equal(tables.JoblyNotificationDevice.length,0);
});

test("R03 • revoking consent after queuing suppresses delivery",async () => {
  const {call,run,token,row,state,notice} = await pushScenario();
  await call(prefs,"PATCH",{push:false},token);
  assert.deepEqual((await run()).push,{enabled:true,sent:0,failed:0,skipped:1,deferred:0,claimed:1,batches:1,stop:"drained",mayHaveMore:false});
  assert.equal(row.state,"skipped");
  assert.equal(notice.pushSentAt,null);
  assert.equal(state.deliveries.length,0);
});

test("R03 • disabled dispatch and missing sender keep work unclaimed",async () => {
  const {env,run,row,state} = await pushScenario();
  env.JOBLY_NOTIFICATIONS_ENABLED = "false";
  assert.deepEqual(await run(),{enabled:false});
  env.JOBLY_NOTIFICATIONS_ENABLED = "true";
  delete env.JOBLY_FCM_SERVICE_ACCOUNT_JSON;
  assert.deepEqual((await run()).push,{enabled:false,sent:0,failed:0});
  assert.equal(row.state,"pending");
  assert.equal(row.lease,null);
  assert.equal(row.attempts,0);
  assert.equal(state.claims.length,1);
  assert.equal(state.deliveries.length,0);
  assert.equal(state.requests.some(url => url.includes("googleapis.com")),false);
});
