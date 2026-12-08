import "server-only";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { Firestore, getFirestore } from "firebase-admin/firestore";
import { headers } from "next/headers";
import { createFederatedAuth } from "./vercel-auth.mjs";
import { serviceAccountConfig, validateAdminCredentialMode } from "./service-account-config.mjs";

let productionServices: { auth: ReturnType<typeof getAuth>; db: Firestore } | undefined;
function getProductionServices() {
  // Validate the deployment identity and use a distinct client from local ADC.
  // Never request a token at module load or during the build.
  if (!productionServices) {
    validateAdminCredentialMode(process.env);
    if (process.env.FIREBASE_ADMIN_AUTH_MODE === "service-account") {
      const config = serviceAccountConfig(process.env);
      // The dedicated account is explicitly selected; never fall back to a default or owner credential.
      const app = getApps().find((item) => item.name === "academy-production-server") ??
        initializeApp({ projectId: config.projectId, credential: cert(config) }, "academy-production-server");
      productionServices = { auth: getAuth(app), db: getFirestore(app) };
      return productionServices;
    }
    const { credential, googleAuth } = createFederatedAuth(process.env, async () =>
      (await headers()).get("x-vercel-oidc-token"),
    );
    const app = getApps().find((item) => item.name === "academy-production-server") ??
      initializeApp({ projectId: "tafaqquh-academy", credential }, "academy-production-server");
    const db = new Firestore({ projectId: "tafaqquh-academy", auth: googleAuth, preferRest: true });
    productionServices = { auth: getAuth(app), db };
  }
  return productionServices;
}
import { validFirebaseTarget } from "./environment";
export function getAdminServices() {
  const environment = process.env.APP_ENV ?? "local";
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const emulated = process.env.FIREBASE_USE_EMULATORS === "true";
  if (
    process.env.FIREBASE_ADMIN_ENABLED !== "true" ||
    (Boolean(process.env.FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON) &&
      (environment !== "production" || process.env.VERCEL !== "1" || process.env.VERCEL_ENV !== "production")) ||
    (process.env.VERCEL === "1" && environment !== "production") ||
    !validFirebaseTarget(
      environment,
      projectId,
      emulated,
      process.env.FIREBASE_STAGING_PROJECT_ID,
    ) ||
    projectId !== process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    environment !== (process.env.NEXT_PUBLIC_APP_ENV ?? "local") ||
    emulated !== (process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS === "true") ||
    (environment === "staging" &&
      process.env.GOOGLE_CLOUD_PROJECT &&
      process.env.GOOGLE_CLOUD_PROJECT !== projectId)
  ) {
    throw new Error("firebase/admin-environment-mismatch");
  }
  const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST;
  if (
    emulated
      ? process.env.NODE_ENV === "production" ||
        authHost !== "127.0.0.1:9099" ||
        firestoreHost !== "127.0.0.1:8080"
      : Boolean(authHost || firestoreHost)
  )
    throw new Error("firebase/invalid-emulator-configuration");
  if (environment === "production") return getProductionServices();
  const app =
    getApps().find((item) => item.name === "academy-server") ??
    initializeApp(
      {
        projectId,
        ...(emulated ? {} : { credential: applicationDefault() }),
      },
      "academy-server",
    );
  return { auth: getAuth(app), db: getFirestore(app) };
}
