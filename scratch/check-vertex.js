const { VertexAI } = require('@google-cloud/vertexai');
const vertex = new VertexAI({ project: 'directorbyte-dev', location: 'us-central1' });

console.log('VertexAI keys:', Object.keys(vertex));
// Check if it has a way to get operations
