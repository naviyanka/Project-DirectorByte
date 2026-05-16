const { PubSub } = require('@google-cloud/pubsub');
const path = require('path');

async function checkTopics() {
  try {
    const serviceAccountPath = path.resolve('./service-account.json');
    const pubsub = new PubSub({
      keyFilename: serviceAccountPath,
    });

    const topicName = 'video-generation-jobs';
    console.log(`Checking topic: ${topicName}`);
    const [exists] = await pubsub.topic(topicName).exists();
    console.log(`Topic exists: ${exists}`);
    
    if (!exists) {
        console.log('Available topics:');
        const [topics] = await pubsub.getTopics();
        topics.forEach(t => console.log(' -', t.name));
    }
  } catch (error) {
    console.error('Error checking topics:');
    console.error(error.message);
  }
}

checkTopics();
