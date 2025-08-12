import pool from '../config/db.js';
import crypto from 'crypto';
import { sendWebhookNotification } from '../services/webhookService.js';

// @desc    Get all webhook configurations
// @route   GET /api/webhooks
// @access  Admin
export const getWebhooks = async (req, res) => {
  try {
    const [webhooks] = await pool.execute('SELECT * FROM webhooks ORDER BY created_at DESC');
    
    return res.status(200).json({
      success: true,
      count: webhooks.length,
      data: webhooks
    });
  } catch (error) {
    console.error('Get webhooks error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get webhook by ID
// @route   GET /api/webhooks/:id
// @access  Admin
export const getWebhookById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const [webhooks] = await pool.execute(
      'SELECT * FROM webhooks WHERE id = ?',
      [id]
    );
    
    if (webhooks.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Webhook not found'
      });
    }
    
    return res.status(200).json({
      success: true,
      data: webhooks[0]
    });
  } catch (error) {
    console.error('Get webhook by ID error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Create a new webhook
// @route   POST /api/webhooks
// @access  Admin
export const createWebhook = async (req, res) => {
  try {
    const { name, url, events, isActive = true } = req.body;
    
    // Validate required fields
    if (!name || !url || !events || !Array.isArray(events)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, url, and events array'
      });
    }
    
    // Generate webhook secret
    const secret = crypto.randomBytes(32).toString('hex');
    
    // Insert webhook
    const [result] = await pool.execute(
      'INSERT INTO webhooks (name, url, secret, events, is_active) VALUES (?, ?, ?, ?, ?)',
      [name, url, secret, JSON.stringify(events), isActive]
    );
    
    if (result.affectedRows > 0) {
      const [insertedWebhook] = await pool.execute(
        'SELECT * FROM webhooks WHERE id = ?',
        [result.insertId]
      );
      
      return res.status(201).json({
        success: true,
        data: insertedWebhook[0]
      });
    } else {
      throw new Error('Failed to create webhook');
    }
  } catch (error) {
    console.error('Create webhook error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Update a webhook
// @route   PUT /api/webhooks/:id
// @access  Admin
export const updateWebhook = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, url, events, isActive } = req.body;
    
    // Get current webhook
    const [webhooks] = await pool.execute(
      'SELECT * FROM webhooks WHERE id = ?',
      [id]
    );
    
    if (webhooks.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Webhook not found'
      });
    }
    
    const webhook = webhooks[0];
    
    // Update webhook
    const [result] = await pool.execute(
      `UPDATE webhooks SET 
         name = ?, 
         url = ?, 
         events = ?,
         is_active = ?
       WHERE id = ?`,
      [
        name || webhook.name,
        url || webhook.url,
        events ? JSON.stringify(events) : webhook.events,
        isActive !== undefined ? isActive : webhook.is_active,
        id
      ]
    );
    
    if (result.affectedRows > 0) {
      const [updatedWebhook] = await pool.execute(
        'SELECT * FROM webhooks WHERE id = ?',
        [id]
      );
      
      return res.status(200).json({
        success: true,
        data: updatedWebhook[0]
      });
    } else {
      throw new Error('Failed to update webhook');
    }
  } catch (error) {
    console.error('Update webhook error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Delete a webhook
// @route   DELETE /api/webhooks/:id
// @access  Admin
export const deleteWebhook = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if webhook exists
    const [webhooks] = await pool.execute(
      'SELECT * FROM webhooks WHERE id = ?',
      [id]
    );
    
    if (webhooks.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Webhook not found'
      });
    }
    
    // Delete webhook
    const [result] = await pool.execute(
      'DELETE FROM webhooks WHERE id = ?',
      [id]
    );
    
    if (result.affectedRows > 0) {
      return res.status(200).json({
        success: true,
        message: 'Webhook deleted successfully'
      });
    } else {
      throw new Error('Failed to delete webhook');
    }
  } catch (error) {
    console.error('Delete webhook error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get webhook event logs
// @route   GET /api/webhooks/:id/events
// @access  Admin
export const getWebhookEvents = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.query;
    
    let query = 'SELECT * FROM webhook_events WHERE webhook_id = ?';
    const queryParams = [id];
    
    if (status) {
      query += ' AND status = ?';
      queryParams.push(status);
    }
    
    query += ' ORDER BY created_at DESC LIMIT 100';
    
    const [events] = await pool.execute(query, queryParams);
    
    return res.status(200).json({
      success: true,
      count: events.length,
      data: events
    });
  } catch (error) {
    console.error('Get webhook events error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Send a test webhook notification
// @route   POST /api/webhooks/:id/test
// @access  Admin
export const testWebhook = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get webhook
    const [webhooks] = await pool.execute(
      'SELECT * FROM webhooks WHERE id = ?',
      [id]
    );
    
    if (webhooks.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Webhook not found'
      });
    }
    
    // Send test notification
    const testPayload = {
      event: 'test',
      timestamp: new Date().toISOString(),
      data: {
        message: 'This is a test webhook notification'
      }
    };
    
    const result = await sendWebhookNotification(id, 'test', testPayload);
    
    return res.status(200).json({
      success: true,
      message: 'Test webhook notification sent',
      result
    });
  } catch (error) {
    console.error('Test webhook error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
}; 