const { v1beta1 } = require('@google-cloud/aiplatform');
const client = new v1beta1.ModelGardenServiceClient();

console.log('ModelGardenServiceClient methods:', Object.keys(client.innerApiCalls || {}));
if (client.operationsClient) {
    console.log('operationsClient exists in ModelGardenServiceClient');
}
