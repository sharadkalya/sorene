export interface WaitlistNotification {
  type: 'waitlist';
  name?: string;
  email?: string;
  whatsapp?: string;
}

export interface StayTunedNotification {
  type: 'stay-tuned';
  name: string;
  email: string;
  discountCode: string;
}

export type SignupNotification = WaitlistNotification | StayTunedNotification;
