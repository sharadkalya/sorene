import type { SignupNotification } from './notification.types';

export async function sendWhatsappNotification(notification: SignupNotification): Promise<void> {
  void notification;
  // TODO: Send signup notifications over WhatsApp through the Meta Cloud API once approved templates are available.
}
