'use server';

import { ai } from './genkit';
import { z } from 'zod';

/**
 * Agent to convert scene description into a natural narration script
 */
export const generateNarrationScript = ai.defineFlow(
  {
    name: 'generateNarrationScript',
    inputSchema: z.object({
      sceneTitle: z.string(),
      sceneDescription: z.string(),
      projectTheme: z.string().optional(),
      language: z.string().optional().default('English'),
    }),
    outputSchema: z.object({
      script: z.string(),
    }),
  },
  async (input) => {
    const systemPrompt = `You are a professional documentary and film narrator.
Your task is to take a visual scene description and turn it into a short, impactful narration script (1-2 sentences).
- The tone should match the project theme.
- Avoid describing what we already see (e.g., don't say "the camera pans").
- Focus on the story, the underlying emotion, or the significance of the moment.
- Keep it concise and cinematic.
- IMPORTANT: The narration script MUST be written in ${input.language}.`;

    const userPrompt = `Project Theme: ${input.projectTheme || 'Cinematic Story'}
Scene Title: ${input.sceneTitle}
Visual Description: ${input.sceneDescription}
Target Language: ${input.language}

Write a 1-sentence narration script for this scene in ${input.language}.`;

    let attempts = 0;
    const maxAttempts = 3;
    let lastError: any;

    while (attempts < maxAttempts) {
      try {
        attempts++;
        const response = await ai.generate({
          model: 'vertexai/gemini-2.5-flash',
          prompt: userPrompt,
          system: systemPrompt,
        });

        return {
          script: response.text,
        };
      } catch (error: any) {
        lastError = error;
        console.warn(`[v0] Narration generation attempt ${attempts} failed: ${error.message}`);
        if (attempts < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2s before retry
          continue;
        }
      }
    }

    throw lastError;
  }
);
