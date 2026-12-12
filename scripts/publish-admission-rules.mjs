// Explicit owner-operated, rules-only release. No SDK or billing changes.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const project = "tafaqquh-academy";
const number = "1030580627418";
const release = "projects/" + project + "/releases/cloud.firestore";
const rulesRoot = "https://firebaserules.googleapis.com/v1/";
const gateUrl = "https://firestore.googleapis.com/v1/projects/" + project +
  "/databases/(default)/documents/system/admissions";

function normalize(content) {
  return content.replace(/\r\n/g, "\n").trim();
}

export async function publishClosedRules({ expected, knownPrevious, apply = false, request }) {
  const gate = await request(gateUrl, { allowMissing: true });
  if (gate && gate.fields?.open?.booleanValue !== false)
    throw new Error("Admission gate must be absent or explicitly closed.");

  const active = await request(rulesRoot + release);
  const current = await request(rulesRoot + active.rulesetName);
  const files = current.source?.files;
  if (!Array.isArray(files) || files.length !== 1 || typeof files[0]?.content !== "string")
    throw new Error("Unexpected active ruleset structure; review in Firebase Console.");
  const actual = normalize(files[0].content);
  if (actual === normalize(expected)) return { status: "RULES_MATCH", ruleset: active.rulesetName };
  if (!knownPrevious.some((old) => actual === normalize(old)))
    throw new Error("Active rules differ from both previously reviewed releases. Do not overwrite unreviewed rules.");
  if (!apply) return { status: "READY_TO_PUBLISH_CLOSED", ruleset: active.rulesetName };

  const created = await request(rulesRoot + "projects/" + project + "/rulesets", {
    method: "POST",
    body: { source: { files: [{ name: "firestore.rules", content: expected }] } },
  });
  if (typeof created.name !== "string" || !created.name.startsWith("projects/" + project + "/rulesets/"))
    throw new Error("Unexpected ruleset response; release not changed.");
  const before = await request(rulesRoot + release);
  const gateBefore = await request(gateUrl, { allowMissing: true });
  if (before.rulesetName !== active.rulesetName ||
      (gateBefore && gateBefore.fields?.open?.booleanValue !== false))
    throw new Error("Rules or gate changed during preparation; release not changed.");
  await request(rulesRoot + release, {
    method: "PATCH",
    body: { release: { name: release, rulesetName: created.name }, updateMask: "rulesetName" },
  });
  const after = await request(rulesRoot + release);
  const readback = await request(rulesRoot + after.rulesetName);
  if (after.rulesetName !== created.name ||
      readback.source?.files?.length !== 1 ||
      normalize(readback.source.files[0].content) !== normalize(expected))
    throw new Error("Release readback did not match. Check Firebase Console before any launch.");
  return { status: "RULES_PUBLISHED_CLOSED", ruleset: after.rulesetName };
}

async function main(args) {
  const apply = args.includes("--apply");
  const pos = args.indexOf("--expect-sha");
  const sha = args[pos + 1];
  if (pos < 0 || !/^[a-f0-9]{40}$/.test(sha ?? "") ||
      args.some((a, i) => a !== "--apply" && a !== "--expect-sha" && i !== pos + 1))
    throw new Error("Usage: node scripts/publish-admission-rules.mjs --expect-sha <reviewed-main-sha> [--apply]");
  const git = (...argv) => execFileSync("git", argv, { encoding: "utf8", timeout: 30000 }).trim();
  if (git("rev-parse", "HEAD") !== sha ||
      git("ls-remote", "https://github.com/raqeemx/Tafaqquh-Academy.git", "refs/heads/main").split(/\s+/)[0] !== sha)
    throw new Error("Use a fresh checkout of the exact reviewed main commit.");
  const expected = git("show", sha + ":firestore.rules") + "\n";
  if (!expected.includes("system/admissions") || !expected.includes("2026-12-12.adults-v1"))
    throw new Error("Reviewed admission rules are missing.");
  const p = execFileSync("gcloud", ["projects", "describe", project, "--format=value(projectNumber)"], { encoding: "utf8", timeout: 30000 }).trim();
  if (p !== number) throw new Error("Wrong Google Cloud project.");
  const token = execFileSync("gcloud", ["auth", "print-access-token"], { encoding: "utf8", timeout: 30000 }).trim();
  if (!token) throw new Error("Google Cloud owner authentication is required.");
  const request = async (url, { method = "GET", body, allowMissing = false } = {}) => {
    const response = await fetch(url, {
      method,
      headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(30000),
    });
    if (allowMissing && response.status === 404) return null;
    if (!response.ok) throw new Error("Google API returned HTTP " + response.status + " for " + method + " " + new URL(url).pathname);
    return response.json();
  };
  const previous = await Promise.all([
    "25a2d274e7b784a38e95658a152d389f61ab3747",
    "8f43e28da6c70daafdb4edbd9e34d6aa6a791121",
  ].map(async (revision) => {
    const response = await fetch("https://raw.githubusercontent.com/raqeemx/Tafaqquh-Academy/" + revision + "/firestore.rules", {
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error("Could not read the previous reviewed rules.");
    return response.text();
  }));
  const result = await publishClosedRules({ expected, knownPrevious: previous, apply, request });
  console.log(result.status);
  console.log("ADMISSION_GATE_CLOSED");
  console.log("RULESET: " + result.ruleset);
  console.log("No billing, IAM, Auth, Storage, or enrollment-control changes were made.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Rules release failed.");
    process.exitCode = 1;
  }
}
