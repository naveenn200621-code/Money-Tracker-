import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { categoryOf, dayLabel, Expense, formatMoney, methodOf, Settings } from '../data';
import { requestSmsPermission, SHORTCUT_URL_PREFIX, smsAutoAvailable } from '../autoImport';
import { ParsedTxn, parseSmsBatch, parseStatement, withIds } from '../importers';
import { colors, radius, themedStyles } from '../theme';
import { CategoryIcon, Icon, IconTile } from '../components/Icon';

type Props = {
  settings: Settings;
  onImport: (items: Expense[]) => Expense[];
  onSettings: (fn: (prev: Settings) => Settings) => void;
  syncNow: () => Promise<number>;
};

export function ImportScreen({ settings, onImport, onSettings, syncNow }: Props) {
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<(ParsedTxn & { keep: boolean })[]>([]);
  const [info, setInfo] = useState('');

  const showResult = (parsed: ParsedTxn[], skipped: number, label: string) => {
    setPreview(parsed.map((p) => ({ ...p, keep: true })));
    setInfo(
      parsed.length
        ? `Found ${parsed.length} spend${parsed.length === 1 ? '' : 's'} in ${label}${skipped ? `, ignored ${skipped} (credits, OTPs, offers or unreadable)` : ''}.`
        : `No spends found in ${label}. Make sure it's a debit or payment message.`
    );
  };

  const analyse = (t = text) => {
    const { parsed, skipped } = parseSmsBatch(t);
    showResult(parsed, skipped, 'the messages');
  };

  const pasteClipboard = async () => {
    const t = await Clipboard.getStringAsync();
    if (!t) return Alert.alert('Clipboard is empty', 'Copy one or more bank or UPI SMS first, then tap Paste.');
    const combined = text ? `${text}\n\n${t}` : t;
    setText(combined);
    analyse(combined);
  };

  const pickStatement = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: ['text/csv', 'text/comma-separated-values', 'text/plain', 'application/vnd.ms-excel', '*/*'], copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.[0]) return;
    try {
      const content = await new File(res.assets[0].uri).text();
      const { parsed, skipped, error } = parseStatement(content);
      if (error) return Alert.alert("Couldn't read this statement", `${error}\n\nIn your bank's app or website, download the statement as CSV (not PDF).`);
      showResult(parsed, skipped, res.assets[0].name);
    } catch {
      Alert.alert("Couldn't open the file", 'Please choose a CSV statement file.');
    }
  };

  const kept = preview.filter((p) => p.keep);
  const commit = () => {
    const added = onImport(withIds(kept)).length;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const dupes = kept.length - added;
    Alert.alert('Imported', `${added} expense${added === 1 ? '' : 's'} added.${dupes ? ` ${dupes} already in the app were skipped.` : ''}`);
    setPreview([]);
    setText('');
    setInfo('');
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.h1}>Bank & UPI</Text>
      <Text style={styles.lead}>Your bank texts you for every UPI payment and card swipe. Money Tracker turns those messages into expenses, with the amount, merchant, date, payment method and category filled in.</Text>

      {Platform.OS === 'android' ? (
        <AndroidAuto settings={settings} onSettings={onSettings} syncNow={syncNow} />
      ) : (
        <IosAuto />
      )}

      <Text style={styles.section}>Add older transactions</Text>

      <View style={styles.card}>
        <TitleRow icon="chatbubble-ellipses" title="Paste bank or UPI SMS" />
        <Text style={styles.muted}>In Messages, long-press a bank SMS → Copy (you can copy several). Then tap Paste.</Text>
        <TextInput
            keyboardAppearance={colors.keyboard}
          value={text}
          onChangeText={setText}
          multiline
          placeholder={'e.g. Rs.450.00 debited from A/c XX1234 on 18-12-26 to VPA zomato@okaxis…'}
          placeholderTextColor={colors.placeholder}
          style={styles.textArea}
          textAlignVertical="top"
        />
        <View style={styles.row}>
          <Pressable style={[styles.btn, styles.btnPrimary]} onPress={pasteClipboard}>
            <View style={styles.btnRow}><Icon name="clipboard" size={17} color={colors.onPrimary} /><Text style={styles.btnPrimaryText}>Paste</Text></View>
          </Pressable>
          <Pressable style={[styles.btn, !text.trim() && { opacity: 0.4 }]} disabled={!text.trim()} onPress={() => analyse()}>
            <Text style={styles.btnText}>Read text</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.card}>
        <TitleRow icon="document-text" title="From bank statement" />
        <Text style={styles.muted}>Download your account or card statement as CSV from net banking, then choose it here. Only debits are imported; salary and refunds are ignored.</Text>
        <Pressable style={[styles.btn, { marginTop: 10 }]} onPress={pickStatement}>
          <Text style={styles.btnText}>Choose CSV file</Text>
        </Pressable>
      </View>

      {!!info && <Text style={styles.info}>{info}</Text>}

      {preview.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Review before adding</Text>
          <Text style={styles.muted}>Tap to untick anything you don't want. You can fix categories later by tapping an expense.</Text>
          {preview.map((p, i) => {
            const c = categoryOf(p.category);
            return (
              <Pressable
                key={i}
                onPress={() => setPreview(preview.map((q, j) => (j === i ? { ...q, keep: !q.keep } : q)))}
                style={[styles.pRow, !p.keep && { opacity: 0.35 }]}
              >
                <Text style={styles.check}>{p.keep ? '☑' : '☐'}</Text>
                <CategoryIcon category={c} size={34} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.pTitle} numberOfLines={1}>{p.note || c.label}</Text>
                  <Text style={styles.pSub}>{dayLabel(p.date)} · {methodOf(p.method).label} · {c.label}</Text>
                </View>
                <Text style={styles.pAmount}>{formatMoney(p.amount, settings.currency)}</Text>
              </Pressable>
            );
          })}
          <Pressable style={[styles.btn, styles.btnPrimary, { marginTop: 12 }, !kept.length && { opacity: 0.4 }]} disabled={!kept.length} onPress={commit}>
            <Text style={styles.btnPrimaryText}>Add {kept.length} expense{kept.length === 1 ? '' : 's'}</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.footRow}><Icon name="lock-closed" size={13} color={colors.muted} /><Text style={styles.footnote}>Everything stays on your phone. Nothing is uploaded.</Text></View>
    </ScrollView>
  );
}

function AndroidAuto({ settings, onSettings, syncNow }: Pick<Props, 'settings' | 'onSettings' | 'syncNow'>) {
  const toggle = async (on: boolean) => {
    if (!smsAutoAvailable) {
      return Alert.alert('Needs the installed app', "Auto-reading SMS doesn't work inside Expo Go. Install the Money Tracker APK (see the setup guide) and turn this on there.");
    }
    if (on && !(await requestSmsPermission())) {
      return Alert.alert('Allow SMS access', 'Open phone Settings → Apps → Money Tracker. If SMS shows "Restricted setting", tap the ⋮ menu at the top right → Allow restricted settings. Then go to Permissions → SMS → Allow, and turn this on again.');
    }
    onSettings((prev) => ({ ...prev, autoSms: on }));
  };
  const runNow = async () => {
    const n = await syncNow();
    Alert.alert('Up to date', n ? `${n} new expense${n === 1 ? '' : 's'} added from SMS.` : 'No new bank debits since the last check.');
  };
  const last = settings.lastSmsSync ? new Date(settings.lastSmsSync) : null;
  return (
    <View style={[styles.card, styles.autoCard]}>
      <View style={styles.autoHead}>
        <View style={{ flex: 1 }}><TitleRow icon="flash" title="Automatic import" /></View>
        <Switch value={settings.autoSms && smsAutoAvailable} onValueChange={toggle} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.onPrimary} />
      </View>
      <Text style={styles.muted}>
        Reads debit SMS from your bank every time you open the app, so every UPI payment (GPay, PhonePe, Paytm) and card swipe is logged and categorised by itself. Credits, OTPs and offers are ignored.
      </Text>
      {settings.autoSms && smsAutoAvailable && (
        <View style={[styles.row, { alignItems: 'center' }]}>
          <Text style={[styles.muted, { flex: 1 }]}>{last ? `Last message read: ${dayLabel(toISO(last))}, ${last.toTimeString().slice(0, 5)}` : 'Not synced yet'}</Text>
          <Pressable style={styles.smallBtn} onPress={runNow}><Text style={styles.btnText}>Check now</Text></Pressable>
        </View>
      )}
    </View>
  );
}

function TitleRow({ icon, title }: { icon: string; title: string }) {
  return (
    <View style={styles.titleRow}>
      <IconTile name={icon} color={colors.primary} bg={colors.primarySoft} size={32} />
      <Text style={styles.cardTitle}>{title}</Text>
    </View>
  );
}

const toISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function IosAuto() {
  const [open, setOpen] = useState(false);
  const steps = [
    'Open the Shortcuts app → Automation tab → New Automation (+).',
    'Choose Message. Under "Message Contains" type Rs, then tap Next. (Make a second one with INR later.)',
    'Choose "Run Immediately" and turn off "Notify When Run".',
    'Tap New Blank Automation. Add the action "URL Encode" and set it to Shortcut Input → Content.',
    'Add the action "Text" and paste the link below, then insert the URL Encoded Text at the end.',
    'Add the action "Open URLs" (it uses that Text). Tap Done.',
  ];
  return (
    <View style={[styles.card, styles.autoCard]}>
      <TitleRow icon="flash" title="Automatic import on iPhone" />
      <Text style={styles.muted}>
        iPhone doesn't let apps read SMS, but a one-time Shortcuts automation can send every bank debit SMS to Money Tracker the moment it arrives. It takes about 2 minutes to set up.
      </Text>
      <Pressable onPress={() => setOpen(!open)} style={[styles.btn, styles.btnPrimary, { marginTop: 8 }]}>
        <Text style={styles.btnPrimaryText}>{open ? 'Hide setup steps' : 'Set it up'}</Text>
      </Pressable>
      {open && (
        <View style={{ gap: 8, marginTop: 8 }}>
          {steps.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
              <View style={styles.stepNum}><Text style={styles.stepNumText}>{i + 1}</Text></View>
              <Text style={[styles.info, { flex: 1, marginHorizontal: 0 }]}>{s}</Text>
            </View>
          ))}
          <View style={styles.codeBox}><Text selectable style={styles.code}>{SHORTCUT_URL_PREFIX}</Text></View>
          <Pressable style={styles.btn} onPress={async () => { await Clipboard.setStringAsync(SHORTCUT_URL_PREFIX); Alert.alert('Link copied'); }}>
            <Text style={styles.btnText}>Copy link</Text>
          </Pressable>
          <Text style={styles.muted}>When a bank SMS arrives, Money Tracker opens for a moment, logs the expense and shows what it added.</Text>
        </View>
      )}
    </View>
  );
}

const styles = themedStyles(() => ({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 2 },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 8 },
  section: { fontSize: 13, fontWeight: '700', color: colors.muted, marginTop: 8, marginLeft: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  autoCard: { borderColor: colors.primary + '66', backgroundColor: colors.highlightCard },
  autoHead: { flexDirection: 'row', alignItems: 'center' },
  smallBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, backgroundColor: colors.primarySoft },
  stepNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  codeBox: { backgroundColor: colors.bg, borderRadius: 10, padding: 12, borderWidth: 1, borderColor: colors.border },
  code: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 14, color: colors.text },
  container: { padding: 16, paddingBottom: 160, gap: 12 },
  h1: { fontSize: 26, fontWeight: '800', color: colors.text, marginTop: 8 },
  lead: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  card: { backgroundColor: colors.card, borderRadius: radius, padding: 16, borderWidth: 1, borderColor: colors.border, gap: 6 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  textArea: { minHeight: 110, maxHeight: 220, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg, padding: 12, fontSize: 14, color: colors.text, marginTop: 6 },
  row: { flexDirection: 'row', gap: 10, marginTop: 8 },
  btn: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center', backgroundColor: colors.primarySoft },
  btnText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  btnPrimary: { backgroundColor: colors.primary },
  btnPrimaryText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  info: { fontSize: 14, color: colors.text, marginHorizontal: 4 },
  pRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: 1, borderColor: colors.bg },
  check: { fontSize: 18, color: colors.primary },
  pTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  pSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  pAmount: { fontSize: 14, fontWeight: '700', color: colors.text },
  footnote: { fontSize: 12, color: colors.muted, textAlign: 'center' },
}));
