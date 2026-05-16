const { v1 } = require('@google-cloud/aiplatform');
const client = new v1.ModelServiceClient();

console.log('ModelServiceClient.getOperation type:', typeof client.getOperation);
