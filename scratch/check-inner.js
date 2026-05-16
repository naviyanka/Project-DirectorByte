const { v1beta1 } = require('@google-cloud/aiplatform');
const client = new v1beta1.PredictionServiceClient();

if (client.innerApiCalls && client.innerApiCalls.getOperation) {
    console.log('getOperation exists in PredictionServiceClient.innerApiCalls');
} else {
    console.log('getOperation NOT found in PredictionServiceClient.innerApiCalls');
}
