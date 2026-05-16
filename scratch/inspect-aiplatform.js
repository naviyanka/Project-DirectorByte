const aiplatform = require('@google-cloud/aiplatform');

console.log('Top-level keys:', Object.keys(aiplatform));
if (aiplatform.v1) {
    console.log('v1 keys:', Object.keys(aiplatform.v1));
    console.log('OperationsClient:', typeof aiplatform.v1.OperationsClient);
} else {
    console.log('v1 not found');
}
