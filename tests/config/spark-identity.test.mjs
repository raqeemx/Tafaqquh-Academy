import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { cert } from "firebase-admin/app";
import { serviceAccountConfig, validateAdminCredentialMode } from "../../src/lib/firebase/service-account-config.mjs";
import { serviceAccount } from "../../src/lib/firebase/vercel-identity.mjs";
import { validateCloudBuild } from "../../scripts/check-staging.mjs";

const base = {
  APP_ENV: "production",
  NEXT_PUBLIC_APP_ENV: "production",
  VERCEL: "1",
  VERCEL_ENV: "production",
  VERCEL_GIT_COMMIT_REF: "main",
  APP_ORIGIN: "https://tafaqquh-academy.vercel.app",
  FIREBASE_PROJECT_ID: "tafaqquh-academy",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "tafaqquh-academy",
  FIREBASE_ADMIN_AUTH_MODE: "service-account",
  FIREBASE_ADMIN_ENABLED: "true",
  NEXT_PUBLIC_FIREBASE_AUTH_ENABLED: "true",
  NEXT_PUBLIC_FIREBASE_API_KEY: "public-test-value",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "tafaqquh-academy.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "tafaqquh-academy.firebasestorage.app",
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "1030580627418",
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:1030580627418:web:unit-test",
};
// Ephemeral test-only key, generated at runtime, not an actual Google key.
const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const fixture = {
  type: "service_account",
  project_id: "tafaqquh-academy",
  client_email: serviceAccount,
  private_key: privateKey,
  token_uri: "https://oauth2.googleapis.com/token",
};
const secret = JSON.stringify(fixture);
const env = { ...base, FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON: secret };

test("Spark credential accepts only the dedicated account; Firebase SDK constructs it offline", () => {
  const config = serviceAccountConfig(env);
  assert.deepEqual(Object.keys(config).sort(), ["clientEmail", "privateKey", "projectId"]);
  assert.equal(config.clientEmail, serviceAccount);
  assert.equal(typeof cert(config).getAccessToken, "function");
  assert.doesNotThrow(() => validateAdminCredentialMode(env));
  assert.deepEqual(validateCloudBuild(env), []);
});
for (const [name, change] of [
  ["missing secret", { FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON: "" }],
  ["malformed JSON", { FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON: "not-json" }],
  ["wrong project", { FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON: JSON.stringify({ ...fixture, project_id: "other" }) }],
  ["default/broad account", { FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON: JSON.stringify({ ...fixture, client_email: "firebase-adminsdk-other@tafaqquh-academy.iam.gserviceaccount.com" }) }],
  ["non-key value", { FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON: JSON.stringify({ ...fixture, private_key: "invalid" }) }],
  ["preview", { VERCEL_ENV: "preview" }],
  ["development", { APP_ENV: "local" }],
  ["wrong origin", { APP_ORIGIN: "https://other.example" }],
  ["unreviewed branch", { VERCEL_GIT_COMMIT_REF: "other" }],
  ["emulator", { FIREBASE_USE_EMULATORS: "true" }],
  ["credential file", { GOOGLE_APPLICATION_CREDENTIALS: "key.json" }],
  ["mixed federation configuration", { GCP_WORKLOAD_IDENTITY_POOL_ID: "vercel-academy" }],
  ["missing explicit mode", { FIREBASE_ADMIN_AUTH_MODE: "" }],
]) {
  test("Spark rejects " + name, () => {
    const changed = { ...env, ...change };
    assert.throws(() => serviceAccountConfig(changed), /^Error: firebase\/invalid-service-account-config$/);
    assert.notDeepEqual(validateCloudBuild(changed), []);
  });
}
test("the private credential must never be configured in a preview or local build, even with Admin disabled", () => {
  assert.notDeepEqual(validateCloudBuild({
    FIREBASE_ADMIN_ENABLED: "false",
    FIREBASE_ADMIN_AUTH_MODE: "service-account",
    FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON: secret,
    VERCEL: "1",
    VERCEL_ENV: "preview",
  }), []);
  assert.notDeepEqual(validateCloudBuild({ FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON: secret }), []);
});
test("there is no silent fallback from federation to a long-lived key", () => {
  assert.throws(() => validateAdminCredentialMode({
    ...env, FIREBASE_ADMIN_AUTH_MODE: "federation",
  }), /^Error: firebase\/invalid-admin-credential-mode$/);
});

test("production self-registration accepts exact version approval with both Auth and Admin", () => {
  assert.deepEqual(validateCloudBuild({
    ...env,
    NEXT_PUBLIC_PRIVACY_POLICY_APPROVED: "true",
    NEXT_PUBLIC_PRIVACY_APPROVED_VERSION: "2026-12-12.adults-v1",
  }), []);
  assert.notDeepEqual(validateCloudBuild({
    ...env,
    NEXT_PUBLIC_PRIVACY_POLICY_APPROVED: "true",
    NEXT_PUBLIC_PRIVACY_APPROVED_VERSION: "old",
  }), []);
});
