const { v1beta1 } = require('@google-cloud/aiplatform');
const path = require('path');

async function testPoll() {
  const serviceAccountPath = path.resolve('./service-account.json');
  
  const client = new v1beta1.ModelServiceClient({
    apiEndpoint: 'us-central1-aiplatform.googleapis.com',
    keyFilename: serviceAccountPath
  });

  const opName = 'projects/directorbyte-dev/locations/us-central1/publishers/google/models/veo-3.1-generate-001/operations/372fb81f-6a08-4980-8f18-a49ab2c2158e';

  try {
    console.log('Polling via ModelServiceClient.operationsClient.getOperation...');
    const [operation] = await client.operationsClient.getOperation({ name: opName });
    console.log('Success! Operation:', JSON.stringify(operation, null, 2));
  } catch (error) {
    console.error('Failed SDK poll:', error.message);
    if (error.code) console.error('Error code:', error.code);
  }
}

testPoll();
