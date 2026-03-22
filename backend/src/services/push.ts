import webpush from 'web-push';
import * as store from './store';

// Configure VAPID keys
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || '';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:admin@example.com';

if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  console.log('✅ Web Push configured with VAPID keys');
} else {
  console.warn('⚠️  VAPID keys not configured — push notifications disabled');
}

export function getPublicKey(): string {
  return VAPID_PUBLIC_KEY;
}

export function addSubscription(sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
  store.addPushSubscription(sub);
}

export function removeSubscription(endpoint: string) {
  store.removePushSubscription(endpoint);
}

export async function sendToAll(payload: { title: string; body: string; icon?: string; badge?: string; tag?: string; requireInteraction?: boolean; data?: Record<string, unknown> }) {
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    console.warn('⚠️  Cannot send push — VAPID keys not configured');
    return;
  }

  const subscriptions = store.getPushSubscriptions();
  console.log(`📨 Sending push notification to ${subscriptions.length} subscription(s)`);

  const results = await Promise.allSettled(
    subscriptions.map(async (sub) => {
      try {
        console.log(`  📤 Sending to: ${sub.endpoint.slice(0, 80)}...`);
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          JSON.stringify(payload)
        );
        console.log(`  ✅ Push sent successfully`);
      } catch (err: any) {
        console.error(`  ❌ Push failed: status=${err.statusCode}, body=${err.body}, message=${err.message}`);
        // 410 Gone or 404 means subscription expired — remove it
        if (err.statusCode === 410 || err.statusCode === 404) {
          console.log(`  🗑️  Removing expired subscription: ${sub.endpoint.slice(0, 60)}...`);
          store.removePushSubscription(sub.endpoint);
        } else {
          throw err;
        }
      }
    })
  );

  const failed = results.filter(r => r.status === 'rejected');
  if (failed.length > 0) {
    console.warn(`  ⚠️  ${failed.length} push notification(s) failed`);
    failed.forEach((f) => {
      if (f.status === 'rejected') console.error(`    Reason:`, f.reason);
    });
  }
}
