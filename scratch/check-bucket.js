const { Storage } = require('@google-cloud/storage');
const path = require('path');

async function checkBucket() {
  try {
    const serviceAccountPath = path.resolve('./service-account.json');
    const storage = new Storage({
      keyFilename: serviceAccountPath,
    });
    const bucketName = 'project-directorbyte.firebasestorage.app';
    const bucket = storage.bucket(bucketName);
    const [exists] = await bucket.exists();
    console.log(`Bucket ${bucketName} exists: ${exists}`);
  } catch (error) {
    console.error('Error checking bucket:');
    console.error(error.message);
  }
}

checkBucket();
