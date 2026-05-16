'use server';

import { listScenesByProject, updateProject, updateScene, getScene } from '@/lib/db/queries';
import { batchKeyframeGenerationFlow, keyframeGenerationFlow } from '@/lib/genkit/imagen-flow';

/**
 * Generate keyframes for all scenes in a project (Legacy/Batch)
 */
export async function generateKeyframesAction(
  projectId: string
): Promise<{ success: boolean; completedCount?: number; failedCount?: number; error?: string }> {
  try {
    console.log(`[v0] Starting keyframe generation for project: ${projectId}`);
    const scenes = await listScenesByProject(projectId);
    const pendingScenes = scenes.filter((scene) => !scene.keyframeUrl);

    if (pendingScenes.length === 0) return { success: true, completedCount: 0, failedCount: 0 };

    const result = await batchKeyframeGenerationFlow({
      projectId,
      scenes: pendingScenes.map((scene) => ({
        sceneId: scene.id!, 
        title: scene.title,
        description: scene.description,
        cinematography: scene.cinematography,
        emotions: scene.emotions,
      })),
    });

    if (result.success) {
      await updateProject(projectId, {
        status: 'keyframes-generated' as const,
        completedScenes: result.completedCount,
      });
    }

    return result;
  } catch (error) {
    console.error('[v0] Error generating keyframes:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed to generate keyframes' };
  }
}

/**
 * Generate a single keyframe (Progressive)
 */
export async function generateSingleKeyframeAction(
  projectId: string,
  sceneId: string
): Promise<{ success: boolean; imageUrl?: string; error?: string }> {
  try {
    // Mark as generating
    await updateScene(projectId, sceneId, { 
      keyframeStatus: 'generating',
      keyframeError: undefined 
    });

    const scene = await getScene(projectId, sceneId);
    if (!scene) throw new Error('Scene not found');

    const result = await keyframeGenerationFlow({
      projectId,
      sceneId,
      scene: {
        title: scene.title,
        description: scene.description,
        cinematography: scene.cinematography,
        emotions: scene.emotions,
      },
    });

    return result;
  } catch (error) {
    console.error(`[v0] Error generating keyframe for scene ${sceneId}:`, error);
    await updateScene(projectId, sceneId, { 
      keyframeStatus: 'failed',
      keyframeError: error instanceof Error ? error.message : 'Unknown error'
    });
    return { success: false, error: error instanceof Error ? error.message : 'Failed to generate keyframe' };
  }
}

/**
 * Mark scenes as generating keyframes
 */
export async function markScenesAsGeneratingKeyframesAction(
  projectId: string,
  sceneIds: string[]
): Promise<{ success: boolean }> {
  try {
    for (const sceneId of sceneIds) {
      await updateScene(projectId, sceneId, { 
        keyframeStatus: 'generating',
        keyframeError: undefined 
      });
    }
    return { success: true };
  } catch (error) {
    console.error('[v0] Error marking scenes:', error);
    return { success: false };
  }
}
