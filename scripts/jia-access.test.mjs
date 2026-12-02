import assert from "node:assert/strict";
import test from "node:test";
import { getJiaAvailableEcosystems } from "../lib/jia/access.ts";

function mockDb(records = {}, errors = {}, calls = []) {
  return {
    from(table) {
      calls.push(table);
      const filters = [];
      const query = {
        select() { return query; },
        eq(key, current) { filters.push([key,current]); return query; },
        limit() { return query; },
        maybeSingle() {
          const rows = records[table] || [];
          if (errors[table]) return Promise.resolve({data:null,error:errors[table]});
          const row = rows.find((item) => filters.every(([k,v])=>item[k]===v)) || null;
          return Promise.resolve({ data: row, error: null });
        },
      };
      return query;
    },
  };
}

test("Talent receives only Talent unless another server-side membership exists", async () => {
  assert.deepEqual(
    await getJiaAvailableEcosystems(mockDb(), { id: "internal-talent", role: "TALENT" }, "auth-talent"),
    ["TALENT"],
  );
});

test("Recruiter membership is matched by Supabase auth identity or owned recruiter jobs", async () => {
  const profileAccess = await getJiaAvailableEcosystems(
    mockDb({ RecruiterProfile: [{ id: "rp-1", userId: "auth-recruiter" }] }),
    { id: "internal-recruiter", role: "TALENT" },
    "auth-recruiter",
  );
  assert.deepEqual(profileAccess, ["TALENT", "RECRUITER"]);

  const jobAccess = await getJiaAvailableEcosystems(
    mockDb({ RecruiterJob: [{ id: "job-1", recruiterUserId: "internal-recruiter" }] }),
    { id: "internal-recruiter", role: "TALENT" },
    "auth-recruiter",
  );
  assert.deepEqual(jobAccess, ["TALENT", "RECRUITER"]);
});

test("Partner membership is matched against internal Jobly user identity", async () => {
  const allowed = await getJiaAvailableEcosystems(
    mockDb({ MobilityServiceProvider: [{ id: "provider-1", userId: "internal-partner" }] }),
    { id: "internal-partner", role: "TALENT" },
    "auth-partner",
  );
  assert.deepEqual(allowed, ["TALENT", "PARTNER"]);
});

test("Admin membership requires active root identity and does not inherit other scopes", async () => {
  const calls=[];
  const root={id:"root",authUserId:"auth-admin",ownerUserId:"admin-1",active:true};
  assert.deepEqual(await getJiaAvailableEcosystems(mockDb({AdminIdentity:[root]}, {}, calls),{id:"admin-1",role:"ADMIN"},"auth-admin"),["ADMIN"]);
  assert.deepEqual(calls,["AdminIdentity"]);
  for(const record of [{...root,active:false},{...root,authUserId:"other"},{...root,ownerUserId:"other"}]){
    assert.deepEqual(await getJiaAvailableEcosystems(mockDb({AdminIdentity:[record]}),{id:"admin-1",role:"ADMIN"},"auth-admin"),[]);
  }
});
test("legacy missing partner relation does not break legitimate Talent or grant Partner",async()=>{
  for(const code of ["PGRST205","42P01"]){
    assert.deepEqual(await getJiaAvailableEcosystems(mockDb({}, {PartnerExtended:{code,message:"missing"}}),{id:"t",role:"TALENT"},"a"),["TALENT"]);
  }
  await assert.rejects(getJiaAvailableEcosystems(mockDb({}, {PartnerExtended:{code:"42501",message:"permission denied"}}),{id:"t",role:"TALENT"},"a"),/permission denied/);
  await assert.rejects(getJiaAvailableEcosystems(mockDb({}, {Profile:{code:"PGRST205",message:"required relation missing"}}),{id:"t",role:"TALENT"},"a"),/required relation missing/);
  assert.deepEqual(await getJiaAvailableEcosystems(mockDb({PartnerExtended:[{id:"p",partnerUserId:"t"}]}),{id:"t",role:"TALENT"},"a"),["TALENT","PARTNER"]);
});
