import fetch from 'node-fetch';
import crypto from 'crypto';
import pool from '../config/db.js';

/**
 * Creates a signature for the webhook payload
 * @param {object} payload - The webhook payload
 * @param {string} secret - The webhook secret
 * @returns {string} - The HMAC signature
 */
export const createSignature = (payload, secret) => {
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(JSON.stringify(payload));
  return hmac.digest('hex');
};

/**
 * Sends a webhook notification
 * @param {number} webhookId - The ID of the webhook configuration
 * @param {string} event - The event type
 * @param {object} payload - The webhook payload
 */
export const sendWebhookNotification = async (webhookId, event, payload) => {
  try {
    // Get webhook configuration
    const [webhooks] = await pool.execute(
      'SELECT * FROM webhooks WHERE id = ? AND is_active = TRUE',
      [webhookId]
    );

    if (webhooks.length === 0) {
      console.error(`Webhook ID ${webhookId} not found or not active`);
      return;
    }

    const webhook = webhooks[0];
    
    // Check if webhook subscribes to this event
    const events = JSON.parse(webhook.events);
    if (!events.includes(event)) {
      return; // Webhook doesn't subscribe to this event
    }

    // Create webhook event record
    const [result] = await pool.execute(
      'INSERT INTO webhook_events (webhook_id, event_type, payload, status) VALUES (?, ?, ?, ?)',
      [webhookId, event, JSON.stringify(payload), 'pending']
    );

    const eventId = result.insertId;

    // Create signature
    const signature = createSignature(payload, webhook.secret);

    // Send the webhook
    const response = await fetch(webhook.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Signature': signature,
        'X-Webhook-Event': event
      },
      body: JSON.stringify(payload)
    });

    // Update webhook event record
    const status = response.ok ? 'success' : 'failed';
    await pool.execute(
      'UPDATE webhook_events SET status = ?, response_status = ?, response_body = ?, attempts = attempts + 1 WHERE id = ?',
      [status, response.status, await response.text(), eventId]
    );

    return { success: response.ok };
  } catch (error) {
    console.error('Webhook notification error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Notify all webhooks for a specific event
 * @param {string} event - The event type
 * @param {object} payload - The webhook payload
 */
export const notifyAllWebhooks = async (event, payload) => {
  try {
    // Get all active webhooks that subscribe to this event
    const [webhooks] = await pool.execute(
      'SELECT * FROM webhooks WHERE is_active = TRUE AND JSON_CONTAINS(events, ?)',
      [JSON.stringify(event)]
    );

    const promises = webhooks.map(webhook => 
      sendWebhookNotification(webhook.id, event, payload)
    );
    
    return Promise.all(promises);
  } catch (error) {
    console.error('Notify all webhooks error:', error);
    return [];
  }
};

/**
 * Retry failed webhook deliveries
 * @param {number} maxAttempts - Maximum number of delivery attempts
 */
export const retryFailedWebhooks = async (maxAttempts = 3) => {
  try {
    // Get failed webhook events with fewer than maxAttempts
    const [events] = await pool.execute(
      'SELECT * FROM webhook_events WHERE status = "failed" AND attempts < ?',
      [maxAttempts]
    );

    for (const event of events) {
      // Get webhook configuration
      const [webhooks] = await pool.execute(
        'SELECT * FROM webhooks WHERE id = ? AND is_active = TRUE',
        [event.webhook_id]
      );

      if (webhooks.length === 0) continue;
      
      const webhook = webhooks[0];
      const payload = JSON.parse(event.payload);
      
      // Create signature
      const signature = createSignature(payload, webhook.secret);

      try {
        // Retry sending the webhook
        const response = await fetch(webhook.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Webhook-Signature': signature,
            'X-Webhook-Event': event.event_type
          },
          body: JSON.stringify(payload)
        });

        // Update webhook event record
        const status = response.ok ? 'success' : 'failed';
        await pool.execute(
          'UPDATE webhook_events SET status = ?, response_status = ?, response_body = ?, attempts = attempts + 1 WHERE id = ?',
          [status, response.status, await response.text(), event.id]
        );
      } catch (error) {
        // Update attempt count even if it fails
        await pool.execute(
          'UPDATE webhook_events SET attempts = attempts + 1 WHERE id = ?',
          [event.id]
        );
      }
    }
  } catch (error) {
    console.error('Retry failed webhooks error:', error);
  }
}; 