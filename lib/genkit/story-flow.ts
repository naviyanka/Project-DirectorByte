'use server';

import { ai } from './genkit';
import { z } from 'zod';
import { SceneSchema } from '@/lib/db/schemas';

/**
 * Schema for generated scenes
 */
const GeneratedScenesSchema = z.array(SceneSchema);

/**
 * Main story generation flow
 */
export const storyGenerationFlow = ai.defineFlow(
  {
    name: 'storyGeneration',
    inputSchema: z.object({
      story: z.string().min(10).describe('The original story text'),
      targetDuration: z.number().int().default(60).describe('Target film length in seconds'),
      language: z.string().optional().default('English').describe('Target production language'),
    }),
    outputSchema: z.object({
      expansion: z.string(),
      visualStyleGuide: z.string(),
      scenes: GeneratedScenesSchema,
    }),
  },
  async (input) => {
    // Step 1: Expand the story & Define Visual Style
    const expandedStory = await ai.run('expand-story', async () => {
      const estimatedScenes = Math.ceil(input.targetDuration / 8);
      const prompt = `You are a creative director and visual stylist helping break down a story into a cinematic film.
      
FILM SPECIFICATIONS:
- Target Total Duration: ${input.targetDuration} seconds.
- Average Scene Duration: 8 seconds.
- Required Scene Count: Approximately ${estimatedScenes} scenes.
- Target Production Language: ${input.language}

Given the following story, do three things:
1. Detect the requested visual style from the story (e.g., "3D Animation", "Anime", "Hyper-realistic Cinema", "Noir Photography"). If unspecified, default to "Cinematic Realism".
2. Expand the story with cinematic detail, vivid descriptions, and emotional beats. Write this expansion in ${input.language}.
3. Define a "Visual Style Guide": Establish the art style (strictly following the detected style), color palette, lighting logic, and a detailed "Character Bible" for the main protagonist. (Write this in English for model compatibility).
4. Break it into exactly ${estimatedScenes} distinct scenes to reach the target duration. Write the scene titles and brief descriptions in ${input.language}.

IMPORTANT: If the user explicitly mentions a style like "Animated" or "Realistic", the Visual Style Guide MUST reflect that exact choice throughout the entire production.

Story:
${input.story}`;

      const response = await ai.generate({
        model: 'vertexai/gemini-2.5-flash',
        prompt,
        output: {
          format: 'json',
          schema: z.object({
            expansion: z.string(),
            visualStyleGuide: z.string().describe('Global art style and character descriptions for consistency'),
            sceneBreakdown: z.array(
              z.object({
                title: z.string(),
                description: z.string(),
                duration: z.number(),
              })
            ),
          }),
        },
      });

      if (!response.output) {
        throw new Error('Failed to generate story expansion output');
      }

      return response.output;
    });

    // Step 2: Generate detailed scenes with Continuity Logic
    const scenes = await ai.run('generate-scenes', async () => {
      const scenePrompts = expandedStory.sceneBreakdown
        .map(
          (scene, idx) =>
            `Scene ${idx + 1}: "${scene.title}"
Description: ${scene.description}
Duration: ${scene.duration}s`
        )
        .join('\n\n');

      const prompt = `You are a cinematographer and continuity supervisor creating a detailed cinematic breakdown.
      
Global Visual Bible (In English):
${expandedStory.visualStyleGuide}

Story context (In ${input.language}):
${expandedStory.expansion}

Scenes to detail:
${scenePrompts}

For each scene, provide the following. 
IMPORTANT: Write the 'title' and 'description' in ${input.language}. 
Write 'cinematography', 'visualContext', and 'continuityNotes' in English.

- sceneIndex: (1-based)
- title: the scene title in ${input.language}
- description: the detailed scene description in ${input.language}
- duration: duration in seconds (8s)
- emotions: array of primary emotions
- cinematography: cinematography style and camera directions (In English)
- visualContext: specific visual details for this scene that MUST match the Visual Bible (In English)
- continuityNotes: specific instructions on how this shot connects to the previous one (In English)`;

      const response = await ai.generate({
        model: 'vertexai/gemini-2.5-flash',
        prompt,
        output: {
          format: 'json',
          schema: z.array(
            z.object({
              sceneIndex: z.number(),
              title: z.string(),
              description: z.string(),
              duration: z.number(),
              emotions: z.array(z.string()),
              cinematography: z.string(),
              visualContext: z.string(),
              continuityNotes: z.string(),
            })
          ),
        },
      });

      if (!response.output) {
        throw new Error('Failed to generate detailed scenes output');
      }

      return response.output.map((scene) => ({
        sceneIndex: scene.sceneIndex,
        title: scene.title,
        description: scene.description,
        duration: scene.duration,
        emotions: scene.emotions || [],
        cinematography: scene.cinematography || '',
        visualContext: scene.visualContext || '',
        continuityNotes: scene.continuityNotes || '',
      }));
    });

    return {
      expansion: expandedStory.expansion,
      visualStyleGuide: expandedStory.visualStyleGuide,
      scenes,
    };
  }
);
