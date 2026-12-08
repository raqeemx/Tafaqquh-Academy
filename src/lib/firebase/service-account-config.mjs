import { createPrivateKey } from "node:crypto";
import { project, serviceAccount, federationConfig } from "./vercel-identity.mjs";

// Server-only or build-time validation. Never export these credentials to the
// client or include parsed values/SDK errors in logs or responses.
/** @param {NodeJS.ProcessEnv} env */
export function serviceAccountConfig(env) {
  try {
    if (
      env.FIREBASE_ADMIN_AUTH_MODE !== "service-account" ||
      env.APP_ENV !== "production" ||
      env.NEXT_PUBLIC_APP_ENV !== "production" ||
      env.VERCEL !== "1" ||
      env.VERCEL_ENV !== "production" ||
      (env.VERCEL_GIT_COMMIT_REF && env.VERCEL_GIT_COMMIT_REF !== "main") ||
      env.APP_ORIGIN !== "https://tafaqquh-academy.vercel.app" ||
      env.FIREBASE_PROJECT_ID !== project ||
      env.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== project ||
      env.GOOGLE_APPLICATION_CREDENTIALS ||
      env.FIREBASE_USE_EMULATORS === "true" ||
      env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS === "true" ||
      env.FIREBASE_AUTH_EMULATOR_HOST ||
      env.FIRESTORE_EMULATOR_HOST ||
      env.GCP_WORKLOAD_IDENTITY_POOL_ID ||
      env.GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID ||
      env.GCP_SERVICE_ACCOUNT_EMAIL
    )
      throw new Error();

    const raw = env.FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON;
    if (!raw || raw.length > 16384) throw new Error();
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      parsed.type !== "service_account" ||
      parsed.project_id !== project ||
      parsed.client_email !== serviceAccount ||
      typeof parsed.private_key !== "string" ||
      !parsed.private_key.startsWith("-----BEGIN PRIVATE KEY-----\n")
    )
      throw new Error();
    const key = createPrivateKey(parsed.private_key);
    if (
      key.asymmetricKeyType !== "rsa" ||
      (key.asymmetricKeyDetails?.modulusLength ?? 0) < 2048
    )
      throw new Error();
    // Pass only the fields expected by Firebase cert(); never trust arbitrary
    // credential endpoints or other configuration from an uploaded JSON.
    return {
      projectId: project,
      clientEmail: serviceAccount,
      privateKey: parsed.private_key,
    };
  } catch {
    throw new Error("firebase/invalid-service-account-config");
  }
}

/** @param {NodeJS.ProcessEnv} env */
export function validateAdminCredentialMode(env) {
  if (env.FIREBASE_ADMIN_AUTH_MODE === "service-account") {
    serviceAccountConfig(env);
    return;
  }
  if (
    env.FIREBASE_ADMIN_AUTH_MODE === "federation" &&
    !env.FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON
  ) {
    federationConfig(env);
    return;
  }
  throw new Error("firebase/invalid-admin-credential-mode");
}
