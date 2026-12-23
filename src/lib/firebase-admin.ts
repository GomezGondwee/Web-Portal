import { cert, getApp, getApps, initializeApp, type ServiceAccount } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const ADMIN_APP_NAME = "WebPortalAdmin";

function resolveServiceAccount(): ServiceAccount | null {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (rawJson && rawJson.trim().length > 0) {
    const parsed = JSON.parse(rawJson) as ServiceAccount & {
      private_key?: string;
    };
    if (parsed.private_key) {
      parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
    }
    return parsed;
  }

  const projectId =
    process.env.FIREBASE_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (projectId && clientEmail && privateKey) {
    return {
      projectId,
      clientEmail,
      privateKey,
    };
  }

  return null;
}

export const isFirebaseAdminConfigured = Boolean(
  process.env.FIREBASE_SERVICE_ACCOUNT_KEY ||
    (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY)
);

/**
 * Returns server-side Firebase Admin Auth and Firestore instances.
 * Throws if service-account credentials are not configured in `.env.local`.
 */
export function getFirebaseAdmin() {
  const existing = getApps().find((app) => app.name === ADMIN_APP_NAME);
  if (existing) {
    return {
      app: existing,
      auth: getAuth(existing),
      db: getFirestore(existing),
    };
  }

  const serviceAccount = resolveServiceAccount();
  if (!serviceAccount) {
    throw new Error(
      "Firebase Admin SDK is not configured. Set FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, and FIREBASE_PROJECT_ID (or FIREBASE_SERVICE_ACCOUNT_KEY) in .env.local."
    );
  }

  const app =
    getApps().some((a) => a.name === ADMIN_APP_NAME)
      ? getApp(ADMIN_APP_NAME)
      : initializeApp({ credential: cert(serviceAccount) }, ADMIN_APP_NAME);

  return {
    app,
    auth: getAuth(app),
    db: getFirestore(app),
  };
}
