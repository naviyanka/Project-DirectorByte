import { db } from '@/lib/firebase/admin';
import { Project, Scene, KeyframeJob, VideoJob, QualityReview, PubSubJob } from './schemas';
import { DocumentReference, FieldValue, Timestamp } from 'firebase-admin/firestore';

/**
 * Helper to convert Firestore document data to a typed object with Dates
 */
function mapDocToType<T>(doc: any): T {
  const data = doc.data();
  if (!data) return { id: doc.id } as T;
  const result = { ...data, id: doc.id };

  // Convert Timestamps to Dates
  Object.keys(result).forEach((key) => {
    if (result[key] instanceof Timestamp) {
      result[key] = result[key].toDate();
    }
  });

  return result as T;
}

// ============================================================================
// PROJECT QUERIES
// ============================================================================

/**
 * Create a new project
 */
export async function createProject(project: Omit<Project, 'id'>): Promise<string> {
  const docRef = await db.collection('projects').add({
    ...project,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  return docRef.id;
}

/**
 * Get a project by ID
 */
export async function getProject(projectId: string): Promise<Project | null> {
  const doc = await db.collection('projects').doc(projectId).get();
  if (!doc.exists) return null;
  return mapDocToType<Project>(doc);
}

/**
 * List all projects for a user
 */
export async function listProjectsByUser(userId: string): Promise<Project[]> {
  try {
    const snapshot = await db
      .collection('projects')
      .where('userId', '==', userId)
      .get();

    return snapshot.docs.map((doc) => mapDocToType<Project>(doc));
  } catch (error: any) {
    console.error('[DB] Error in listProjectsByUser:', error.message);
    throw error;
  }
}

/**
 * Update a project
 */
export async function updateProject(projectId: string, updates: Partial<Project>): Promise<void> {
  await db
    .collection('projects')
    .doc(projectId)
    .update({
      ...updates,
      updatedAt: new Date(),
    });
}

/**
 * Delete a project and all its scenes
 */
export async function deleteProject(projectId: string): Promise<void> {
  const batch = db.batch();

  // Delete all scenes
  const scenesSnapshot = await db.collection(`projects/${projectId}/scenes`).get();
  scenesSnapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });

  // Delete project
  batch.delete(db.collection('projects').doc(projectId));
  await batch.commit();
}

// ============================================================================
// SCENE QUERIES
// ============================================================================

/**
 * Create a new scene for a project
 */
export async function createScene(projectId: string, scene: Omit<Scene, 'sceneIndex'>): Promise<string> {
  const docRef = await db.collection(`projects/${projectId}/scenes`).add(scene);
  return docRef.id;
}

/**
 * Get a scene by ID
 */
export async function getScene(projectId: string, sceneId: string): Promise<Scene | null> {
  const doc = await db.collection(`projects/${projectId}/scenes`).doc(sceneId).get();
  if (!doc.exists) return null;
  return mapDocToType<Scene>(doc);
}

/**
 * List all scenes for a project, ordered by scene index
 */
export async function listScenesByProject(projectId: string): Promise<Scene[]> {
  const snapshot = await db
    .collection(`projects/${projectId}/scenes`)
    .orderBy('sceneIndex', 'asc')
    .get();

  return snapshot.docs.map((doc) => mapDocToType<Scene>(doc));
}

/**
 * Update a scene
 */
export async function updateScene(
  projectId: string,
  sceneId: string,
  updates: Partial<Scene>
): Promise<void> {
  await db.collection(`projects/${projectId}/scenes`).doc(sceneId).update(updates);
}

/**
 * Batch update multiple scenes
 */
export async function batchUpdateScenes(
  projectId: string,
  updates: { sceneId: string; data: Partial<Scene> }[]
): Promise<void> {
  const batch = db.batch();

  updates.forEach(({ sceneId, data }) => {
    batch.update(db.collection(`projects/${projectId}/scenes`).doc(sceneId), data);
  });

  await batch.commit();
}

/**
 * Delete all scenes for a project
 */
export async function deleteScenesByProject(projectId: string): Promise<void> {
  const snapshot = await db.collection(`projects/${projectId}/scenes`).get();
  const batch = db.batch();

  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });

  await batch.commit();
}

// ============================================================================
// KEYFRAME JOB QUERIES
// ============================================================================

/**
 * Create a new keyframe job
 */
export async function createKeyframeJob(job: Omit<KeyframeJob, 'id'>): Promise<string> {
  const docRef = await db.collection('keyframe_jobs').add(job);
  return docRef.id;
}

/**
 * Get keyframe job by project
 */
export async function getKeyframeJobsByProject(projectId: string): Promise<KeyframeJob[]> {
  const snapshot = await db
    .collection('keyframe_jobs')
    .where('projectId', '==', projectId)
    .get();

  return snapshot.docs.map((doc) => mapDocToType<KeyframeJob>(doc));
}

/**
 * Update keyframe job status
 */
export async function updateKeyframeJob(jobId: string, updates: Partial<KeyframeJob>): Promise<void> {
  await db.collection('keyframe_jobs').doc(jobId).update(updates);
}

// ============================================================================
// VIDEO JOB QUERIES
// ============================================================================

/**
 * Create a new video job
 */
export async function createVideoJob(job: Omit<VideoJob, 'id'>): Promise<string> {
  const docRef = await db.collection('video_jobs').add(job);
  return docRef.id;
}

/**
 * Get video job by project
 */
export async function getVideoJobsByProject(projectId: string): Promise<VideoJob[]> {
  const snapshot = await db
    .collection('video_jobs')
    .where('projectId', '==', projectId)
    .get();

  return snapshot.docs.map((doc) => mapDocToType<VideoJob>(doc));
}

/**
 * Get video job by scene
 */
export async function getVideoJobByScene(projectId: string, sceneId: string): Promise<VideoJob | null> {
  const snapshot = await db
    .collection('video_jobs')
    .where('projectId', '==', projectId)
    .where('sceneId', '==', sceneId)
    .limit(1)
    .get();

  if (snapshot.empty) return null;
  const doc = snapshot.docs[0];
  return mapDocToType<VideoJob>(doc);
}

/**
 * Update video job status
 */
export async function updateVideoJob(jobId: string, updates: Partial<VideoJob>): Promise<void> {
  await db.collection('video_jobs').doc(jobId).update(updates);
}

// ============================================================================
// QUALITY REVIEW QUERIES
// ============================================================================

/**
 * Create a quality review
 */
export async function createQualityReview(review: Omit<QualityReview, 'id'>): Promise<string> {
  const docRef = await db.collection('quality_reviews').add(review);
  return docRef.id;
}

/**
 * Get quality review for a scene
 */
export async function getQualityReview(projectId: string, sceneId: string): Promise<QualityReview | null> {
  const snapshot = await db
    .collection('quality_reviews')
    .where('projectId', '==', projectId)
    .where('sceneId', '==', sceneId)
    .limit(1)
    .get();

  if (snapshot.empty) return null;
  const doc = snapshot.docs[0];
  return mapDocToType<QualityReview>(doc);
}

/**
 * Get all quality reviews for a project
 */
export async function getQualityReviewsByProject(projectId: string): Promise<QualityReview[]> {
  const snapshot = await db
    .collection('quality_reviews')
    .where('projectId', '==', projectId)
    .get();

  return snapshot.docs.map((doc) => mapDocToType<QualityReview>(doc));
}

/**
 * Update quality review
 */
export async function updateQualityReview(
  reviewId: string,
  updates: Partial<QualityReview>
): Promise<void> {
  await db.collection('quality_reviews').doc(reviewId).update(updates);
}
