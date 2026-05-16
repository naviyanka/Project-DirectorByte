'use server';

import { listScenesByProject, updateProject, updateScene, getScene, getProject } from '@/lib/db/queries';
import { revalidatePath } from 'next/cache';
import { storage, BUCKETS } from '@/lib/gcp/storage';
import { videoGenerationFlow } from '@/lib/genkit/veo-flow';
import { keyframeGenerationFlow } from '@/lib/genkit/imagen-flow';
import { generateNarrationScript } from '@/lib/genkit/narration-agent';
import { generateVoiceover } from '@/lib/gcp/text-to-speech';
import { createStitchJob } from '@/lib/gcp/transcoder';
import { GoogleAuth } from 'google-auth-library';
import * as path from 'path';

/**
 * High-speed production pipeline: Generates keyframes then videos in parallel
 */
export async function generateEverythingAction(
  projectId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log(`[v0] Starting High-Speed Production for project: ${projectId}`);
    const project = await getProject(projectId);
    const scenes = await listScenesByProject(projectId);
    if (scenes.length === 0 || !project) return { success: false, error: 'No scenes found' };

    // Step 1: Sequential Keyframe Generation (for continuity and rate-limit safety)
    const missingKeyframes = scenes.filter(s => !s.keyframeUrl);
    if (missingKeyframes.length > 0) {
      console.log(`[v0] Phase 1: Generating ${missingKeyframes.length} keyframes sequentially for continuity...`);
      
      let previousSceneDescription = '';
      // We process ALL scenes to maintain the chain, even if some have keyframes
      for (const scene of scenes) {
        if (!scene.keyframeUrl) {
          try {
            const result = await keyframeGenerationFlow({
              projectId,
              sceneId: scene.id!,
              scene: {
                title: scene.title,
                description: scene.description,
                cinematography: scene.cinematography,
                emotions: scene.emotions || [],
                visualContext: scene.visualContext,
                continuityNotes: scene.continuityNotes,
              },
              visualStyleGuide: project.visualStyleGuide,
              previousSceneDescription: previousSceneDescription, // Text-based anchor
            });
            previousSceneDescription = scene.description;
          } catch (e) {
            console.error(`[v0] Keyframe failed for scene ${scene.id}:`, e);
          }
        } else {
          previousSceneDescription = scene.description;
        }
      }
    }

    // Step 2: Refresh scenes
    const updatedScenes = await listScenesByProject(projectId);

    // Step 3: Sequential Video Generation (to avoid 429s)
    const missingVideos = updatedScenes.filter(s => !s.videoUrl);
    if (missingVideos.length > 0) {
      console.log(`[v0] Phase 2: Generating ${missingVideos.length} videos sequentially...`);
      
      for (const scene of missingVideos) {
        try {
          await generateSingleVideoAction(projectId, scene.id!);
        } catch (e) {
          console.error(`[v0] Video failed for scene ${scene.id}:`, e);
        }
      }
    }

    await updateProject(projectId, {
      status: 'videos-generated' as const,
    });

    return { success: true };
  } catch (error) {
    console.error('[v0] High-speed production failed:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Failed production' };
  }
}

/**
 * Legacy: Alias for backward compatibility
 */
export const generateVideosAction = generateEverythingAction;

/**
 * Generate a video for a single scene (Progressive)
 */
export async function generateSingleVideoAction(
  projectId: string,
  sceneId: string
): Promise<{ success: boolean; videoUrl?: string; error?: string }> {
  try {
    console.log(`[v0] Generating video for scene: ${sceneId}`);
    
    // Mark as generating
    await updateScene(projectId, sceneId, { 
      videoStatus: 'generating',
      videoError: undefined 
    });

    const project = await getProject(projectId);
    const scene = await getScene(projectId, sceneId);
    if (!scene || !project) throw new Error('Scene or Project not found');

    const result = await videoGenerationFlow({
      projectId,
      sceneId,
      scene: {
        title: scene.title,
        description: scene.description,
        cinematography: scene.cinematography,
        emotions: scene.emotions || [],
        duration: scene.duration || 5,
        continuityNotes: scene.continuityNotes,
      },
      keyframeUrl: scene.keyframeUrl,
    });

    return result;
  } catch (error) {
    console.error(`[v0] Error generating video for scene ${sceneId}:`, error);
    await updateScene(projectId, sceneId, { 
      videoStatus: 'failed',
      videoError: error instanceof Error ? error.message : 'Unknown error'
    });
    return { success: false, error: error instanceof Error ? error.message : 'Failed to generate video' };
  }
}

/**
 * Generate keyframes for all scenes in a project
 */
export async function generateAllKeyframesAction(projectId: string) {
  try {
    const project = await getProject(projectId);
    const scenes = await listScenesByProject(projectId);
    if (!scenes.length || !project) throw new Error('Project or Scenes not found');

    console.log(`[v0] Starting batch keyframe generation for project: ${projectId}`);

    // Update project status
    await updateProject(projectId, { status: 'story-generated' });

    // Trigger generations in background
    for (const scene of scenes) {
      if (!scene.keyframeUrl) {
        // Mark as generating
        await updateScene(projectId, scene.id!, { 
           videoStatus: 'pending' as any // Using as visual indicator
        });

        // Trigger individual flow (don't await to process in parallel/background)
        keyframeGenerationFlow({
          projectId,
          sceneId: scene.id!,
          scene: {
            title: scene.title,
            description: scene.description,
            cinematography: scene.cinematography,
            emotions: scene.emotions || [],
            visualContext: scene.visualContext,
          },
          visualStyleGuide: project.visualStyleGuide,
        }).catch(err => console.error(`[v0] Batch keyframe failed for scene ${scene.id}:`, err));
      }
    }

    revalidatePath(`/projects/${projectId}`);
    return { success: true };
  } catch (error: any) {
    console.error('[v0] Batch keyframe generation failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Mark scenes as pending for the UI
 */
export async function markScenesAsGeneratingAction(
  projectId: string,
  sceneIds: string[]
): Promise<{ success: boolean }> {
  try {
    for (const sceneId of sceneIds) {
      await updateScene(projectId, sceneId, { 
        videoStatus: 'generating',
        videoError: undefined 
      });
    }
    return { success: true };
  } catch (error) {
    console.error('[v0] Error marking scenes:', error);
    return { success: false };
  }
}

/**
 * Regenerate a single keyframe for a scene
 */
export async function regenerateSingleKeyframeAction(projectId: string, sceneId: string) {
  try {
    const project = await getProject(projectId);
    const scene = await getScene(projectId, sceneId);
    if (!scene || !project) throw new Error('Scene or Project not found');

    // Archive old keyframe if it exists
    if (scene.keyframeUrl) {
      try {
        const oldPath = `${projectId}/${sceneId}/keyframe.png`;
        const newPath = `${projectId}/${sceneId}/keyframe_old_${Date.now()}.png`;
        await storage.bucket(BUCKETS.KEYFRAMES).file(oldPath).rename(newPath);
      } catch (e) {}
    }

    // Reset status and start generation
    await updateScene(projectId, sceneId, { 
      videoStatus: 'pending' as any, // Visual feedback
      keyframeUrl: undefined 
    });
    
    // Trigger generation
    keyframeGenerationFlow({ 
      projectId, 
      sceneId, 
      scene: {
        title: scene.title,
        description: scene.description,
        cinematography: scene.cinematography,
        emotions: scene.emotions || [],
        visualContext: scene.visualContext,
      },
      visualStyleGuide: project.visualStyleGuide,
    }).catch(err => console.error(`[v0] Error regenerating keyframe ${sceneId}:`, err));

    revalidatePath(`/projects/${projectId}/video`);
    return { success: true };
  } catch (error: any) {
    console.error('[v0] Failed to regenerate keyframe:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Regenerate a single video for a scene
 */
export async function regenerateSingleVideoAction(projectId: string, sceneId: string) {
  try {
    const project = await getProject(projectId);
    const scene = await getScene(projectId, sceneId);
    if (!scene || !project) throw new Error('Scene or Project not found');

    // Archive old video if it exists
    if (scene.videoUrl) {
      try {
        const oldPath = `${projectId}/${sceneId}/video.mp4`;
        const newPath = `${projectId}/${sceneId}/video_old_${Date.now()}.mp4`;
        await storage.bucket(BUCKETS.VIDEOS).file(oldPath).rename(newPath);
      } catch (e) {}
    }

    // Reset status and start generation
    await updateScene(projectId, sceneId, { 
      videoStatus: 'generating',
      videoUrl: undefined,
      videoError: undefined
    });
    
    // Trigger generation
    videoGenerationFlow({ 
      projectId, 
      sceneId, 
      scene: {
        title: scene.title,
        description: scene.description,
        cinematography: scene.cinematography,
        emotions: scene.emotions || [],
        duration: scene.duration || 8,
        continuityNotes: scene.continuityNotes,
      },
      keyframeUrl: scene.keyframeUrl 
    }).catch(err => console.error(`[v0] Error regenerating video ${sceneId}:`, err));

    revalidatePath(`/projects/${projectId}/video`);
    return { success: true };
  } catch (error: any) {
    console.error('[v0] Failed to regenerate video:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update the approval status of a single scene
 */
export async function updateSceneApprovalAction(
  projectId: string, 
  sceneId: string, 
  status: 'approved' | 'revision' | 'pending',
  notes?: string
) {
  try {
    await updateScene(projectId, sceneId, { 
      approvalStatus: status,
      qualityNotes: notes
    });
    revalidatePath(`/projects/${projectId}/approve`);
    revalidatePath(`/projects/${projectId}/video`);
    return { success: true };
  } catch (error: any) {
    console.error('[v0] Failed to update approval status:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Bulk approve all scenes in a project
 */
export async function bulkApproveScenesAction(projectId: string) {
  try {
    const scenes = await listScenesByProject(projectId);
    for (const scene of scenes) {
      if (scene.videoStatus === 'completed') {
        await updateScene(projectId, scene.id!, { approvalStatus: 'approved' });
      }
    }
    revalidatePath(`/projects/${projectId}/approve`);
    return { success: true };
  } catch (error: any) {
    console.error('[v0] Failed bulk approval:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Resets the status of all generating scenes to idle.
 * Useful if the server restarted during generation.
 */
export async function resetScenesStatusAction(projectId: string) {
  try {
    const scenes = await listScenesByProject(projectId);
    
    for (const scene of scenes) {
      const updates: any = {};
      // Use 'failed' or 'idle' to allow retries
      if (scene.videoStatus === 'generating') updates.videoStatus = 'failed';
      if (scene.keyframeStatus === 'generating') updates.keyframeStatus = 'idle';
      
      if (Object.keys(updates).length > 0) {
        await updateScene(projectId, scene.id!, updates);
      }
    }
    
    revalidatePath(`/projects/${projectId}/video`);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Generate narration script and voiceover for a single scene
 */
export async function generateSceneVoiceoverAction(projectId: string, sceneId: string) {
  try {
    const project = await getProject(projectId);
    const scene = await getScene(projectId, sceneId);
    if (!scene || !project) throw new Error('Project or Scene not found');

    const language = project.language || 'English';

    // 1. Generate narration script in target language
    const scriptResult = await generateNarrationScript({
      sceneTitle: scene.title,
      sceneDescription: scene.description,
      projectTheme: project.visualStyleGuide,
      language: language
    });

    // 2. Convert to audio with language-specific neural voice
    const audioUrl = await generateVoiceover(projectId, sceneId, scriptResult.script, language);

    // 3. Update DB
    await updateScene(projectId, sceneId, {
      narrationScript: scriptResult.script,
      audioUrl: audioUrl,
    });

    revalidatePath(`/projects/${projectId}/assemble`);
    return { success: true, audioUrl, script: scriptResult.script };
  } catch (error: any) {
    console.error('[v0] Voiceover generation failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Export the final film by stitching all approved scenes and audio
 */
export async function exportFinalFilmAction(projectId: string, musicVibe: string = 'Orchestral Drama') {
  try {
    const scenes = await listScenesByProject(projectId);
    const approvedScenes = scenes
      .filter(s => s.approvalStatus === 'approved')
      .sort((a, b) => (a.sceneIndex || 0) - (b.sceneIndex || 0));

    if (approvedScenes.length === 0) throw new Error('No approved scenes to export');

    // Gather URIs (convert public URLs back to gs:// URIs for Transcoder)
    const toGsUri = (url: string) => {
      if (url.startsWith('gs://')) return url;
      // Convert https://storage.googleapis.com/bucket-name/path/to/file to gs://bucket-name/path/to/file
      return url.replace('https://storage.googleapis.com/', 'gs://');
    };

    const videoUris = approvedScenes.map(s => s.videoUrl ? toGsUri(s.videoUrl) : '');
    const audioUris = approvedScenes.map(s => s.audioUrl ? toGsUri(s.audioUrl) : '');
    
    // Filter out any empty URIs just in case
    const validVideoUris = videoUris.filter(u => u !== '');
    const validAudioUris = audioUris.filter(u => u !== '');

    if (validVideoUris.length === 0) throw new Error('No valid video URLs found for export');
    
    // Music placeholder (Currently disabled due to bucket permissions)
    const musicUri = ''; // `gs://directorbyte-assets/music/${musicVibe.toLowerCase().replace(/ /g, '_')}.mp3`;
    
    // Transcoder expects a directory for outputUri
    const outputDir = `gs://${BUCKETS.OUTPUT}/${projectId}/exports/${Date.now()}/`;
    const outputUri = outputDir;

    const job = await createStitchJob(
      projectId,
      validVideoUris,
      validAudioUris,
      musicUri,
      outputUri
    );

    // Update project with job status and ID
    const finalFileName = 'final_output.mp4';
    const publicUrl = outputDir.replace('gs://', 'https://storage.googleapis.com/') + finalFileName;

    await updateProject(projectId, {
      exportStatus: 'exporting',
      transcoderJobId: job.name, // The full resource name from GCP
      finalVideoUrl: publicUrl,
      exportProgress: 10 // Start with some progress
    });

    revalidatePath(`/projects/${projectId}/assemble`);
    return { success: true, jobId: job.name, outputUrl: publicUrl };
  } catch (error: any) {
    console.error('[v0] Export failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Poll the status of the Transcoder job from real GCP API
 */
export async function getExportStatusAction(projectId: string) {
  try {
    const projectData = await getProject(projectId);
    if (!projectData || !projectData.transcoderJobId) {
      return { status: projectData?.exportStatus || 'pending', progress: 0 };
    }

    const keyPath = path.resolve(process.cwd(), 'service-account.json');
    const auth = new GoogleAuth({
      keyFile: keyPath,
      scopes: 'https://www.googleapis.com/auth/cloud-platform',
    });
    
    const client = await auth.getClient();
    const token = await client.getAccessToken();
    const location = 'us-central1';
    
    // transcoderJobId is the full resource name: projects/{project}/locations/{location}/jobs/{jobId}
    const response = await fetch(
      `https://transcoder.googleapis.com/v1/${projectData.transcoderJobId}`,
      {
        headers: {
          'Authorization': `Bearer ${token.token}`,
        }
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[v0] GCP Transcoder fetch error (${response.status}):`, errText);
      throw new Error(`Failed to fetch job status from GCP: ${response.status}`);
    }

    const job = await response.json();
    console.log(`[v0] GCP Job State for ${projectId}: ${job.state}`);
    
    let newStatus = projectData.exportStatus;
    let newProgress = projectData.exportProgress || 0;

    // GCP Transcoder States: PENDING, RUNNING, SUCCEEDED, FAILED
    switch (job.state) {
      case 'SUCCEEDED':
        console.log(`[v0] Export SUCCEEDED for project ${projectId}`);
        newStatus = 'exported';
        newProgress = 100;
        
        // Make sure the file is public once done
        try {
          const relativePath = projectData.finalVideoUrl!.split(BUCKETS.OUTPUT + '/')[1];
          await storage.bucket(BUCKETS.OUTPUT).file(relativePath).makePublic();
          console.log(`[v0] Final video made public: ${projectData.finalVideoUrl}`);
        } catch (e) {
          console.warn('[v0] Could not make final video public:', e);
        }
        break;
      case 'FAILED':
        console.error(`[v0] Export FAILED for project ${projectId}. Full job details:`, JSON.stringify(job, null, 2));
        newStatus = 'failed';
        break;
      case 'RUNNING':
        newStatus = 'exporting';
        // Estimate progress if running (Transcoder doesn't provide % progress easily)
        newProgress = Math.min(95, (projectData.exportProgress || 10) + 5);
        console.log(`[v0] Export RUNNING for project ${projectId}. Estimated progress: ${newProgress}%`);
        break;
      default:
        console.log(`[v0] Export in unexpected state: ${job.state}`);
        newStatus = 'exporting';
    }

    await updateProject(projectId, {
      exportProgress: newProgress,
      exportStatus: newStatus as any
    });

    revalidatePath(`/projects/${projectId}/assemble`);
    return { status: newStatus, progress: newProgress };
  } catch (error) {
    console.error('[v0] Error checking real export status:', error);
    return { error: 'Failed to check status' };
  }
}
