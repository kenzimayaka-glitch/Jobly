import test from "node:test";
import assert from "node:assert/strict";
import { getEventPricing, validateEventMedia } from "../lib/events.ts";
import { EVENT_MANUAL_PAYMENT_METHODS, isEventManualPaymentMethod } from "../lib/eventManualPayments.ts";
import { inspectEventMedia, readMp4DurationSeconds } from "../lib/eventMedia.ts";

test("Event Core pricing matches all published duration tiers", () => {
  assert.deepEqual(getEventPricing(1), { durationDays: 1, pricePerDay: 2000, total: 2000 });
  assert.equal(getEventPricing(9).total, 18000);
  assert.equal(getEventPricing(10).pricePerDay, 1500);
  assert.equal(getEventPricing(29).total, 43500);
  assert.equal(getEventPricing(30).pricePerDay, 1000);
  assert.equal(getEventPricing(59).total, 59000);
  assert.equal(getEventPricing(60).pricePerDay, 800);
  assert.equal(getEventPricing(90).total, 72000);
  assert.equal(getEventPricing(180).durationDays, 90);
  assert.equal(getEventPricing(Number.NaN).durationDays, 1);
});

test("Event media metadata rejects invalid sizes and video durations", () => {
  assert.equal(validateEventMedia({ mediaType: "IMAGE", mediaSizeBytes: 1 }).ok, true);
  assert.equal(validateEventMedia({ mediaType: "IMAGE", mediaSizeBytes: 10 * 1024 * 1024 + 1 }).ok, false);
  assert.equal(validateEventMedia({ mediaType: "VIDEO", mediaSizeBytes: 100, mediaDurationSeconds: 30 }).ok, true);
  assert.equal(validateEventMedia({ mediaType: "VIDEO", mediaSizeBytes: 100, mediaDurationSeconds: 31 }).ok, false);
  assert.equal(validateEventMedia({ mediaType: "VIDEO", mediaSizeBytes: 100, mediaDurationSeconds: Number.NaN }).ok, false);
  assert.equal(validateEventMedia({ mediaType: "UNKNOWN", mediaSizeBytes: 100 }).ok, false);
});

test("Event upload rejects spoofed MIME signatures and mismatched types", () => {
  const png = new Uint8Array([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);
  assert.equal(inspectEventMedia(png, "image/png").ok, true);
  assert.equal(inspectEventMedia(png, "image/jpeg").ok, false);
  assert.equal(inspectEventMedia(new Uint8Array([1,2,3]), "image/png").ok, false);
});

test("Event payment accepts only manual bank and mobile-money channels", () => {
  assert.deepEqual(EVENT_MANUAL_PAYMENT_METHODS, ["MTN_MOMO","ORANGE_MONEY","BANK_TRANSFER","OTHER"]);
  assert.equal(isEventManualPaymentMethod("MTN_MOMO"), true);
  assert.equal(isEventManualPaymentMethod("ORANGE_MONEY"), true);
  assert.equal(isEventManualPaymentMethod("BANK_TRANSFER"), true);
  assert.equal(isEventManualPaymentMethod("ICLAN"), false);
  assert.equal(isEventManualPaymentMethod("MOCK"), false);
  assert.equal(isEventManualPaymentMethod(null), false);
});


test("B6: public Event list, detail and ecosystem require a current published campaign", async () => {
  const {readFileSync}=await import("node:fs");
  for(const path of ["../app/api/events/route.ts","../app/api/events/[id]/route.ts","../app/api/events/[id]/ecosystem/route.ts"]){
    const source=readFileSync(new URL(path,import.meta.url),"utf8");
    assert.match(source,/\.eq\("status",\s*"PUBLISHED"\)/);
    assert.match(source,/\.lte\("campaignStartAt",/);
    assert.match(source,/\.gt\("campaignEndAt",/);
  }
});
test("B6: publication consent must be explicit before insert; missing estimate is not a failed publication", async()=>{
  const {readFileSync}=await import("node:fs");
  const api=readFileSync(new URL("../app/api/events/route.ts",import.meta.url),"utf8");
  const guard=api.indexOf('body.rightsAccepted!==true||body.safetyAccepted!==true');
  assert.ok(guard>=0 && guard<api.indexOf('sb.from("Event").insert'));
  const ui=readFileSync(new URL("../app/events/create/page.tsx",import.meta.url),"utf8");
  assert.ok(ui.includes('j.audienceEstimate&&typeof j.audienceEstimate.people==="number"'));
  assert.ok(ui.includes("Événement publié. Estimation de portée indisponible."));
});
test("B6: Event detail isolates route changes and rejects mismatched response IDs", async()=>{
  const {readFileSync}=await import("node:fs");
  const ui=readFileSync(new URL("../app/events/[id]/page.tsx",import.meta.url),"utf8");
  for(const term of ["key={p.id}","encodeURIComponent(id)","new AbortController()","body.event.id!==id","data.eventId===id","controller.abort()","if(!a.ok)"])assert.ok(ui.includes(term),term);
});
