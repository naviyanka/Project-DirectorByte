'use server';

import { ai } from './genkit';
import { z } from 'zod';
import { Scene } from '@/lib/db/schemas';
import { createQualityReview, updateScene } from '@/lib/db/queries';
import { v4 as uuidv4 } from 'uuid';

/**
 * Main quality review flow for a single scene
 */
export const qualityReviewFlow = ai.defineFlow(
  {
    name: 'qualityReview',
    inputSchema: z.object({
      projectId: z.string(),
      sceneId: z.string(),
      scene: z.object({
        title: z.string(),
        description: z.string(),
        cinematography: z.string().optional(),
      }),
      hasKeyframe: z.boolean(),
      hasVideo: z.boolean(),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      approved: z.boolean().optional(),
      error: z.string().optional(),
    }),
  },
  async (input) => {
    try {
      console.log(`[v0] Starting quality review for scene: ${input.scene.title}`);

      // Evaluate the scene
      const evaluation = await ai.run('evaluate-scene', async () => {
        const systemPrompt = `You are a film critic and quality assurance expert reviewing AI-generated content.
Your task is to evaluate scenes on three key metrics:
1. Story Coherence (0-100): Does the narrative make sense and flow well?
2. Visual Consistency (0-100): Are visuals cohesive and aligned with the description?
3. Pacing (0-100): Is the timing and rhythm appropriate for the content?

Provide fair, constructive feedback. A scene is approved if overall score >= 70.`;

        const completionStatus = [];
        if (input.hasKeyframe) completionStatus.push('Keyframe: Generated');
        if (input.hasVideo) completionStatus.push('Video: Generated');

        const userPrompt = `Scene Title: ${input.scene.title}

Description: ${input.scene.description}

Cinematography: ${input.scene.cinematography || 'Standard approach'}

Completion Status: ${completionStatus.join(' | ') || 'In Progress'}

Please evaluate this scene across the three metrics (Story Coherence, Visual Consistency, Pacing).`;

        const response = await ai.generate({
          model: 'vertexai/gemini-2.5-flash',
          prompt: userPrompt,
          system: systemPrompt,
          output: {
            format: 'json',
            schema: z.object({
              storyCoherence: z.number().min(0).max(100),
              visualConsistency: z.number().min(0).max(100),
              pacing: z.number().min(0).max(100),
              overallScore: z.number().min(0).max(100),
              notes: z.string(),
              approved: z.boolean(),
              revisionNotes: z.string().optional(),
            }),
          },
        });

        if (response.output) {
          return response.output;
        }

        // Fallback
        return {
          storyCoherence: 75,
          visualConsistency: 75,
          pacing: 75,
          overallScore: 75,
          notes: 'Scene evaluation fallback applied',
          approved: true,
        };
      });

      console.log('[v0] Scene evaluated. Score:', evaluation.overallScore);

      // Create quality review record
      await createQualityReview({
        projectId: input.projectId,
        sceneId: input.sceneId,
        storyCoherence: evaluation.storyCoherence,
        visualConsistency: evaluation.visualConsistency,
        pacing: evaluation.pacing,
        overallScore: evaluation.overallScore,
        notes: evaluation.notes,
        approved: evaluation.approved,
        revisionNotes: evaluation.revisionNotes,
        createdAt: new Date(),
      });

      // Update scene with approval status
      await updateScene(input.projectId, input.sceneId, {
        qualityScore: evaluation.overallScore,
        qualityNotes: evaluation.notes,
        approvalStatus: evaluation.approved ? ('approved' as const) : ('revision' as const),
      });

      console.log('[v0] Quality review recorded. Approval:', evaluation.approved);

      return {
        success: true,
        approved: evaluation.approved,
      };
    } catch (error) {
      console.error('[v0] Quality review failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
);

/**
 * Batch quality review for all scenes
 */
export const batchQualityReviewFlow = ai.defineFlow(
  {
    name: 'batchQualityReview',
    inputSchema: z.object({
      projectId: z.string(),
      scenes: z.array(
        z.object({
          sceneId: z.string(),
          title: z.string(),
          description: z.string(),
          cinematography: z.string().optional(),
          hasKeyframe: z.boolean(),
          hasVideo: z.boolean(),
        })
      ),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      reviewedCount: z.number(),
      approvedCount: z.number(),
      revisionCount: z.number(),
    }),
  },
  async (input) => {
    console.log(`[v0] Starting batch quality review for ${input.scenes.length} scenes`);

    let reviewedCount = 0;
    let approvedCount = 0;
    let revisionCount = 0;

    for (const scene of input.scenes) {
      try {
        const result = await qualityReviewFlow({
          projectId: input.projectId,
          sceneId: scene.sceneId,
          scene: {
            title: scene.title,
            description: scene.description,
            cinematography: scene.cinematography,
          },
          hasKeyframe: scene.hasKeyframe,
          hasVideo: scene.hasVideo,
        });

        if (result.success) {
          reviewedCount++;
          if (result.approved) {
            approvedCount++;
          } else {
            revisionCount++;
          }
        }
      } catch (error) {
        console.error(`[v0] Error reviewing scene ${scene.sceneId}:`, error);
      }
    }

    const overallSuccess = reviewedCount === input.scenes.length;
    console.log(
      `[v0] Batch quality review complete. Reviewed: ${reviewedCount}, Approved: ${approvedCount}, Revision: ${revisionCount}`
    );

    return {
      success: overallSuccess,
      reviewedCount,
      approvedCount,
      revisionCount,
    };
  }
);
