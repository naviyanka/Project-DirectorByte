const { v1 } = require('@google-cloud/aiplatform');
const client = new v1.PredictionServiceClient();

console.log('getOperation type:', typeof client.getOperation);
if (client.getOperation) {
    console.log('getOperation exists on PredictionServiceClient');
}
