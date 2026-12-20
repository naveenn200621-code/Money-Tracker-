import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { CURRENCIES, Expense, Settings, toCSV } from '../data';
import { colors, radius } from '../theme';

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

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.h1}>Settings</Text>

      <Text style={styles.label}>Currency</Text>
      <View style={styles.card}>
        <View style={styles.wrap}>
          {CURRENCIES.map((c) => (
            <Pressable key={c} onPress={() => onChange({ ...settings, currency: c })} style={[styles.pill, settings.currency === c && styles.pillSel]}>
              <Text style={[styles.pillText, settings.currency === c && { color: '#fff' }]}>{c}</Text>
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
            keyboardAppearance="dark"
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
        <Row title="Export all expenses (CSV)" sub={`${expenses.length} expenses`} onPress={exportCSV} />
        <Row title="Load sample data" sub="See how the charts look with 3 months of example spending" onPress={onLoadSample} />
        <Row title="Delete all expenses" danger onPress={confirmClear} last />
      </View>

      <Text style={styles.footnote}>Your expenses are stored only on this phone.</Text>
    </ScrollView>
  );
}

function Row({ title, sub, onPress, danger, last }: { title: string; sub?: string; onPress: () => void; danger?: boolean; last?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, !last && styles.rowBorder, pressed && { opacity: 0.5 }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, danger && { color: colors.danger }]}>{title}</Text>
        {sub && <Text style={styles.muted}>{sub}</Text>}
      </View>
      <Text style={styles.chev}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  input: { flex: 1, backgroundColor: colors.bg, borderRadius: 10, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: colors.text },
  smallBtn: { backgroundColor: colors.primary, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 10 },
  smallBtnText: { color: '#fff', fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  rowBorder: { borderBottomWidth: 1, borderColor: colors.bg },
  rowTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  chev: { fontSize: 22, color: colors.muted },
  footnote: { fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 16 },
});
