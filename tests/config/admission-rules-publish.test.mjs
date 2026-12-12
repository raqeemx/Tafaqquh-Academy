import { test } from "node:test";
import assert from "node:assert/strict";
import { publishClosedRules } from "../../scripts/publish-admission-rules.mjs";

function fixture({ open = false, source = "old", race = false } = {}) {
  let active = "projects/tafaqquh-academy/rulesets/old";
  let gateReads = 0;
  const calls = [];
  const request = async (url, options = {}) => {
    calls.push([url, options.method || "GET"]);
    if (url.includes("/documents/system/admissions")) {
      gateReads++;
      return { fields: { open: { booleanValue: open || (race && gateReads > 1) } } };
    }
    if (url.endsWith("/rulesets") && options.method === "POST") {
      return { name: "projects/tafaqquh-academy/rulesets/new" };
    }
    if (url.endsWith("/releases/cloud.firestore")) {
      if (options.method === "PATCH") active = options.body.release.rulesetName;
      return { rulesetName: active };
    }
    if (url.endsWith("/rulesets/old"))
      return { source: { files: [{ content: source }] } };
    if (url.endsWith("/rulesets/new"))
      return { source: { files: [{ content: "new" }] } };
    throw new Error("Unexpected URL");
  };
  return { request, calls };
}
test("owner rules release is read-only by default", async () => {
  const f = fixture();
  const result = await publishClosedRules({ expected: "new", knownPrevious: ["old"], request: f.request });
  assert.equal(result.status, "READY_TO_PUBLISH_CLOSED");
  assert.ok(f.calls.every(([, method]) => method === "GET"));
});
test("only explicit apply releases the reviewed rules, with readback", async () => {
  const f = fixture();
  const result = await publishClosedRules({ expected: "new", knownPrevious: ["old"], apply: true, request: f.request });
  assert.equal(result.status, "RULES_PUBLISHED_CLOSED");
  assert.equal(f.calls.filter(([, method]) => method === "POST").length, 1);
  assert.equal(f.calls.filter(([, method]) => method === "PATCH").length, 1);
});
test("open gate, unknown current rules or gate race block release", async () => {
  for (const options of [{ open: true }, { source: "unknown" }, { race: true }]) {
    const f = fixture(options);
    await assert.rejects(publishClosedRules({ expected: "new", knownPrevious: ["old"], apply: true, request: f.request }));
    assert.equal(f.calls.filter(([, method]) => method === "PATCH").length, 0);
  }
});
