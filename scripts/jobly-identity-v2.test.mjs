import test from "node:test";
import assert from "node:assert/strict";
import {initialJoblyIdentifier,canonicalJoblyIdentifier,validateIdentityPassword,validateIdentitySetup} from "../lib/identity-v2.ts";
test("JB prefix and homonyms",()=>{
 assert.equal(initialJoblyIdentifier("Mendomo"),"JB-MENDOMO");
 assert.equal(initialJoblyIdentifier("Méndomo",2),"JB-MENDOMO2");
 assert.equal(initialJoblyIdentifier("N'Diaye",3),"JB-N-DIAYE3");
 assert.equal(initialJoblyIdentifier("李"),null);
 assert.equal(canonicalJoblyIdentifier(" jb-mendomo2 "),"JB-MENDOMO2");
 assert.equal(canonicalJoblyIdentifier("LY-MENDOMO"),null);
});
test("password and exactly three setup fields",()=>{
 assert.equal(validateIdentityPassword("abcdefghi"),null);
 assert.equal(validateIdentityPassword("123456789"),null);
 assert.ok(validateIdentityPassword("short"));
 assert.ok(validateIdentityPassword(" ".repeat(8)));
 assert.ok(validateIdentityPassword("😀".repeat(19)));
 assert.deepEqual(validateIdentitySetup({identifier:"jb-mendomo",password:"abcdefghi",confirmation:"abcdefghi"}),{ok:true,identifier:"JB-MENDOMO"});
 assert.equal(validateIdentitySetup({identifier:"JB-MENDOMO",password:"abcdefghi",confirmation:"other"}).ok,false);
 assert.equal(validateIdentitySetup({identifier:"JB-MENDOMO",password:"abcdefghi",confirmation:"abcdefghi",code:"123456"}).ok,false);
});

import {literalIdentityPattern} from "../lib/identity-query.ts";
test("identifier matching treats SQL wildcard characters literally",()=>{
 assert.equal(literalIdentityPattern("A%B_C"),"A\\%B\\_C");
 assert.equal(literalIdentityPattern("A\\B"),"A\\\\B");
});
