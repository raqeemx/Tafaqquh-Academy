import { GoogleAuth, IdentityPoolClient } from "google-auth-library";
import { checkVercelSubjectToken, federationConfig, project } from "./vercel-identity.mjs";

const scopes = [
  "https://www.googleapis.com/auth/cloud-platform",
  "https://www.googleapis.com/auth/identitytoolkit",
];

/**
 * Both SDKs use the same renewable Google identity, never an IAM owner account.
 * Token acquisition is deferred until an authenticated runtime request needs it.
 * @param {NodeJS.ProcessEnv} env
 * @param {() => Promise<string | null>} readToken
 */
export function createFederatedAuth(env, readToken) {
  const config = federationConfig(env);
  const identity = new IdentityPoolClient({
    type: "external_account",
    audience: config.audience,
    subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
    token_url: config.tokenUrl,
    service_account_impersonation_url: config.impersonationUrl,
    scopes,
    subject_token_supplier: {
      getSubjectToken: async () => checkVercelSubjectToken(await readToken()),
    },
  });
  const googleAuth = new GoogleAuth({
    authClient: identity,
    projectId: project,
    scopes,
  });
  return {
    googleAuth,
    // Firebase Auth accepts a Credential adapter. Firestore is constructed
    // separately with GoogleAuth because getFirestore(app) only supports ADC
    // or service-account certificates, not arbitrary Credential adapters.
    credential: {
      async getAccessToken() {
        try {
          const { token } = await identity.getAccessToken();
          const expiresIn = Math.floor(
            ((identity.credentials.expiry_date ?? 0) - Date.now()) / 1000,
          );
          if (!token || expiresIn <= 0) throw new Error();
          return { access_token: token, expires_in: expiresIn };
        } catch {
          throw new Error("firebase/federated-access-unavailable");
        }
      },
    },
  };
}
