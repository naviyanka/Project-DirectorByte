const { v1beta1 } = require('@google-cloud/aiplatform');
const client = new v1beta1.ModelServiceClient();

if (client.operationsClient) {
    console.log('innerApiCalls keys:', Object.keys(client.operationsClient.innerApiCalls));
}
