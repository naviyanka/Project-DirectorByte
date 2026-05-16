import { Storage } from '@google-cloud/storage';
import * as fs from 'fs';
import * as path from 'path';

const project = process.env.GOOGLE_CLOUD_PROJECT;

if (!project) {
  throw new Error('GOOGLE_CLOUD_PROJECT environment variable is not set');
}

const serviceAccountPath = path.resolve('./service-account.json');

// Initialize Cloud Storage client
export const storage = new Storage({
  projectId: project,
  keyFilename: serviceAccountPath,
});

const DEFAULT_BUCKET = process.env.FIREBASE_STORAGE_BUCKET || `${project}.appspot.com`;

export const BUCKETS = {
  KEYFRAMES: process.env.GCS_KEYFRAMES_BUCKET || DEFAULT_BUCKET,
  VIDEOS: process.env.GCS_VIDEOS_BUCKET || DEFAULT_BUCKET,
  OUTPUT: process.env.GCS_OUTPUT_BUCKET || 'directorbyte-dev-output',
} as const;

/**
 * Upload a file to a GCS bucket
 */
export async function uploadFile(
  bucketName: string,
  content: string | Buffer,
  destination: string
): Promise<string> {
  const bucket = storage.bucket(bucketName);
  const file = bucket.file(destination);

  // Check if file is a Buffer or a file path
  if (Buffer.isBuffer(content)) {
    await file.save(content);
  } else if (typeof content === 'string') {
    // If it's a string, it could be a file path or direct text content
    // For our use cases (keyframes/videos), it's usually a file path if it's a string
    if (fs.existsSync(content)) {
      const fileContent = fs.readFileSync(content);
      await file.save(fileContent);
    } else {
      // Treat as direct string content (e.g., text file)
      await file.save(content);
    }
  }

  // Make the file public so it can be accessed via URL
  try {
    await file.makePublic();
  } catch (error: any) {
    // If uniform bucket-level access is enabled, we cannot update ACLs.
    // This is expected and we should just proceed.
    if (error.message?.includes('uniform bucket-level access')) {
      console.log(`[Storage] Skipping makePublic() for ${destination} due to uniform bucket-level access settings.`);
    } else {
      console.warn(`[Storage] Could not make file public:`, error);
    }
  }

  // Return the GCS URL
  const publicUrl = `https://storage.googleapis.com/${bucketName}/${destination}`;
  return publicUrl;
}

/**
 * Download a file from GCS
 */
export async function downloadFile(bucketName: string, fileName: string): Promise<Buffer> {
  const bucket = storage.bucket(bucketName);
  const file = bucket.file(fileName);
  const contents = await file.download();
  return contents[0];
}

/**
 * Delete a file from GCS
 */
export async function deleteFile(bucketName: string, fileName: string): Promise<void> {
  const bucket = storage.bucket(bucketName);
  await bucket.file(fileName).delete();
}

/**
 * List files in a bucket with optional prefix
 */
export async function listFiles(bucketName: string, prefix?: string): Promise<string[]> {
  const bucket = storage.bucket(bucketName);
  const [files] = await bucket.getFiles({ prefix });
  return files.map((f) => f.name);
}

/**
 * Get file metadata
 */
export async function getFileMetadata(bucketName: string, fileName: string) {
  const bucket = storage.bucket(bucketName);
  const file = bucket.file(fileName);
  const [metadata] = await file.getMetadata();
  return metadata;
}
