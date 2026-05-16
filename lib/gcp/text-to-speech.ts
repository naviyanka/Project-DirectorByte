'use server';

import { storage, BUCKETS } from './storage';
import * as path from 'path';

import { GoogleAuth } from 'google-auth-library';

/**
 * Get language code and a premium voice name for a given language
 */
function getVoiceForLanguage(language: string): { languageCode: string; name: string } {
  const map: Record<string, { languageCode: string; name: string }> = {
    'English': { languageCode: 'en-US', name: 'en-US-Neural2-F' },
    'Hindi': { languageCode: 'hi-IN', name: 'hi-IN-Neural2-A' },
    'Punjabi': { languageCode: 'pa-IN', name: 'pa-IN-Wavenet-A' },
    'Spanish': { languageCode: 'es-ES', name: 'es-ES-Neural2-C' },
    'French': { languageCode: 'fr-FR', name: 'fr-FR-Neural2-B' },
    'Japanese': { languageCode: 'ja-JP', name: 'ja-JP-Neural2-B' },
  };
  return map[language] || map['English'];
}

/**
 * Convert text to speech and upload to GCS using the REST API
 */
export async function generateVoiceover(
  projectId: string,
  sceneId: string,
  text: string,
  language: string = 'English'
): Promise<string> {
  try {
    const { languageCode, name } = getVoiceForLanguage(language);
    const keyPath = path.resolve(process.cwd(), 'service-account.json');
    const auth = new GoogleAuth({
      keyFile: keyPath,
      scopes: 'https://www.googleapis.com/auth/cloud-platform',
    });
    
    const client = await auth.getClient();
    const token = await client.getAccessToken();

    console.log(`[v0] Generating ${language} voiceover (REST) for scene ${sceneId}...`);

    const response = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: { text },
        voice: { languageCode, name },
        audioConfig: { audioEncoding: 'MP3' },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Google TTS REST Error: ${JSON.stringify(errorData)}`);
    }

    const data: any = await response.json();
    const buffer = Buffer.from(data.audioContent, 'base64');
    const destination = `${projectId}/${sceneId}/voiceover.mp3`;

    // Upload to GCS
    const bucket = storage.bucket(BUCKETS.VIDEOS);
    const file = bucket.file(destination);
    
    await file.save(buffer, {
      metadata: { contentType: 'audio/mpeg' },
      resumable: false
    });

    try {
      await file.makePublic();
    } catch (e) {
      console.warn('[v0] Could not make audio public (uniform bucket access?), proceeding...');
    }

    const publicUrl = `https://storage.googleapis.com/${BUCKETS.VIDEOS}/${destination}`;
    console.log(`[v0] Voiceover saved to: ${publicUrl}`);
    
    return publicUrl;
  } catch (error: any) {
    console.error('[v0] TTS Generation failed deeply:', JSON.stringify(error, null, 2));
    console.error('[v0] TTS Error Message:', error.message);
    throw error;
  }
}
