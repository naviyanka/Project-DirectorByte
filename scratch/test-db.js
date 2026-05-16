const admin = require('firebase-admin');
const path = require('path');

async function testConnection() {
  try {
    const serviceAccountPath = path.resolve('./service-account.json');
    const serviceAccount = require(serviceAccountPath);
    console.log('Service Account Project ID:', serviceAccount.project_id);
    
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccountPath),
      });
    }

    const db = admin.firestore();
    
    console.log('Attempting to list collections...');
    const collections = await db.listCollections();
    console.log('Success! Found', collections.length, 'collections:');
    collections.forEach(c => console.log(' -', c.id));

    console.log('Attempting to get projects collection...');
    const snapshot = await db.collection('projects').limit(1).get();
    console.log('Projects count:', snapshot.size);

  } catch (error) {
    console.error('Error testing connection:');
    console.error(error.message);
    console.error('Code:', error.code);
    if (error.stack) console.error(error.stack);
  }
}

testConnection();
