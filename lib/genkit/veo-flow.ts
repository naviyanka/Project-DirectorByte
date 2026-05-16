'use server';

import { ai } from './genkit';
import { z } from 'zod';
import { Scene } from '@/lib/db/schemas';
import { generateMotionPrompt } from './prompt-agents';
import { uploadFile, BUCKETS, storage } from '@/lib/gcp/storage';
import { updateScene, getScene } from '@/lib/db/queries';
import { publishMessage, TOPICS } from '@/lib/gcp/pubsub';
import { helpers } from '@/lib/gcp/vertex-ai';
import { v4 as uuidv4 } from 'uuid';
import { GoogleAuth } from 'google-auth-library';
import * as path from 'path';

/**
 * Helper to get a Google Auth token manually for REST calls
 */
async function getAccessToken() {
  const serviceAccountPath = path.resolve('./service-account.json');
  const auth = new GoogleAuth({
    keyFile: serviceAccountPath,
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
  const client = await auth.getClient();
  const token = await client.getAccessToken();
  return token.token;
}

/**
 * Main video generation flow for a single scene
 */
export const videoGenerationFlow = ai.defineFlow(
  {
    name: 'videoGeneration',
    inputSchema: z.object({
      projectId: z.string(),
      sceneId: z.string(),
      scene: z.object({
        title: z.string(),
        description: z.string(),
        cinematography: z.string().optional(),
        emotions: z.array(z.string()).optional(),
        duration: z.number(),
        continuityNotes: z.string().optional(),
      }),
      keyframeUrl: z.string().url().optional(),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      videoUrl: z.string().url().optional(),
      error: z.string().optional(),
    }),
  },
  async (input) => {
    try {
      console.log(`[v0] Starting video generation for scene: ${input.scene.title}`);

      let videoUrl: string | undefined;
      let lastError: any;
      let motionPrompt: string | undefined;
      let attempts = 0;
      const maxRaiRetries = 2;

      while (attempts <= maxRaiRetries) {
        try {
          attempts++;

          // Step 1: Generate motion prompt
          const motionPromptResult = await generateMotionPrompt({
            scene: input.scene,
            keyframeUrl: input.keyframeUrl,
          });
          
          motionPrompt = motionPromptResult.prompt;

          let currentPrompt = motionPromptResult.prompt;

          if (attempts > 1) {
            console.log(`[v0] Retry attempt ${attempts-1} due to safety filter. Sanitizing prompt...`);
            
            // Use Gemini to sanitize the prompt: remove abstract/trigger words and focus on literal visuals
            const sanitizationResponse = await ai.generate({
              model: 'vertexai/gemini-2.5-flash',
              prompt: `You are an AI safety expert. The following video generation prompt was blocked by a safety filter: "${motionPromptResult.prompt}". 
              Rewrite this prompt to be COMPLETELY SAFE and LITERAL. 
              1. Remove any words that could be interpreted as sensitive, violent, or abstractly "dark" (like "Requiem", "Shadows", "Truth", "Judgment").
              2. Replace them with boring, physical descriptions of light, camera movement, and simple objects.
              3. Keep the same basic visual composition but make it sound like a technical camera instruction for a nature documentary.
              4. Output ONLY the new prompt text.`,
            });
            
            currentPrompt = sanitizationResponse.text;
            console.log(`[v0] New sanitized prompt: ${currentPrompt}`);
          }

          // Step 2: Generate video with Veo using Genkit ai.generate
          videoUrl = await ai.run('generate-video', async () => {
            const promptParts: any[] = [{ text: currentPrompt }];
            
            if (input.keyframeUrl) {
              let gcsUri = input.keyframeUrl;
              if (input.keyframeUrl.startsWith('https://storage.googleapis.com/')) {
                gcsUri = input.keyframeUrl.replace('https://storage.googleapis.com/', 'gs://');
              }
              promptParts.push({ media: { url: gcsUri } });
            }

            const response = await ai.generate({
              model: 'vertexai/veo-3.1-generate-001',
              prompt: promptParts,
              config: {
                durationSeconds: 8,
                aspectRatio: '16:9',
                fps: 24,
              },
            });

            console.log('[v0] Veo Response received');

            let vUrl = response.media?.url;
            if (!vUrl) {
               const candidate = response.message?.content?.find((p: any) => p.media);
               vUrl = candidate?.media?.url;
            }

            const op = (response as any).operation;
            if (!vUrl && op) {
               const opId = op.id || op.name;
               const location = process.env.VERTEX_AI_LOCATION || 'us-central1';
               const project = process.env.GOOGLE_CLOUD_PROJECT;
               const modelId = 'veo-3.1-generate-001';
               const pollUrl = `https://${location}-aiplatform.googleapis.com/v1beta1/projects/${project}/locations/${location}/publishers/google/models/${modelId}:fetchPredictOperation`;
               
               let done = false;
               let pollAttempts = 0;
               const maxPollAttempts = 120;
               
               const serviceAccountPath = path.resolve('./service-account.json');
               const auth = new GoogleAuth({
                 keyFile: serviceAccountPath,
                 scopes: ['https://www.googleapis.com/auth/cloud-platform'],
               });
               const authClient = await auth.getClient();

               while (!done && pollAttempts < maxPollAttempts) {
                 pollAttempts++;
                 await new Promise(resolve => setTimeout(resolve, 5000));
                 
                 try {
                   const pollResponse = await authClient.request({
                      url: pollUrl,
                      method: 'POST',
                      data: { operationName: opId }
                   });
                   
                   const operation = pollResponse.data as any;
                   if (operation && operation.done) {
                     done = true;
                     if (operation.error) {
                       const veoError = new Error(operation.error.message || 'Veo operation failed');
                       (veoError as any).isVeoOperationError = true;
                       throw veoError;
                     }
                     
                     const opResponse = operation.response;
                     vUrl = opResponse?.video?.uri || opResponse?.output?.video?.uri || opResponse?.outputs?.[0]?.video?.uri;

                     if (!vUrl && opResponse?.videos?.[0]?.bytesBase64Encoded) {
                        const videoBytes = Buffer.from(opResponse.videos[0].bytesBase64Encoded, 'base64');
                        const bucketName = BUCKETS.VIDEOS;
                        const gcsPath = `${input.projectId}/${input.sceneId}/video.mp4`;
                        const file = storage.bucket(bucketName).file(gcsPath);
                        await file.save(videoBytes, { metadata: { contentType: 'video/mp4' }, resumable: false });
                        vUrl = `gs://${bucketName}/${gcsPath}`;
                     }

                     if (!vUrl && opResponse?.raiMediaFilteredCount > 0) {
                        const reason = opResponse.raiMediaFilteredReasons?.[0] || 'Safety filter blocked generation';
                        const raiError = new Error(`Safety Filter: ${reason}`);
                        (raiError as any).isRaiFilter = true;
                        throw raiError;
                     }
                   }
                 } catch (e: any) {
                   if (e.isVeoOperationError || e.isRaiFilter) throw e;
                 }
               }
            }
            if (!vUrl) throw new Error('No video media returned by Veo');
            return vUrl;
          });

          if (videoUrl) break;
        } catch (error: any) {
          lastError = error;
          if (error.isRaiFilter && attempts <= maxRaiRetries) continue;
          throw error;
        }
      }

      console.log('[v0] Video generated');

       const uploadedUrl = await ai.run('upload-video', async () => {
         const destination = `${input.projectId}/${input.sceneId}/video.mp4`;
         
         if (!videoUrl) throw new Error('No video data found');

         if (videoUrl.startsWith('data:')) {
           const base64Data = videoUrl.split(',')[1];
           const buffer = Buffer.from(base64Data, 'base64');
           return await uploadFile(BUCKETS.VIDEOS, buffer, destination);
         } else if (videoUrl.startsWith('gs://')) {
           const path = videoUrl.replace('gs://', '');
           const bucket = path.split('/')[0];
           const key = path.split('/').slice(1).join('/');
           return `https://storage.googleapis.com/${bucket}/${key}`;
         }
         
         return videoUrl;
       });

      console.log('[v0] Video available at:', uploadedUrl);

      // Step 4: Update Firestore with video URL
       await updateScene(input.projectId, input.sceneId, {
         videoUrl: uploadedUrl,
         videoStatus: 'completed' as const,
         motionPrompt: motionPrompt || input.scene.description,
       });

      console.log('[v0] Scene updated with video URL');

      return {
        success: true,
        videoUrl: uploadedUrl,
      };
    } catch (error) {
      console.error('[v0] Video generation failed:', error);

      // Update scene with error status
      await updateScene(input.projectId, input.sceneId, {
        videoStatus: 'failed' as const,
        videoError: error instanceof Error ? error.message : 'Unknown error',
      }).catch((err) => console.error('[v0] Failed to update scene error:', err));

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
);

/**
 * Batch video generation flow for all scenes
 */
export const batchVideoGenerationFlow = ai.defineFlow(
  {
    name: 'batchVideoGeneration',
    inputSchema: z.object({
      projectId: z.string(),
      sceneIds: z.array(z.string()),
      useAsyncQueue: z.boolean().default(false),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      jobCount: z.number(),
      queuedAt: z.string().optional(),
      error: z.string().optional(),
    }),
  },
  async (input) => {
    console.log(`[v0] Starting batch video generation for ${input.sceneIds.length} scenes`);

    try {
      if (input.useAsyncQueue) {
        // Pub/Sub is also failing, so we'll just log and fall back
        console.warn('[v0] Pub/Sub queueing requested, but using sync fallback due to known environment issues');
      }

      // Process synchronously
      let successCount = 0;
      for (const sceneId of input.sceneIds) {
        try {
          console.log(`[v0] Processing scene sync: ${sceneId}`);
          const scene = await getScene(input.projectId, sceneId);
          if (scene && !scene.videoUrl) {
            const result = await videoGenerationFlow({
              projectId: input.projectId,
              sceneId,
              scene: {
                title: scene.title,
                description: scene.description,
                cinematography: scene.cinematography,
                emotions: scene.emotions || [],
                duration: scene.duration || 5,
              },
              keyframeUrl: scene.keyframeUrl,
            });

            if (result.success) {
              successCount++;
            }
          }
        } catch (error) {
          console.error(`[v0] Error processing scene ${sceneId}:`, error);
        }
      }

      return {
        success: successCount > 0,
        jobCount: successCount,
      };
    } catch (error) {
      console.error('[v0] Batch video generation failed:', error);
      return {
        success: false,
        jobCount: 0,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
);
