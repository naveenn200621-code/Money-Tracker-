import { requireOptionalNativeModule } from 'expo';

export type InboxSms = { id: string; address: string; body: string; date: number };

type SmsInboxNative = {
  hasPermission(): boolean;
  getMessagesSince(sinceMs: number, limit: number): Promise<InboxSms[]>;
};

/** Null on iOS, web and Expo Go, where reading SMS isn't possible. */
export const SmsInbox = requireOptionalNativeModule<SmsInboxNative>('SmsInbox');
