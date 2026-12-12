// Server/build-only configuration. The real archive ID is kept in Vercel,
// never hard-coded into this public repository.
export const driveReader = "academy-drive-reader@tafaqquh-academy.iam.gserviceaccount.com";
export const driveMetadataScope = "https://www.googleapis.com/auth/drive.metadata.readonly";
export const driveTokenLifetime = 600;

/** @param {NodeJS.ProcessEnv} env */
export function isProductionDriveContext(env) {
  return env.APP_ENV === "production" ||
    env.NEXT_PUBLIC_APP_ENV === "production" ||
    env.VERCEL === "1" ||
    env.DRIVE_AUTH_MODE === "impersonation";
}

/** @param {NodeJS.ProcessEnv} env */
export function productionDriveConfig(env) {
  // This reviewed production path is metadata-only. No OAuth, ADC, alternate
  // principal, multiple archive roots, or media access is accepted here.
  if (
    env.APP_ENV !== "production" ||
    env.NEXT_PUBLIC_APP_ENV !== "production" ||
    env.VERCEL !== "1" ||
    env.VERCEL_ENV !== "production" ||
    (env.VERCEL_GIT_COMMIT_REF && env.VERCEL_GIT_COMMIT_REF !== "main") ||
    env.APP_ORIGIN !== "https://tafaqquh-academy.vercel.app" ||
    env.FIREBASE_PROJECT_ID !== "tafaqquh-academy" ||
    env.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== "tafaqquh-academy" ||
    env.FIREBASE_ADMIN_ENABLED !== "true" ||
    env.NEXT_PUBLIC_FIREBASE_AUTH_ENABLED !== "true" ||
    env.FIREBASE_ADMIN_AUTH_MODE !== "service-account" ||
    !env.FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON ||
    env.FIREBASE_USE_EMULATORS === "true" ||
    env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS === "true" ||
    env.FIREBASE_AUTH_EMULATOR_HOST ||
    env.FIRESTORE_EMULATOR_HOST ||
    env.GOOGLE_APPLICATION_CREDENTIALS ||
    env.DRIVE_PROVIDER !== "google" ||
    env.DRIVE_AUTH_MODE !== "impersonation" ||
    env.DRIVE_ENABLED !== "true" ||
    env.DRIVE_MEDIA_ENABLED !== "false" ||
    env.DRIVE_OAUTH_CLIENT_ID ||
    env.DRIVE_OAUTH_CLIENT_SECRET ||
    env.DRIVE_OAUTH_REFRESH_TOKEN
  ) throw new Error("drive/invalid-production-metadata-config");
  const rootId = env.DRIVE_ALLOWED_ROOTS ?? "";
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(rootId))
    throw new Error("drive/invalid-production-metadata-config");
  return { rootId, targetPrincipal: driveReader, scope: driveMetadataScope, lifetime: driveTokenLifetime };
}
