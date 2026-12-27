import { getMongoConnection } from '@/backend/integrations/database/connection';
import WaitlistEntryModel, {
  type IWaitlistEntry,
} from '@/backend/integrations/database/models/WaitlistEntry';
import type { WaitlistRecord } from './waitlist.types';

export interface SaveWaitlistEntryParams {
  email?: string;
  whatsapp?: string;
}

type WaitlistEntryDoc = IWaitlistEntry & {
  _id: { toString(): string };
  createdAt?: Date;
  updatedAt?: Date;
};

function toRecord(doc: WaitlistEntryDoc): WaitlistRecord {
  return {
    id: doc._id.toString(),
    email: doc.email ?? '',
    whatsapp: doc.whatsapp ?? '',
    createdAt: doc.createdAt?.toISOString() ?? '',
    updatedAt: doc.updatedAt?.toISOString() ?? '',
  };
}

/** Persist a waitlist signup, merging repeat email submissions into one entry. */
export async function upsertWaitlistEntry(
  params: SaveWaitlistEntryParams,
): Promise<WaitlistRecord> {
  if (!params.email && !params.whatsapp) {
    throw new Error('A waitlist entry needs an email or a WhatsApp number.');
  }

  await getMongoConnection();

  const filter = params.email ? { email: params.email } : { whatsapp: params.whatsapp };
  const update: Partial<IWaitlistEntry> = {};
  if (params.email) update.email = params.email;
  if (params.whatsapp) update.whatsapp = params.whatsapp;

  const doc = await WaitlistEntryModel.findOneAndUpdate(
    filter,
    { $set: update },
    { new: true, upsert: true, runValidators: true },
  );

  if (!doc) {
    throw new Error('Waitlist entry was not saved.');
  }

  return toRecord(doc as WaitlistEntryDoc);
}
