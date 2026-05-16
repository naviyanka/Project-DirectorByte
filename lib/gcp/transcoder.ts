'use server';

import { GoogleAuth } from 'google-auth-library';
import * as path from 'path';

/**
 * Stitch scenes and add background music using Google Cloud Transcoder API
 */
export async function createStitchJob(
  projectId: string,
  sceneVideos: string[], // Array of GCS URLs (gs://bucket/path/video.mp4)
  sceneAudios: string[], // Array of GCS URLs (gs://bucket/path/voiceover.mp3)
  musicUrl: string,      // GCS URL for background music
  outputUri: string      // GCS URI for the output (gs://bucket/path/final.mp4)
) {
  try {
    const keyPath = path.resolve(process.cwd(), 'service-account.json');
    const auth = new GoogleAuth({
      keyFile: keyPath,
      scopes: 'https://www.googleapis.com/auth/cloud-platform',
    });
    
    const client = await auth.getClient();
    const token = await client.getAccessToken();
    const project = await auth.getProjectId();
    const location = 'us-central1';

    console.log(`[v0] Creating Transcoder Job for project ${projectId}...`);

    // Build the inputs list
    const inputs = [];
    const editList = [];
    
    // Add background music as the first input (Key: music) if provided
    if (musicUrl && musicUrl.length > 0) {
      inputs.push({ key: 'music', uri: musicUrl });
    }

    // Add scenes
    let currentTime = 0;
    for (let i = 0; i < sceneVideos.length; i++) {
        const videoKey = `video_${i}`;
        const audioKey = `audio_${i}`;
        
        inputs.push({ key: videoKey, uri: sceneVideos[i] });
        
        const atomInputs = [videoKey];
        if (sceneAudios[i]) {
            inputs.push({ key: audioKey, uri: sceneAudios[i] });
            atomInputs.push(audioKey);
        }

        // Create an atom for this scene
        editList.push({
            key: `atom_${i}`,
            inputs: atomInputs,
            startTimeOffset: '0s',
            endTimeOffset: '7.5s', // Using 7.5s as a safe buffer (our target is 8s)
        });
    }

    const jobConfig = {
      config: {
        inputs: inputs,
        editList: editList,
        elementaryStreams: [
          {
            key: 'video_stream',
            videoStream: {
              h264: {
                heightPixels: 720,
                widthPixels: 1280,
                bitrateBps: 2500000,
                frameRate: 30,
              },
            },
          },
          {
            key: 'audio_stream',
            audioStream: {
              codec: 'aac',
              bitrateBps: 128000,
            },
          },
        ],
        muxStreams: [
          {
            key: 'final_output',
            container: 'mp4',
            elementaryStreams: ['video_stream', 'audio_stream'],
          },
        ],
      },
      outputUri: outputUri,
    };

    const response = await fetch(
      `https://transcoder.googleapis.com/v1/projects/${project}/locations/${location}/jobs`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(jobConfig),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Transcoder API Error: ${JSON.stringify(errorData)}`);
    }

    const job = await response.json();
    console.log(`[v0] Transcoder job created: ${job.name}`);
    return job;
  } catch (error) {
    console.error('[v0] Failed to create Transcoder job:', error);
    throw error;
  }
}
