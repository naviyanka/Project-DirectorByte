const { v1 } = require('@google-cloud/aiplatform');
const client = new v1.EndpointServiceClient();

console.log('EndpointServiceClient.getOperation type:', typeof client.getOperation);
