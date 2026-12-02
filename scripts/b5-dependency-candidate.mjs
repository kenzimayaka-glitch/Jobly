// Do not update unrelated dependencies or hand-edit integrity hashes.
// This script runs in a clean, read-only GitHub runner; publish only a generated
// manifest/lockfile pair after registry resolution and security audit.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
const file="package.json",p=JSON.parse(readFileSync(file,"utf8"));
assert.equal(p.name,"@jobly/web");
assert.ok(p.dependencies.next&&p.dependencies.sharp);
p.dependencies.next="15.5.29";
p.dependencies.sharp="0.35.5";
p.devDependencies.postcss="8.5.28";
p.pnpm??={};
p.pnpm.overrides={...p.pnpm.overrides,
 "cross-env>cross-spawn":"7.1.0",
 "next>postcss":"8.5.28",
 "next>sharp":"0.35.5",
 "source-map-js":"1.2.2",
 "undici@>=6.0.0 <6.29.1":"6.29.1",
 "zod@<4.6.6":"4.6.6",
 "exceljs>uuid":"11.1.1"
};
writeFileSync(file,JSON.stringify(p,null,2)+"\n");
