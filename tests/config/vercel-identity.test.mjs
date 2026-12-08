import { test } from "node:test";
import assert from "node:assert/strict";
import {
  federationConfig, checkVercelSubjectToken, issuer, audience, subject, serviceAccount,
} from "../../src/lib/firebase/vercel-identity.mjs";
import { createFederatedAuth } from "../../src/lib/firebase/vercel-auth.mjs";
import { validateCloudBuild } from "../../scripts/check-staging.mjs";

const env = {
  FIREBASE_ADMIN_AUTH_MODE: "federation",
  APP_ENV: "production",
  NEXT_PUBLIC_APP_ENV: "production",
  VERCEL: "1",
  VERCEL_ENV: "production",
  FIREBASE_PROJECT_ID: "tafaqquh-academy",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "tafaqquh-academy",
  APP_ORIGIN: "https://tafaqquh-academy.vercel.app",
  GCP_WORKLOAD_IDENTITY_POOL_ID: "vercel-academy",
  GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID: "vercel-production",
  GCP_SERVICE_ACCOUNT_EMAIL: serviceAccount,
};
const web = {
  NEXT_PUBLIC_FIREBASE_AUTH_ENABLED: "true",
  NEXT_PUBLIC_FIREBASE_API_KEY: "public-test-value",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "tafaqquh-academy.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "tafaqquh-academy.firebasestorage.app",
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "1030580627418",
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:1030580627418:web:unit-test",
};
test("federation uses only fixed Google STS and dedicated account endpoints", () => {
  const config = federationConfig(env);
  assert.equal(config.audience, "//iam.googleapis.com/projects/1030580627418/locations/global/workloadIdentityPools/vercel-academy/providers/vercel-production");
  assert.equal(config.tokenUrl, "https://sts.googleapis.com/v1/token");
  assert.equal(config.impersonationUrl, "https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/" + serviceAccount + ":generateAccessToken");
});
for (const change of [
  { VERCEL_ENV: "preview" },
  { APP_ENV: "local" },
  { FIREBASE_PROJECT_ID: "wrong-project" },
  { GOOGLE_APPLICATION_CREDENTIALS: "unexpected.json" },
  { GCP_SERVICE_ACCOUNT_EMAIL: "owner@other-project.iam.gserviceaccount.com" },
  { GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID: "../other" },
  { GCP_WORKLOAD_IDENTITY_POOL_ID: "" },
]) {
  test("federation rejects " + Object.keys(change)[0], () => {
    assert.throws(() => federationConfig({ ...env, ...change }), /firebase\/invalid-/);
  });
}

const now = Math.floor(Date.now() / 1000);
function assertion(changes = {}) {
  // Intentionally unsigned fixture: only local claim checks are tested here.
  const payload = Buffer.from(JSON.stringify({
    iss: issuer,
    aud: audience,
    sub: subject,
    owner_id: "team_vAajUsIqGImEWiMtvVZym1Ox",
    project_id: "prj_RkbnLVgDPEyOGjxMtKV8uDvxPHZj",
    environment: "production",
    exp: now + 3600,
    nbf: now - 10,
    ...changes,
  })).toString("base64url");
  return "fixture." + payload + ".notasignature";
}
test("claim precheck rejects missing, malformed, wrong-project, preview or expired assertions", () => {
  assert.equal(checkVercelSubjectToken(assertion(), now), assertion());
  for (const value of [
    null, "broken", assertion({ exp: now }), assertion({ nbf: now + 300 }),
    assertion({ aud: "https://vercel.com/other" }),
    assertion({ environment: "preview" }), assertion({ project_id: "prj_other" }),
    assertion({ owner_id: "team_other" }), assertion({ iss: "https://other.example" }),
    assertion({ sub: "owner:other:project:other:environment:production" }),
  ])
    assert.throws(() => checkVercelSubjectToken(value, now), /^Error: firebase\/invalid-vercel-assertion$/);
});
test("Google SDK can construct a renewable credential lazily and reads a fresh subject on demand", async () => {
  let calls = 0;
  const { googleAuth } = createFederatedAuth(env, async () => {
    calls++;
    return assertion({ exp: now + 3600 + calls });
  });
  assert.equal(calls, 0);
  const client = await googleAuth.getClient();
  assert.equal(calls, 0);
  assert.equal(await client.retrieveSubjectToken(), assertion({ exp: now + 3601 }));
  assert.equal(await client.retrieveSubjectToken(), assertion({ exp: now + 3602 }));
});
test("Admin activation requires the selected federation configuration and registration requires Admin", () => {
  assert.deepEqual(validateCloudBuild({ ...env, ...web, FIREBASE_ADMIN_ENABLED: "true" }), []);
  assert.notDeepEqual(validateCloudBuild({ ...env, ...web, FIREBASE_ADMIN_ENABLED: "true", GCP_SERVICE_ACCOUNT_EMAIL: "" }), []);
  assert.notDeepEqual(validateCloudBuild({ ...env, ...web, FIREBASE_ADMIN_ENABLED: "false", NEXT_PUBLIC_PRIVACY_POLICY_APPROVED: "true", NEXT_PUBLIC_PRIVACY_CONTROLLER: "test", NEXT_PUBLIC_PRIVACY_CONTACT: "test", NEXT_PUBLIC_PRIVACY_RETENTION: "test" }), []);
});
