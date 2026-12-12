import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PRIVACY_VERSION, isAdmissionsOpen, consentWithdrawn, hasCurrentConsent } from "../../src/lib/privacy/policy.ts";
test("client, server, build and Firestore share the same privacy version", () => {
  const rules = readFileSync("firestore.rules", "utf8");
  const buildGuard = readFileSync("scripts/check-staging.mjs", "utf8");
  assert.ok(rules.includes("'" + PRIVACY_VERSION + "'"));
  assert.ok(buildGuard.includes('"' + PRIVACY_VERSION + '"'));
  assert.equal(isAdmissionsOpen(undefined), false);
  assert.equal(isAdmissionsOpen({ open: true, policyVersion: "old" }), false);
  assert.equal(isAdmissionsOpen({ open: false, policyVersion: PRIVACY_VERSION }), false);
  assert.equal(isAdmissionsOpen({ open: true, policyVersion: PRIVACY_VERSION }), true);
});
test("consent cannot be inferred from an older version, a withdrawal or a missing transfer consent", () => {
  const valid = { consentVersion: PRIVACY_VERSION, transferConsented: true };
  assert.equal(hasCurrentConsent(valid), true);
  for (const data of [undefined, { consentVersion: PRIVACY_VERSION }, { ...valid, transferConsented: false },
    { ...valid, consentVersion: "old" }, { ...valid, consentWithdrawnAt: null }]) {
    assert.equal(hasCurrentConsent(data), false);
  }
  assert.equal(consentWithdrawn(valid), false);
  assert.equal(consentWithdrawn({ ...valid, consentWithdrawnAt: null }), true);
});
