const fetch = require('node-fetch');
const { GoogleAuth } = require('google-auth-library');
const path = require('path');

async function testPoll() {
  const serviceAccountPath = path.resolve('./service-account.json');
  const auth = new GoogleAuth({
    keyFile: serviceAccountPath,
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
  const client = await auth.getClient();
  const token = (await client.getAccessToken()).token;

  const project = 'directorbyte-dev';
  const location = 'us-central1';
  const modelId = 'veo-3.1-generate-001';
  const opId = '372fb81f-6a08-4980-8f18-a49ab2c2158e';

  const urls = [
    `https://${location}-aiplatform.googleapis.com/v1beta1/projects/${project}/locations/${location}/publishers/google/models/${modelId}/operations/${opId}`,
    `https://${location}-aiplatform.googleapis.com/v1beta1/projects/${project}/locations/${location}/publishers/google/models/${modelId}:getOperation?operationId=${opId}`,
    `https://${location}-aiplatform.googleapis.com/v1beta1/projects/${project}/locations/${location}/publishers/google/operations/${opId}`,
  ];

  for (const url of urls) {
    console.log(`Testing URL: ${url}`);
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const body = await res.text();
    console.log(`Status: ${res.status}`);
    console.log(`Body: ${body.substring(0, 200)}...`);
    console.log('---');
  }
}

testPoll();
