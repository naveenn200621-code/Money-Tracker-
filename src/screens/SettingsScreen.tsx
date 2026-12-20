import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { Icon, IconTile } from '../components/Icon';
import { CURRENCIES, Expense, Settings, toCSV } from '../data';
import { colors, radius, themedStyles } from '../theme';

type Props = {
  settings: Settings;
  expenses: Expense[];
  onChange: (s: Settings) => void;
  onClearAll: () => void;
  onLoadSample: () => void;
};

export function SettingsScreen({ settings, expenses, onChange, onClearAll, onLoadSample }: Props) {
  const [budget, setBudget] = useState(settings.monthlyBudget ? String(settings.monthlyBudget) : '');
  useEffect(() => setBudget(settings.monthlyBudget ? String(settings.monthlyBudget) : ''), [settings.monthlyBudget]);

  const saveBudget = () => onChange({ ...settings, monthlyBudget: Number(budget.replace(/[^0-9.]/g, '')) || 0 });

  const exportCSV = async () => {
    if (!expenses.length) return Alert.alert('Nothing to export yet');
    await Share.share({ title: 'Expenses.csv', message: toCSV(expenses) });
  };

  const confirmClear = () =>
    Alert.alert('Delete all expenses?', `This removes all ${expenses.length} expenses from this phone. It cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete all', style: 'destructive', onPress: onClearAll },
    ]);

  const toggleLock = async (on: boolean) => {
    if (!on) return onChange({ ...settings, appLock: false });
    const [hw, enrolled] = await Promise.all([LocalAuthentication.hasHardwareAsync(), LocalAuthentication.isEnrolledAsync()]);
    if (!hw || !enrolled) {
      return Alert.alert('Set up a screen lock first', 'Add a fingerprint, Face ID or a phone PIN in your phone settings, then turn this on.');
    }
    const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Confirm to turn on App lock' });
    if (res.success) onChange({ ...settings, appLock: true });
  };

  const THEMES: { key: Settings['theme']; label: string; icon: string }[] = [
    { key: 'system', label: 'Auto', icon: 'phone-portrait-outline' },
    { key: 'light', label: 'Light', icon: 'sunny-outline' },
    { key: 'dark', label: 'Dark', icon: 'moon-outline' },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.h1}>Settings</Text>

      <Text style={styles.label}>Appearance</Text>
      <View style={styles.card}>
        <View style={styles.segment}>
          {THEMES.map((t) => {
            const sel = settings.theme === t.key;
            return (
              <Pressable key={t.key} onPress={() => onChange({ ...settings, theme: t.key })} style={[styles.segItem, sel && styles.segItemSel]}>
                <Icon name={t.icon} size={18} color={sel ? colors.onPrimary : colors.text} />
                <Text style={[styles.segText, sel && { color: colors.onPrimary }]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.muted, { marginTop: 8 }]}>Auto follows your phone's light or dark mode.</Text>
      </View>

      <Text style={styles.label}>Security & privacy</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <IconTile name="finger-print" color={colors.primary} bg={colors.primarySoft} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.rowTitle}>App lock</Text>
            <Text style={styles.muted}>Ask for fingerprint, Face ID or PIN when the app opens</Text>
          </View>
          <Switch value={settings.appLock} onValueChange={toggleLock} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.onPrimary} />
        </View>
        <View style={[styles.row, { borderTopWidth: 1, borderColor: colors.border }]}>
          <IconTile name="shield-checkmark" color={colors.good} bg={colors.goodSoft} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.rowTitle}>Your data never leaves this phone</Text>
            <Text style={styles.muted}>No account, no servers, no ads. Bank SMS are read on the phone and only debit amounts are saved.</Text>
          </View>
        </View>
      </View>

      <Text style={styles.label}>Currency</Text>
      <View style={styles.card}>
        <View style={styles.wrap}>
          {CURRENCIES.map((c) => (
            <Pressable key={c} onPress={() => onChange({ ...settings, currency: c })} style={[styles.pill, settings.currency === c && styles.pillSel]}>
              <Text style={[styles.pillText, settings.currency === c && { color: colors.onPrimary }]}>{c}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <Text style={styles.label}>Monthly budget</Text>
      <View style={styles.card}>
        <Text style={styles.muted}>Set a limit and the Overview shows how much is left and warns you if you're on track to overspend.</Text>
        <View style={styles.budgetRow}>
          <Text style={styles.cur}>{settings.currency}</Text>
          <TextInput
            keyboardAppearance={colors.keyboard}
            value={budget}
            onChangeText={setBudget}
            onEndEditing={saveBudget}
            onSubmitEditing={saveBudget}
            keyboardType="number-pad"
            placeholder="e.g. 40000"
            placeholderTextColor={colors.muted}
            style={styles.input}
            returnKeyType="done"
          />
          <Pressable onPress={saveBudget} style={styles.smallBtn}><Text style={styles.smallBtnText}>Save</Text></Pressable>
        </View>
      </View>

      <Text style={styles.label}>Your data</Text>
      <View style={styles.card}>
        <Row icon="share-outline" title="Export all expenses (CSV)" sub={`${expenses.length} expenses`} onPress={exportCSV} />
        <Row icon="sparkles-outline" title="Load sample data" sub="See how the charts look with 3 months of example spending" onPress={onLoadSample} />
        <Row icon="trash-outline" title="Delete all expenses" danger onPress={confirmClear} last />
      </View>

      <Text style={styles.footnote}>Money Tracker · version 1.0</Text>
    </ScrollView>
  );
}

function Row({ icon, title, sub, onPress, danger, last }: { icon: string; title: string; sub?: string; onPress: () => void; danger?: boolean; last?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, !last && styles.rowBorder, pressed && { opacity: 0.5 }]}>
      <IconTile name={icon} color={danger ? colors.danger : colors.text} bg={danger ? colors.dangerSoft : colors.cardHi} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={[styles.rowTitle, danger && { color: colors.danger }]}>{title}</Text>
        {sub && <Text style={styles.muted}>{sub}</Text>}
      </View>
      <Icon name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = themedStyles(() => ({
  container: { padding: 16, paddingBottom: 160, gap: 8 },
  h1: { fontSize: 26, fontWeight: '800', color: colors.text, marginTop: 8, marginBottom: 4 },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, marginTop: 10, marginLeft: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  card: { backgroundColor: colors.card, borderRadius: radius, padding: 14, borderWidth: 1, borderColor: colors.border },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border },
  pillSel: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontSize: 15, fontWeight: '700', color: colors.text },
  muted: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  budgetRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  cur: { fontSize: 18, fontWeight: '700', color: colors.muted },
  input: { flex: 1, minWidth: 0, backgroundColor: colors.bg, borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: colors.text },
  smallBtn: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 10 },
  smallBtnText: { color: colors.onPrimary, fontWeight: '700' },
  segment: { flexDirection: 'row', backgroundColor: colors.cardHi, borderRadius: 12, padding: 4 },
  segItem: { flex: 1, flexDirection: 'row', gap: 6, paddingVertical: 10, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segItemSel: { backgroundColor: colors.primary },
  segText: { fontSize: 14, fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  rowBorder: { borderBottomWidth: 1, borderColor: colors.bg },
  rowTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  chev: { fontSize: 22, color: colors.muted },
  footnote: { fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 16 },
}));
