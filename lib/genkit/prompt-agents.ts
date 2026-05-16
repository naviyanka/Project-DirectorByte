'use server';

import { ai } from './genkit';
import { z } from 'zod';
import { Scene, SceneSchema } from '@/lib/db/schemas';

/**
 * Helper: Generate image prompt from scene description (for Imagen)
 */
/**
 * Helper: Generate image prompt from scene description (for Imagen)
 */
export async function generateImagePrompt(input: {
  scene: {
    title: string;
    description: string;
    cinematography?: string;
    emotions?: string[];
    visualContext?: string;
    continuityNotes?: string;
  };
  visualStyleGuide?: string;
  previousSceneDescription?: string;
}) {
  return ai.run('generateImagePrompt', async () => {
    const emotionsList = input.scene.emotions?.join(', ') || 'dramatic, cinematic';

    const systemPrompt = `You are a professional art director creating detailed image prompts for AI image generation.
Your task is to convert a scene description into a detailed, vivid image prompt that Imagen can render.

STRICT STYLE & CONTINUITY RULES:
1. ART STYLE: Strictly follow the art style defined in the "Global Visual Style Guide". 
2. Maintain the "Character Bible" at all costs. Physical traits, clothing, and lighting must be consistent.
3. Use the "Visual Context" and "Continuity Notes" to ensure correct positioning and spatial logic.
4. SAFETY: Avoid any terms that could be misinterpreted as unsafe, violent, suggestive, or sensitive. Use clinical, artistic terms.
5. FALLBACK: The 'fallbackPrompt' must be EXTREMELY minimal and safe. Avoid any complex character descriptions or specific names in the fallback.`;

    const previousFrameContext = input.previousSceneDescription
      ? `Previous Scene Context: ${input.previousSceneDescription}. Maintain the same environment and character appearance.`
      : 'This is the first scene.';

    const userPrompt = `Global Visual Style Guide:
${input.visualStyleGuide || 'Cinematic, realistic photography style.'}

Continuity Notes:
${input.scene.continuityNotes || 'Maintain natural flow.'}

Scene Visual Context:
${input.scene.visualContext || 'Maintain character and setting consistency.'}

${previousFrameContext}

Scene: ${input.scene.title}
Description: ${input.scene.description}
Cinematography Notes: ${input.scene.cinematography || 'Not specified'}
Emotions: ${emotionsList}

Create a detailed image prompt for Imagen. Ensure it is descriptive but strictly adheres to safety guidelines.`;

    const response = await ai.generate({
      model: 'vertexai/gemini-2.5-flash',
      prompt: userPrompt,
      system: systemPrompt,
      output: {
        format: 'json',
        schema: z.object({
          prompt: z.string(),
          fallbackPrompt: z.string().describe('A simplified, safer version of the prompt'),
          style: z.string(),
          composition: z.string(),
        }),
      },
    });

    if (response.output) {
      return {
        prompt: response.output.prompt,
        fallbackPrompt: response.output.fallbackPrompt,
        style: response.output.style || 'cinematic photography',
        composition: response.output.composition || '',
      };
    }

    // Fallback
    const fallbackText = `${input.scene.title}: ${input.scene.description}`;
    return {
      prompt: fallbackText,
      fallbackPrompt: fallbackText,
      style: 'cinematic photography',
      composition: input.scene.cinematography || 'Professional cinematography',
    };
  });
}

/**
 * Helper: Generate motion prompt from scene for Veo video generation
 */
export async function generateMotionPrompt(input: {
  scene: {
    title: string;
    description: string;
    cinematography?: string;
    emotions?: string[];
    duration: number;
    continuityNotes?: string;
  };
  keyframeUrl?: string;
}) {
  return ai.run('generateMotionPrompt', async () => {
    const emotionsList = input.scene.emotions?.join(', ') || 'dramatic, cinematic';

    const systemPrompt = `You are an expert film director creating detailed motion briefs for video generation.
Your task is to convert a scene with an optional keyframe image into a detailed motion/video prompt.

STRICT STYLE & CONTINUITY RULES:
1. ART STYLE: Strictly follow the art style of the project. 
   - For "Animated" styles, describe movement with stylized terms like "fluid 2D motion", "exaggerated physics", or "snappy transitions". 
   - For "Realistic" styles, focus on "cinematic camera movement", "realistic weight", and "natural human motion".
2. Respect the "Continuity Notes" regarding screen direction (e.g., entering left, exiting right).
3. The motion must feel like a logical continuation of the story's visual flow.`;

    const keyframeContext = input.keyframeUrl
      ? `A keyframe image has been generated for this scene (URL: ${input.keyframeUrl}). Use this as the exact visual starting point.`
      : 'No keyframe yet.';

    const userPrompt = `Continuity & Screen Direction:
${input.scene.continuityNotes || 'Maintain natural flow.'}

Scene: ${input.scene.title}
Duration: ${input.scene.duration} seconds
Description: ${input.scene.description}
Cinematography Direction: ${input.scene.cinematography || 'Standard cinematic approach'}
Emotional Tone: ${emotionsList}

${keyframeContext}

Create a detailed motion prompt for Veo video generation. Focus on character-specific motion, spatial continuity, and smooth transitions from the keyframe.`;

    const response = await ai.generate({
      model: 'vertexai/gemini-2.5-flash',
      prompt: userPrompt,
      system: systemPrompt,
      output: {
        format: 'json',
        schema: z.object({
          prompt: z.string(),
          cameraMovement: z.string(),
          dynamicElements: z.array(z.string()),
        }),
      },
    });

    if (response.output) {
      return {
        prompt: response.output.prompt,
        cameraMovement: response.output.cameraMovement || 'Slow dolly forward',
        dynamicElements: response.output.dynamicElements || [],
      };
    }

    // Fallback
    return {
      prompt: `${input.scene.title}: ${input.scene.description} Motion and action appropriate to the emotional tone.`,
      cameraMovement: input.scene.cinematography?.split('\n')[0] || 'Smooth cinematic movement',
      dynamicElements: [] as string[],
    };
  });
}

/**
 * Helper: Generate enhancement prompt for scene quality review
 */
export async function generateQualityPrompt(input: {
  scene: Scene;
  hasKeyframe: boolean;
  hasVideo: boolean;
}) {
  return ai.run('generateQualityPrompt', async () => {
    const completionStatus = [];
    if (input.hasKeyframe) completionStatus.push('✓ Keyframe generated');
    if (input.hasVideo) completionStatus.push('✓ Video generated');

    const systemPrompt = `You are a film critic and quality assurance expert. 
Your task is to create detailed review criteria for AI-generated film scenes.`;

    const userPrompt = `Scene ${input.scene.sceneIndex}: ${input.scene.title}

Description: ${input.scene.description}

Completion Status: ${completionStatus.length > 0 ? completionStatus.join(', ') : 'Generation in progress'}

Create a detailed quality review prompt and evaluation criteria.`;

    const response = await ai.generate({
      model: 'vertexai/gemini-2.5-flash',
      prompt: userPrompt,
      system: systemPrompt,
      output: {
        format: 'json',
        schema: z.object({
          reviewPrompt: z.string(),
          evaluationRubric: z.array(z.string()),
        }),
      },
    });

    if (response.output) {
      return {
        reviewPrompt: response.output.reviewPrompt,
        evaluationRubric: response.output.evaluationRubric || [],
      };
    }

    // Fallback
    return {
      reviewPrompt: `Review of scene: ${input.scene.title}`,
      evaluationRubric: ['Story coherence', 'Visual consistency', 'Emotional impact'],
    };
  });
}
