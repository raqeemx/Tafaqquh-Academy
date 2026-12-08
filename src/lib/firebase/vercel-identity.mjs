// Federation mode accepts no private keys, token files, or external credentials JSON.
export const project = "tafaqquh-academy";
export const projectNumber = "1030580627418";
export const issuer = "https://oidc.vercel.com/rqeems-projects";
export const audience = "https://vercel.com/rqeems-projects";
export const subject = "owner:rqeems-projects:project:tafaqquh-academy:environment:production";
export const serviceAccount = "academy-vercel-runtime@tafaqquh-academy.iam.gserviceaccount.com";
const identifier = /^[a-z][a-z0-9-]{3,31}$/;

/** @param {NodeJS.ProcessEnv} env */
export function federationConfig(env) {
  if (
    env.APP_ENV !== "production" ||
    env.VERCEL !== "1" ||
    env.VERCEL_ENV !== "production" ||
    env.FIREBASE_PROJECT_ID !== project ||
    env.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== project ||
    env.NEXT_PUBLIC_APP_ENV !== "production" ||
    env.GOOGLE_APPLICATION_CREDENTIALS
  )
    throw new Error("firebase/invalid-vercel-runtime");
  const pool = env.GCP_WORKLOAD_IDENTITY_POOL_ID ?? "";
  const provider = env.GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID ?? "";
  if (
    env.GCP_SERVICE_ACCOUNT_EMAIL !== serviceAccount ||
    !identifier.test(pool) ||
    !identifier.test(provider)
  )
    throw new Error("firebase/invalid-federation-config");
  return {
    audience: "//iam.googleapis.com/projects/" + projectNumber +
      "/locations/global/workloadIdentityPools/" + pool + "/providers/" + provider,
    tokenUrl: "https://sts.googleapis.com/v1/token",
    impersonationUrl: "https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/" +
      serviceAccount + ":generateAccessToken",
  };
}

/**
 * Fail early on mismatched/expired claims. These checks are NOT signature
 * verification; Google STS and the provider's exact attribute condition
 * authenticate the signed token before issuing any Google credential.
 * @param {string | null} token
 * @param {number} [now] Unix seconds
 */
export function checkVercelSubjectToken(token, now = Math.floor(Date.now() / 1000)) {
  try {
    if (!token || token.length > 12000 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token))
      throw new Error();
    const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    if (
      claims.iss !== issuer ||
      claims.aud !== audience ||
      claims.sub !== subject ||
      claims.owner_id !== "team_vAajUsIqGImEWiMtvVZym1Ox" ||
      claims.project_id !== "prj_RkbnLVgDPEyOGjxMtKV8uDvxPHZj" ||
      claims.environment !== "production" ||
      !Number.isInteger(claims.exp) ||
      claims.exp <= now + 30 ||
      !Number.isInteger(claims.nbf) ||
      claims.nbf > now + 30
    )
      throw new Error();
    return token;
  } catch {
    // Never include the assertion or its decoded claims in exceptions/logs.
    throw new Error("firebase/invalid-vercel-assertion");
  }
}
