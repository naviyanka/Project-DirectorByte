import { VertexAI } from '@google-cloud/vertexai';
import { v1beta1, helpers } from '@google-cloud/aiplatform';
import * as path from 'path';

const { PredictionServiceClient, ModelServiceClient } = v1beta1;

const project = process.env.GOOGLE_CLOUD_PROJECT;
const location = process.env.VERTEX_AI_LOCATION || 'us-central1';
const serviceAccountPath = path.resolve('./service-account.json');

if (!project) {
  throw new Error('GOOGLE_CLOUD_PROJECT environment variable is not set');
}

// Initialize Vertex AI client
export const vertexAI = new VertexAI({
  project: project,
  location: location,
  apiEndpoint: `${location}-aiplatform.googleapis.com`,
  googleAuthOptions: {
    keyFilename: serviceAccountPath,
  },
});

// Initialize Prediction Service Client for specialized models (Imagen, Veo)
export const predictionServiceClient = new PredictionServiceClient({
  apiEndpoint: `${location}-aiplatform.googleapis.com`,
  project,
  location,
  keyFilename: serviceAccountPath,
});

// Use ModelServiceClient for checking Long Running Operations (LROs)
export const modelServiceClient = new ModelServiceClient({
  apiEndpoint: 'aiplatform.googleapis.com',
  project,
  location,
  keyFilename: serviceAccountPath,
});

export { helpers };

// Model IDs
export const MODELS = {
  GEMINI_2_0_FLASH: 'gemini-2.0-flash',
  GEMINI_1_5_PRO: 'gemini-1.5-pro',
  GEMINI_1_5_FLASH: 'gemini-1.5-flash',
  IMAGEN_3: 'imagen-3.0-generate-002',
  VEO_1: 'veo-3.1-generate-001',
} as const;

// Initialize generative models
export const geminiModel = vertexAI.getGenerativeModel({
  model: MODELS.GEMINI_2_0_FLASH,
});

export const imagenModel = vertexAI.getGenerativeModel({
  model: MODELS.IMAGEN_3,
});
