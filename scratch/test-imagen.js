const { PredictionServiceClient, helpers } = require('@google-cloud/aiplatform');
const path = require('path');

async function testImagen() {
  try {
    const projectId = 'directorbyte-dev';
    const location = 'us-central1';
    const modelId = 'imagen-3.0-generate-002'; // Updated ID
    const serviceAccountPath = path.resolve('./service-account.json');

    const client = new PredictionServiceClient({
      apiEndpoint: `${location}-aiplatform.googleapis.com`,
      keyFilename: serviceAccountPath,
    });

    const endpoint = `projects/${projectId}/locations/${location}/publishers/google/models/${modelId}`;
    
    const instance = helpers.toValue({
      prompt: 'A beautiful sunset over the Ganges river in Varanasi, cinematic style.',
    });

    const parameters = helpers.toValue({
      sampleCount: 1,
      aspectRatio: '16:9',
      addWatermark: false,
    });

    const request = {
      endpoint,
      instances: [instance],
      parameters: parameters,
    };

    console.log('Sending prediction request for model:', modelId);
    const [response] = await client.predict(request);
    
    console.log('Response received!');
    const predictions = response.predictions;
    if (predictions && predictions.length > 0) {
      console.log('Image generated successfully!');
      // Inspect structure
      console.log('Prediction Structure Keys:', Object.keys(predictions[0].structValue.fields));
    } else {
      console.log('No predictions returned.');
    }
  } catch (error) {
    console.error('Error testing Imagen:');
    console.error('Message:', error.message);
  }
}

testImagen();
