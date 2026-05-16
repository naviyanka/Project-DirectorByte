import { PubSub } from '@google-cloud/pubsub';
import * as path from 'path';

const project = process.env.GOOGLE_CLOUD_PROJECT;
const serviceAccountPath = path.resolve('./service-account.json');

if (!project) {
  throw new Error('GOOGLE_CLOUD_PROJECT environment variable is not set');
}

// Initialize Pub/Sub client
export const pubsub = new PubSub({
  projectId: project,
  keyFilename: serviceAccountPath,
});

export const TOPICS = {
  VIDEO_GENERATION_JOBS: 'video-generation-jobs',
  IMAGE_GENERATION_JOBS: 'image-generation-jobs',
  QUALITY_REVIEW_JOBS: 'quality-review-jobs',
} as const;

/**
 * Publish a message to a topic
 */
export async function publishMessage(
  topicName: string,
  data: Record<string, any>
): Promise<string> {
  const topic = pubsub.topic(topicName);
  
  // Ensure topic exists
  const [exists] = await topic.exists();
  if (!exists) {
    console.log(`[Pub/Sub] Creating missing topic: ${topicName}`);
    await topic.create();
  }

  const messageId = await topic.publish(Buffer.from(JSON.stringify(data)));
  console.log(`[Pub/Sub] Message ${messageId} published to topic ${topicName}`);
  return messageId;
}

/**
 * Create a subscription to a topic
 */
export async function createSubscription(
  topicName: string,
  subscriptionName: string
): Promise<void> {
  const topic = pubsub.topic(topicName);
  const subscription = topic.subscription(subscriptionName);

  const exists = await subscription.exists();
  if (!exists[0]) {
    await topic.createSubscription(subscriptionName);
    console.log(`[Pub/Sub] Subscription ${subscriptionName} created for topic ${topicName}`);
  }
}

/**
 * Setup message handler for a subscription
 */
export function setupSubscriptionListener(
  subscriptionName: string,
  handler: (message: any) => Promise<void>
): void {
  const subscription = pubsub.subscription(subscriptionName);

  subscription.on('message', async (message: any) => {
    try {
      const data = JSON.parse(message.data.toString());
      await handler(data);
      message.ack();
    } catch (error) {
      console.error('[Pub/Sub] Error processing message:', error);
      message.nack(); // Re-queue for retry
    }
  });

  subscription.on('error', (error: any) => {
    console.error('[Pub/Sub] Subscription error:', error);
  });
}
