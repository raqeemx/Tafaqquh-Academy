import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { productionDriveConfig, isProductionDriveContext, driveReader, driveMetadataScope } from "../../src/lib/drive/production-config.mjs";
import { createDriveMetadataClient } from "../../src/lib/drive/production-auth.mjs";
import { validateCloudBuild } from "../../scripts/check-staging.mjs";
import { serviceAccount } from "../../src/lib/firebase/vercel-identity.mjs";

const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const env = {
  APP_ENV: "production", NEXT_PUBLIC_APP_ENV: "production",
  VERCEL: "1", VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "main",
  APP_ORIGIN: "https://tafaqquh-academy.vercel.app",
  FIREBASE_PROJECT_ID: "tafaqquh-academy", NEXT_PUBLIC_FIREBASE_PROJECT_ID: "tafaqquh-academy",
  FIREBASE_ADMIN_AUTH_MODE: "service-account", FIREBASE_ADMIN_ENABLED: "true",
  NEXT_PUBLIC_FIREBASE_AUTH_ENABLED: "true",
  NEXT_PUBLIC_FIREBASE_API_KEY: "fixture", NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "tafaqquh-academy.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "tafaqquh-academy.firebasestorage.app",
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "1030580627418",
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:1030580627418:web:fixture",
  FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON: JSON.stringify({
    type: "service_account", project_id: "tafaqquh-academy", client_email: serviceAccount, private_key: privateKey,
  }),
  DRIVE_ENABLED: "true", DRIVE_MEDIA_ENABLED: "false", DRIVE_PROVIDER: "google",
  DRIVE_AUTH_MODE: "impersonation", DRIVE_ALLOWED_ROOTS: "fixture-private-root",
};
test("only the dedicated reader, metadata scope and one approved root are used", () => {
  assert.deepEqual(validateCloudBuild(env), []);
  assert.deepEqual(productionDriveConfig(env), {
    rootId: "fixture-private-root",
    targetPrincipal: driveReader,
    scope: driveMetadataScope,
    lifetime: 600,
  });
  assert.equal(driveMetadataScope, "https://www.googleapis.com/auth/drive.metadata.readonly");
  assert.equal(driveReader, "academy-drive-reader@tafaqquh-academy.iam.gserviceaccount.com");
  assert.notEqual(driveReader, serviceAccount);
  // Construction is lazy; no token generation or live request in tests.
  assert.equal(createDriveMetadataClient(env).getTargetPrincipal(), driveReader);
  assert.equal(isProductionDriveContext(env), true);
});
for (const [name, change] of [
  ["missing enabled flag", { DRIVE_ENABLED: "false" }],
  ["media", { DRIVE_MEDIA_ENABLED: "true" }],
  ["unspecified media flag", { DRIVE_MEDIA_ENABLED: undefined }],
  ["multiple roots", { DRIVE_ALLOWED_ROOTS: "one,two" }],
  ["invalid root", { DRIVE_ALLOWED_ROOTS: "../other" }],
  ["missing root", { DRIVE_ALLOWED_ROOTS: "" }],
  ["OAuth fallback", { DRIVE_AUTH_MODE: "oauth" }],
  ["ADC fallback", { DRIVE_AUTH_MODE: "adc" }],
  ["mixed OAuth secret", { DRIVE_OAUTH_REFRESH_TOKEN: "fixture" }],
  ["mock production provider", { DRIVE_PROVIDER: "mock" }],
  ["preview", { VERCEL_ENV: "preview" }],
  ["local", { APP_ENV: "local", NEXT_PUBLIC_APP_ENV: "local" }],
  ["unreviewed branch", { VERCEL_GIT_COMMIT_REF: "other" }],
  ["emulator", { FIREBASE_USE_EMULATORS: "true" }],
  ["federated source", { FIREBASE_ADMIN_AUTH_MODE: "federation" }],
  ["wrong Firebase project", { FIREBASE_PROJECT_ID: "wrong" }],
]) {
  test("production metadata rejects " + name, () => {
    const changed = { ...env, ...change };
    assert.throws(() => productionDriveConfig(changed), /drive\/invalid-production/);
    assert.throws(() => createDriveMetadataClient(changed));
    if (changed.DRIVE_ENABLED === "true")
      assert.notDeepEqual(validateCloudBuild(changed), []);
  });
}
test("invalid runtime credentials are rejected without any token request", () => {
  const changed = { ...env, FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON: "{}" };
  assert.throws(() => createDriveMetadataClient(changed), /firebase\/invalid-service-account-config/);
  assert.notDeepEqual(validateCloudBuild(changed), []);
});
test("preview cannot turn on Drive with disabled Firebase", () => {
  assert.notDeepEqual(validateCloudBuild({ VERCEL: "1", VERCEL_ENV: "preview", DRIVE_ENABLED: "true" }), []);
  assert.equal(isProductionDriveContext({ VERCEL: "1", VERCEL_ENV: "preview" }), true);
  assert.equal(isProductionDriveContext({ APP_ENV: "local", DRIVE_PROVIDER: "mock" }), false);
});
