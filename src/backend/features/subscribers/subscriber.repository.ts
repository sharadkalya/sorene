import { getMongoConnection } from '@/backend/integrations/database/connection';
import SubscriberModel, {
  type ISubscriber,
} from '@/backend/integrations/database/models/Subscriber';
import type { SubscriberRecord } from './subscriber.types';

export interface UpsertSubscriberParams {
  name?: string;
  email?: string;
  whatsapp?: string;
  discountCode?: string;
}

type SubscriberDoc = ISubscriber & {
  _id: { toString(): string };
  createdAt?: Date;
  updatedAt?: Date;
};

function toRecord(doc: SubscriberDoc): SubscriberRecord {
  return {
    id: doc._id.toString(),
    name: doc.name ?? '',
    email: doc.email ?? '',
    whatsapp: doc.whatsapp ?? '',
    discountCode: doc.discountCode ?? '',
    count: doc.count,
    createdAt: doc.createdAt?.toISOString() ?? '',
    updatedAt: doc.updatedAt?.toISOString() ?? '',
  };
}

/** Create a signup, or update and increment the interest count for an existing one. */
export async function upsertSubscriber(
  params: UpsertSubscriberParams,
): Promise<{ subscriber: SubscriberRecord; created: boolean }> {
  if (!params.email && !params.whatsapp) {
    throw new Error('A subscriber needs an email or a WhatsApp number.');
  }

  await getMongoConnection();

  const filter = params.email ? { email: params.email } : { whatsapp: params.whatsapp };
  const set: Partial<ISubscriber> = {};
  if (params.name !== undefined) set.name = params.name;
  if (params.email !== undefined) set.email = params.email;
  if (params.whatsapp !== undefined) set.whatsapp = params.whatsapp;
  if (params.discountCode !== undefined) set.discountCode = params.discountCode;

  const result = await SubscriberModel.findOneAndUpdate(
    filter,
    { $set: set, $inc: { count: 1 } },
    { new: true, upsert: true, runValidators: true, includeResultMetadata: true },
  );

  const doc = result.value as SubscriberDoc;
  const created = Boolean((result.lastErrorObject as { upserted?: unknown } | undefined)?.upserted);
  return { subscriber: toRecord(doc), created };
}

/** All signups (waitlist and stay-tuned), newest first. */
export async function listSubscribers(): Promise<SubscriberRecord[]> {
  await getMongoConnection();
  const docs = await SubscriberModel.find({}).sort({ createdAt: -1 }).exec();
  return docs.map((doc) => toRecord(doc as SubscriberDoc));
}
