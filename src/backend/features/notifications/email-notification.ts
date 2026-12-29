import { getAdminNotificationEmail } from '@/common/env';
import {
  sendAdminSignupNotificationEmail,
  sendStayTunedEmail,
  sendWaitlistConfirmationEmail,
} from '@/backend/integrations/email/email-client';
import type { SignupNotification } from './notification.types';

/** Email the registered subscriber (when they gave an email) and the admin inbox. */
export async function sendEmailNotification(notification: SignupNotification): Promise<void> {
  const tasks: Promise<void>[] = [];

  switch (notification.type) {
    case 'stay-tuned':
      tasks.push(
        sendStayTunedEmail({
          name: notification.name,
          email: notification.email,
          discountCode: notification.discountCode,
        }),
      );
      break;
    case 'waitlist':
      if (notification.email) {
        tasks.push(
          sendWaitlistConfirmationEmail({
            name: notification.name,
            email: notification.email,
          }),
        );
      }
      break;
  }

  tasks.push(
    sendAdminSignupNotificationEmail({
      adminEmail: getAdminNotificationEmail(),
      name: notification.name,
      email: notification.email,
      whatsapp: notification.type === 'waitlist' ? notification.whatsapp : undefined,
      discountCode: notification.type === 'stay-tuned' ? notification.discountCode : undefined,
    }),
  );

  const results = await Promise.allSettled(tasks);
  const failure = results.find(
    (result): result is PromiseRejectedResult => result.status === 'rejected',
  );
  if (failure) {
    throw failure.reason;
  }
}
