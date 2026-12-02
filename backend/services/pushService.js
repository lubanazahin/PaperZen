import * as webpush from "web-push";
import PushSubscription from "../models/PushSubscription.js";

let vapidInitialized = false;

const ensureVapid = () => {
  if (vapidInitialized) return;
  const pub = process.env.VAPID_PUBLIC;
  const priv = process.env.VAPID_PRIVATE;
  const email = process.env.VAPID_EMAIL || "mailto:admin@paperzen.app";

  if (!pub || !priv) {
    throw new Error(
      "VAPID_PUBLIC and VAPID_PRIVATE must be set in .env — run: npx web-push generate-vapid-keys"
    );
  }

  webpush.setVapidDetails(email, pub, priv);
  vapidInitialized = true;
};

/**
 * Send a push notification to all subscriptions belonging to a user.
 * Automatically removes expired (410/404) subscriptions.
 *
 * @param {string|ObjectId} userId
 * @param {{ title: string, body: string, url?: string }} payload
 */
export const sendToUser = async (userId, payload) => {
  ensureVapid();

  const subs = await PushSubscription.find({ user: userId });
  if (!subs.length) return;

  const payloadStr = JSON.stringify(payload);

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
          },
          payloadStr
        );
      } catch (err) {
        // 410 Gone or 404 Not Found means the subscription is expired
        if (err.statusCode === 410 || err.statusCode === 404) {
          await PushSubscription.findByIdAndDelete(sub._id);
        } else {
          console.error(`Push failed for sub ${sub._id}:`, err.message);
        }
      }
    })
  );
};
