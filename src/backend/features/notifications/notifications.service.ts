import { sendEmailNotification } from './email-notification';
import type { SignupNotification } from './notification.types';
import { sendWhatsappNotification } from './whatsapp-notification';

/** Dispatch signup notifications to every configured channel independently. */
export async function sendNotifications(notification: SignupNotification): Promise<void> {
  const results = await Promise.allSettled([
    sendEmailNotification(notification),
    sendWhatsappNotification(notification),
  ]);

  const channels = ['email', 'whatsapp'];
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      console.error(`Failed to send ${channels[index]} signup notification`, {
        error: result.reason,
      });
    }
  });
}
