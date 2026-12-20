import { useCallback, useEffect, useRef } from 'react';
import { AppState, Linking, PermissionsAndroid, Platform } from 'react-native';
import { SmsInbox } from '../modules/sms-inbox';
import { Expense, newId, Settings, toISODate } from './data';
import { parseSms } from './importers';

export const APP_SCHEME = 'moneytracker';
/** The link the iPhone Shortcut opens: moneytracker://sms?text=<message> */
export const SHORTCUT_URL_PREFIX = `${APP_SCHEME}://sms?text=`;

export const smsAutoAvailable = Platform.OS === 'android' && !!SmsInbox;

/** Bank and UPI SMS come from short alphanumeric senders like "AD-HDFCBK", never from phone numbers. */
const looksLikeBankSender = (address: string) => /[a-z]/i.test(address) && !address.includes('@');

export async function requestSmsPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_SMS, {
    title: 'Read bank SMS',
    message: 'Money Tracker reads only bank and UPI debit messages to log your spending automatically. Nothing leaves your phone.',
    buttonPositive: 'Allow',
    buttonNegative: 'Not now',
  });
  return res === PermissionsAndroid.RESULTS.GRANTED;
}

function parseSmsUrl(url: string): string | null {
  if (!url.toLowerCase().startsWith(`${APP_SCHEME}://`)) return null;
  const q = url.indexOf('text=');
  if (q < 0) return null;
  try {
    return decodeURIComponent(url.slice(q + 5).split('&')[0].replace(/\+/g, ' '));
  } catch {
    return url.slice(q + 5);
  }
}

type Deps = {
  loaded: boolean;
  settings: Settings;
  setSettings: (fn: (prev: Settings) => Settings) => void;
  addMany: (items: Expense[]) => Expense[];
  onAdded: (added: Expense[]) => void;
};

/**
 * Android: reads new bank SMS from the inbox whenever the app opens or comes back to the foreground.
 * iPhone:  a Shortcuts automation opens moneytracker://sms?text=... for each bank SMS; we log it here.
 */
export function useAutoImport({ loaded, settings, setSettings, addMany, onAdded }: Deps) {
  const busy = useRef(false);
  const latest = useRef({ settings, addMany, onAdded, setSettings });
  latest.current = { settings, addMany, onAdded, setSettings };

  const syncAndroid = useCallback(async () => {
    const { settings: s, addMany: add, onAdded: notify, setSettings: set } = latest.current;
    if (!smsAutoAvailable || !s.autoSms || busy.current || !SmsInbox?.hasPermission()) return 0;
    busy.current = true;
    try {
      // First run looks back to the start of last month so the charts aren't empty.
      const now = new Date();
      const since = s.lastSmsSync || new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
      const messages = await SmsInbox.getMessagesSince(since, 2000);
      const items: Expense[] = [];
      for (const m of messages) {
        if (!looksLikeBankSender(m.address)) continue;
        const p = parseSms(m.body);
        if (!p) continue;
        // The SMS timestamp is more reliable than a date written inside the message.
        const smsDate = toISODate(new Date(m.date));
        items.push({ ...p, date: p.date > smsDate ? smsDate : p.date, ref: p.ref ?? `sms-${m.id}`, id: newId() });
      }
      const added = add(items);
      const newest = messages.reduce((t, m) => Math.max(t, m.date), since);
      set((prev) => ({ ...prev, lastSmsSync: newest }));
      if (added.length) notify(added);
      return added.length;
    } finally {
      busy.current = false;
    }
  }, []);

  const handleUrl = useCallback((url?: string | null) => {
    if (!url) return;
    const text = parseSmsUrl(url);
    if (!text) return;
    const p = parseSms(text);
    if (!p) return;
    const added = latest.current.addMany([{ ...p, id: newId() }]);
    if (added.length) latest.current.onAdded(added);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    syncAndroid();
    Linking.getInitialURL().then(handleUrl);
    const linkSub = Linking.addEventListener('url', ({ url }) => handleUrl(url));
    const appSub = AppState.addEventListener('change', (st) => st === 'active' && syncAndroid());
    return () => { linkSub.remove(); appSub.remove(); };
  }, [loaded, syncAndroid, handleUrl]);

  useEffect(() => { if (loaded && settings.autoSms) syncAndroid(); }, [loaded, settings.autoSms, syncAndroid]);

  return { syncNow: syncAndroid };
}
