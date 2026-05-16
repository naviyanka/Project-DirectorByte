const { Storage } = require('@google-cloud/storage');
const path = require('path');

async function listBuckets() {
  try {
    const serviceAccountPath = path.resolve('./service-account.json');
    const storage = new Storage({
      keyFilename: serviceAccountPath,
    });

    console.log('Listing buckets...');
    const [buckets] = await storage.getBuckets();
    console.log('Buckets found:');
    buckets.forEach(b => console.log(' -', b.name));
  } catch (error) {
    console.error('Error listing buckets:');
    console.error(error.message);
  }
}

listBuckets();
