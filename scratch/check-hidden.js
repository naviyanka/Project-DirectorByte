const { v1beta1 } = require('@google-cloud/aiplatform');
const client = new v1beta1.ModelServiceClient();

console.log('operationsClient exists:', !!client.operationsClient);
if (client.operationsClient) {
    console.log('operationsClient keys:', Object.keys(client.operationsClient));
}
