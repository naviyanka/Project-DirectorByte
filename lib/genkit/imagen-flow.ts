'use server';

import { ai } from './genkit';
import { z } from 'zod';
import { Scene } from '@/lib/db/schemas';
import { generateImagePrompt } from './prompt-agents';
import { uploadFile, BUCKETS } from '@/lib/gcp/storage';
import { updateScene } from '@/lib/db/queries';

/**
 * Main keyframe generation flow for a single scene
 */
export const keyframeGenerationFlow = ai.defineFlow(
  {
    name: 'keyframeGeneration',
    inputSchema: z.object({
      projectId: z.string(),
      sceneId: z.string(),
      scene: z.object({
        title: z.string(),
        description: z.string(),
        cinematography: z.string().optional(),
        emotions: z.array(z.string()).optional(),
        visualContext: z.string().optional(),
        continuityNotes: z.string().optional(),
      }),
      visualStyleGuide: z.string().optional(),
      previousSceneDescription: z.string().optional(),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      imageUrl: z.string().url().optional(),
      error: z.string().optional(),
    }),
  },
  async (input) => {
    try {
      console.log(`[v0] Starting keyframe generation for scene: ${input.scene.title}`);

      // Step 1: Generate image prompt
      const imagePromptResult = await generateImagePrompt({
        scene: input.scene,
        visualStyleGuide: input.visualStyleGuide,
        previousSceneDescription: input.previousSceneDescription,
      });

      console.log('[v0] Main Prompt:', imagePromptResult.prompt);
      console.log('[v0] Fallback Prompt:', imagePromptResult.fallbackPrompt);

      // Step 2: Generate image with Imagen using Genkit ai.generate
      const imageMedia = await ai.run('generate-image', async () => {
        try {
          const response = await ai.generate({
            model: 'vertexai/imagen-3.0-generate-002',
            prompt: imagePromptResult.prompt,
            config: {
              imageConfig: {
                aspectRatio: '16:9',
              },
            },
          });

          const mediaPart = response.media;
          if (!mediaPart || !mediaPart.url) {
            throw new Error('No image media returned by Imagen');
          }
          return mediaPart.url;
        } catch (err: any) {
          if (err.message?.includes('no predictions') || err.message?.includes('content filters')) {
            console.warn('[v0] Content filter triggered. Retrying with fallback prompt...');
            const fallbackResponse = await ai.generate({
              model: 'vertexai/imagen-3.0-generate-002',
              prompt: imagePromptResult.fallbackPrompt,
              config: {
                imageConfig: {
                  aspectRatio: '16:9',
                },
              },
            });

            const mediaPart = fallbackResponse.media;
            if (!mediaPart || !mediaPart.url) {
              throw new Error('Fallback generation also failed');
            }
            return mediaPart.url;
          }
          throw err;
        }
      });

      console.log('[v0] Image generated');

      // Step 3: Upload image to GCS
      const uploadedUrl = await ai.run('upload-image', async () => {
        // Genkit returns data URL: data:image/png;base64,....
        const base64Data = imageMedia.split(',')[1];
        const buffer = Buffer.from(base64Data, 'base64');
        const destination = `${input.projectId}/${input.sceneId}/keyframe.png`;

        console.log('[v0] Uploading keyframe to GCS:', destination);

        return await uploadFile(BUCKETS.KEYFRAMES, buffer, destination);
      });

      console.log('[v0] Image uploaded:', uploadedUrl);

      // Step 4: Update Firestore with keyframe URL
      await updateScene(input.projectId, input.sceneId, {
        keyframeUrl: uploadedUrl,
        keyframePrompt: imagePromptResult.prompt,
      });

      console.log('[v0] Scene updated with keyframe URL');

      return {
        success: true,
        imageUrl: uploadedUrl,
      };
    } catch (error) {
      console.error('[v0] Keyframe generation failed:', error);

      // Update scene with error status
      await updateScene(input.projectId, input.sceneId, {
        keyframeUrl: undefined,
      }).catch((err) => console.error('[v0] Failed to update scene error:', err));

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
);

/**
 * Batch keyframe generation flow for all scenes in a project
 */
export const batchKeyframeGenerationFlow = ai.defineFlow(
  {
    name: 'batchKeyframeGeneration',
    inputSchema: z.object({
      projectId: z.string(),
      scenes: z.array(
        z.object({
          sceneId: z.string(),
          title: z.string(),
          description: z.string(),
          cinematography: z.string().optional(),
          emotions: z.array(z.string()).optional(),
        })
      ),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      completedCount: z.number(),
      failedCount: z.number(),
      results: z.array(
        z.object({
          sceneId: z.string(),
          success: z.boolean(),
          url: z.string().optional(),
          error: z.string().optional(),
        })
      ),
    }),
  },
  async (input) => {
    console.log(`[v0] Starting batch keyframe generation for ${input.scenes.length} scenes`);

    const results = [];
    let completedCount = 0;
    let failedCount = 0;

    // Process scenes sequentially to avoid rate limiting
    for (const scene of input.scenes) {
      try {
        const result = await keyframeGenerationFlow({
          projectId: input.projectId,
          sceneId: scene.sceneId,
          scene: {
            title: scene.title,
            description: scene.description,
            cinematography: scene.cinematography,
            emotions: scene.emotions,
          },
        });

        if (result.success) {
          results.push({
            sceneId: scene.sceneId,
            success: true,
            url: result.imageUrl,
          });
          completedCount++;
        } else {
          results.push({
            sceneId: scene.sceneId,
            success: false,
            error: result.error,
          });
          failedCount++;
        }
      } catch (error) {
        results.push({
          sceneId: scene.sceneId,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
        failedCount++;
      }

      // Add delay between requests to avoid rate limiting
      if (input.scenes.indexOf(scene) < input.scenes.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }

    const overallSuccess = failedCount === 0;
    console.log(
      `[v0] Batch keyframe generation complete. Completed: ${completedCount}, Failed: ${failedCount}`
    );

    return {
      success: overallSuccess,
      completedCount,
      failedCount,
      results,
    };
  }
);
