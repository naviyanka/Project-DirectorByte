const { v1 } = require('@google-cloud/aiplatform');
const client = new v1.PredictionServiceClient();

console.log('Client keys:', Object.keys(client));
if (client.operationsClient) {
    console.log('Found operationsClient on PredictionServiceClient instance');
} else {
    console.log('No operationsClient on PredictionServiceClient instance');
}
