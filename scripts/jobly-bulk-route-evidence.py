#!/usr/bin/env python3
"""Read-only qualification of the exact pre-existing instrumented build. No Gradle."""
import argparse
import json
import pathlib
import re
import sys
import xml.etree.ElementTree as ET

parser = argparse.ArgumentParser()
parser.add_argument("--candidate", required=True)
parser.add_argument("--report-dir", required=True)
parser.add_argument("--group", choices=["integral-20", "partial-32"], required=True)
parser.add_argument("--sha", required=True)
parser.add_argument("--run-id", required=True)
parser.add_argument("--out", required=True)
parser.add_argument("--contracts", required=True)
parser.add_argument("--source-conclusion", required=True)
args = parser.parse_args()
root = pathlib.Path(args.candidate)
register = json.loads((root / "docs/design/native-route-register-20261210.json").read_text())
full = [p for p in register["pages"] if p["android"] == "COMPOSE_CODED_PENDING_QUALIFICATION"]
partial = [p for p in register["pages"] if p["android"].startswith("PARTIAL_NATIVE")]
assert (len(full),len(partial)) == (20,32), "Frozen qualification scope changed"
target = full if args.group == "integral-20" else partial
all_routes = {p["route"] for p in full + partial}
assert len(all_routes) == 52

# Route-specific admission cases from JUnit, never infer them from aggregate success.
# Test class names may include a parameter suffix depending on AndroidJUnitRunner.
results = {}
for file in pathlib.Path(args.report_dir).rglob("*.xml"):
    if not file.name.startswith("TEST-"):
        continue
    for case in ET.parse(file).getroot().iter("testcase"):
        cls, name = case.get("classname", ""), case.get("name", "")
        key = (cls, name)
        state = ("FAIL" if case.find("failure") is not None or case.find("error") is not None else
                 "SKIP" if case.find("skipped") is not None else "PASS")
        # Retain contradictory duplicates as a failure, never choose the greener result.
        if key in results and results[key] != state:
            results[key] = "CONFLICT"
        else:
            results[key] = state

def route_evidence(route):
    matching = []
    for (cls, name), status in results.items():
        if "NativeRouteAdmissionTest" not in cls or not name.startswith("admissionAndNegativeBoundary"):
            continue
        # The route is the exact JUnit parameter name, not a substring of a neighboring route.
        if name == "admissionAndNegativeBoundary[" + route + "]" or (
            name == "admissionAndNegativeBoundary" and cls.endswith("[" + route + "]")
        ):
            matching.append({"class":cls,"test":name,"result":status})
    return matching

def associated_classes(route):
    if route == "/auth/activation": return ["NativeActivationFlowTest","NativeImmersiveContractsTest"]
    if route == "/auth/recovery": return ["NativeRecoveryFlowTest","NativeImmersiveContractsTest"]
    if route in ("/partner/login","/institution/login"): return ["NativeB6ScopedLoginTest"]
    if route in ("/download","/decouvrir-jobly","/legal/privacy","/legal/terms"): return ["NativePublicPagesTest"]
    if route == "/pass/[code]": return ["NativePublicPagesTest","NativeB6CatalogTest"]
    if route.startswith("/bons-plans/mobility/partner/"): return ["NativeB6CatalogTest","NativeB6WorkspaceTest","NativeProviderRegistrationTest"]
    if route.startswith("/bons-plans/mobility"): return ["NativeB6CatalogTest","NativeB6ResidualTest"]
    if route == "/partner/referral": return ["NativePartnerReferralTest","NativeB6WorkspaceTest"]
    if route.startswith("/partner"): return ["NativeB6WorkspaceTest","NativeB6ResidualTest","NativeB6PayoutTest"]
    if route.startswith("/institution"): return ["NativeB6InstitutionActionsTest","NativeB6WorkspaceTest"]
    if route == "/events/create": return ["NativeEventCreateTest","NativeB6CatalogTest"]
    if route == "/events/[id]": return ["NativeEventRegistrationTest","NativeB6CatalogTest"]
    if route.startswith("/events/payment"): return ["NativePaymentProofTest","NativeB6ResidualTest"]
    if route == "/campus": return ["NativeB6CampusPageTest","NativeB6CatalogTest"]
    if route in ("/bons-plans","/communities","/communities/[id]","/events"): return ["NativeB6CatalogTest","NativeB6CommentsTest"]
    if route == "/": return ["NativeSignupOtpFlowTest","NativeSignupDetailsFlowTest","NativeImmersiveContractsTest"]
    if route == "/dashboard": return ["NativeTalentHomeTest","NativeTalentSnapshotTest","NativeTalentPortraitTest","NativeTalentBridgeTest"]
    if route == "/ecosystem": return ["NativeEcosystemTest"]
    if route == "/jobs": return ["NativeJobsScreenTest"]
    if route in ("/jobs/[id]","/applications/review/[id]","/career-gap","/career-gps","/career-journey","/opportunity-radar","/readiness"): return ["NativeJobDetailScreenTest"]
    if route == "/candidatures": return ["NativeApplicationCatalogTest","NativeJobDetailScreenTest"]
    if route == "/talent/cvs": return ["NativeCvImportTest","NativeCvLocalDocumentTest","NativeJobDetailScreenTest"]
    return []

rows = []
for p in target:
    route = p["route"]
    exact = route_evidence(route)
    admission = "PASS" if len(exact)==1 and exact[0]["result"]=="PASS" else "MISSING" if not exact else "FAIL_OR_CONFLICT"
    classes = associated_classes(route)
    related = [{"class":c,"test":n,"result":s} for (c,n),s in results.items() if any(c.split(".")[-1].split("[")[0]==k for k in classes)]
    related_state = "PASS" if related and all(x["result"]=="PASS" for x in related) else "MISSING" if not related else "REVIEW"
    rows.append({"route":route,"registry_status":p["android"],"admission":admission,"exact_admission_evidence":exact,"related_instrumentation":related_state,"related_test_count":len(related),"related_tests":related,"hosted_e2e":"NOT_VERIFIED","physical_ux":"NOT_VERIFIED","final_qualification":"OPEN"})
out = pathlib.Path(args.out)
out.mkdir(parents=True,exist_ok=True)
summary = {"candidate_sha":args.sha,"source_run_id":args.run_id,"source_conclusion":args.source_conclusion,"group":args.group,"total":len(rows),"admission_pass":sum(r["admission"]=="PASS" for r in rows),"related_suite_pass":sum(r["related_instrumentation"]=="PASS" for r in rows),"contract_replay":args.contracts,"final_green":0,"final_qualification":"OPEN","routes":rows}
(out/"qualification.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n")
lines = ["# "+args.group,"","Candidate: \x60"+args.sha+"\x60","Existing instrumentation run: "+args.run_id+" ("+args.source_conclusion+")","Contract replay: "+args.contracts,"","| Route | Admission | Related tests | Final |","|---|---|---|---|"] + ["| \x60"+r["route"]+"\x60 | "+r["admission"]+" | "+r["related_instrumentation"]+" ("+str(r["related_test_count"])+") | OPEN |" for r in rows]
lines += ["","Related tests are family evidence, not an independent full business/UI test of every route.","Hosted end-to-end tests and physical visual/accessibility qualification have not been verified. No status promotion."]
(out/"qualification.md").write_text("\n".join(lines)+"\n")
print("\n".join(lines))
if summary["admission_pass"]!=len(rows) or summary["related_suite_pass"]!=len(rows) or args.contracts!="success" or args.source_conclusion!="success":
    sys.exit(1)
