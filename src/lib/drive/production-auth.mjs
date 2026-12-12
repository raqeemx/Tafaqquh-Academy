// Server-only dependency of auth.ts. The test suite constructs the SDK
// credential offline. Do not import this module from a client component.
import { JWT, Impersonated } from "google-auth-library";
import { serviceAccountConfig } from "../firebase/service-account-config.mjs";
import { productionDriveConfig } from "./production-config.mjs";

/** @param {NodeJS.ProcessEnv} env */
export function createDriveMetadataClient(env) {
  const config = productionDriveConfig(env);
  const source = serviceAccountConfig(env);
  // Authenticate the existing, validated Vercel runtime identity only to
  // IAM Credentials. It must have getAccessToken on the dedicated reader.
  // Do not use Firebase's existing access token as a Drive bearer token.
  const sourceClient = new JWT({
    email: source.clientEmail,
    key: source.privateKey,
    scopes: ["https://www.googleapis.com/auth/cloud-platform"],
    transporterOptions: { timeout: 25000, retry: false },
  });
  return new Impersonated({
    sourceClient,
    targetPrincipal: config.targetPrincipal,
    targetScopes: [config.scope],
    delegates: [],
    lifetime: config.lifetime,
    eagerRefreshThresholdMillis: 60000,
    transporterOptions: { timeout: 25000, retry: false },
  });
}
