import * as admin from 'firebase-admin';
import * as path from 'path';

const serviceAccountPath = path.resolve('./service-account.json');

// Set environment variable for other Google Cloud SDKs (Vertex AI, Pub/Sub, Storage)
process.env.GOOGLE_APPLICATION_CREDENTIALS = serviceAccountPath;

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
  console.log('[Firebase] Initializing Admin SDK...');
  const appConfig: admin.AppOptions = {
    credential: admin.credential.cert(serviceAccountPath),
  };
  
  if (process.env.FIREBASE_STORAGE_BUCKET) {
    appConfig.storageBucket = process.env.FIREBASE_STORAGE_BUCKET;
  }
  
  admin.initializeApp(appConfig);

  // Configure Firestore settings ONLY ONCE during initialization
  const db = admin.firestore();
  const settings: admin.firestore.Settings = {
    ignoreUndefinedProperties: true,
  };

  // Enable Firestore emulator if present
  if (process.env.NODE_ENV === 'development' && process.env.FIRESTORE_EMULATOR_HOST) {
    console.log('[Firebase] Connecting to Firestore emulator:', process.env.FIRESTORE_EMULATOR_HOST);
    settings.host = process.env.FIRESTORE_EMULATOR_HOST;
    settings.ssl = false;
  }

  db.settings(settings);
}

export const db = admin.firestore();
export const storage = admin.storage();
export const auth = admin.auth();

export default admin;
