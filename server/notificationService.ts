import { MailService } from '@sendgrid/mail';
import { storage } from './storage';
import type { InsertNotification, SystemEvent } from '@shared/schema';

interface EmailParams {
  to: string;
  from: string;
  subject: string;
  text?: string;
  html?: string;
}

interface WebhookPayload {
  event: string;
  data: any;
  timestamp: Date;
  source: string;
}

export class NotificationService {
  private mailService?: MailService;

  constructor() {
    if (process.env.SENDGRID_API_KEY) {
      this.mailService = new MailService();
      this.mailService.setApiKey(process.env.SENDGRID_API_KEY);
    }
  }

  async sendEmail(params: EmailParams): Promise<boolean> {
    if (!this.mailService) {
      console.warn('SendGrid API key not configured');
      return false;
    }

    try {
      await this.mailService.send({
        to: params.to,
        from: params.from,
        subject: params.subject,
        text: params.text,
        html: params.html,
      });
      return true;
    } catch (error) {
      console.error('SendGrid email error:', error);
      return false;
    }
  }

  async sendSystemAlert(event: SystemEvent): Promise<void> {
    const alertEmail = process.env.ALERT_EMAIL || 'admin@mydevteam.com';
    
    const emailNotification: InsertNotification = {
      type: 'email',
      recipient: alertEmail,
      subject: `System Alert: ${event.type}`,
      message: this.formatSystemEventMessage(event),
      metadata: { eventId: event.id || 'unknown' },
    };

    const notification = await storage.createNotification(emailNotification);
    
    const success = await this.sendEmail({
      to: alertEmail,
      from: 'alerts@mydevteam.com',
      subject: emailNotification.subject!,
      html: this.generateSystemEventHTML(event),
      text: emailNotification.message,
    });

    await storage.updateNotificationStatus(
      notification.id, 
      success ? 'sent' : 'failed',
      success ? undefined : 'Failed to send email'
    );
  }

  async triggerWebhooks(event: string, data: any): Promise<void> {
    const webhooks = await storage.getActiveWebhooks(event);
    
    const payload: WebhookPayload = {
      event,
      data,
      timestamp: new Date(),
      source: 'devhub-api',
    };

    for (const webhook of webhooks) {
      try {
        const response = await fetch(webhook.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-DevHub-Event': event,
            'X-DevHub-Signature': webhook.secret ? this.generateSignature(payload, webhook.secret) : '',
          },
          body: JSON.stringify(payload),
        });

        const success = response.ok;
        await storage.updateWebhookStats(webhook.id, success);

        // Log webhook execution
        await storage.createSystemEvent({
          type: 'webhook_triggered',
          source: 'notification_service',
          data: {
            webhookId: webhook.id,
            event,
            success,
            responseStatus: response.status,
          },
          severity: success ? 'info' : 'warning',
        });

      } catch (error) {
        await storage.updateWebhookStats(webhook.id, false);
        console.error(`Webhook ${webhook.id} failed:`, error);
      }
    }
  }

  async processNotificationQueue(): Promise<void> {
    const pendingNotifications = await storage.getPendingNotifications();
    
    for (const notification of pendingNotifications) {
      try {
        let success = false;
        
        switch (notification.type) {
          case 'email':
            success = await this.sendEmail({
              to: notification.recipient,
              from: 'noreply@mydevteam.com',
              subject: notification.subject || 'DevHub Notification',
              text: notification.message,
            });
            break;
            
          case 'webhook':
            // Handle webhook notifications
            const webhookData = notification.metadata as any;
            const response = await fetch(notification.recipient, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ message: notification.message, ...webhookData }),
            });
            success = response.ok;
            break;
            
          default:
            console.warn(`Unknown notification type: ${notification.type}`);
            success = false;
        }

        await storage.updateNotificationStatus(
          notification.id,
          success ? 'sent' : 'failed',
          success ? undefined : 'Processing failed'
        );

      } catch (error) {
        await storage.updateNotificationStatus(
          notification.id,
          'failed',
          error instanceof Error ? error.message : 'Unknown error'
        );
      }
    }
  }

  private formatSystemEventMessage(event: SystemEvent): string {
    return `Event: ${event.type}
Source: ${event.source}
Severity: ${event.severity || 'info'}
Time: ${event.createdAt || new Date().toISOString()}
Data: ${JSON.stringify(event.data, null, 2)}`;
  }

  private generateSystemEventHTML(event: SystemEvent): string {
    return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #e11d48;">System Alert</h2>
      <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin: 16px 0;">
        <p><strong>Event Type:</strong> ${event.type}</p>
        <p><strong>Source:</strong> ${event.source}</p>
        <p><strong>Severity:</strong> <span style="color: ${this.getSeverityColor(event.severity || 'info')}">${event.severity || 'info'}</span></p>
        <p><strong>Time:</strong> ${event.createdAt || new Date().toISOString()}</p>
        ${event.data ? `<p><strong>Data:</strong></p><pre style="background: #f1f5f9; padding: 12px; border-radius: 4px; overflow-x: auto;"><code>${JSON.stringify(event.data, null, 2)}</code></pre>` : ''}
      </div>
      <p style="color: #64748b; font-size: 14px;">This alert was generated automatically by DevHub System Monitor.</p>
    </div>
    `;
  }

  private getSeverityColor(severity: string): string {
    switch (severity) {
      case 'critical': return '#dc2626';
      case 'error': return '#ea580c';
      case 'warning': return '#d97706';
      case 'info': return '#0ea5e9';
      default: return '#64748b';
    }
  }

  private generateSignature(payload: WebhookPayload, secret: string): string {
    const crypto = require('crypto');
    return crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payload))
      .digest('hex');
  }
}

export const notificationService = new NotificationService();

// Process notification queue every 30 seconds
setInterval(() => {
  notificationService.processNotificationQueue().catch(console.error);
}, 30000);