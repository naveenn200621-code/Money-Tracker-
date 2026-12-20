import { useMemo, useState } from 'react';
import { Pressable, ScrollView, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { CATEGORIES, categoryOf, dayLabel, Expense, expensesInMonth, formatMoney, Settings, sum } from '../data';
import { ExpenseRow } from '../components/ExpenseRow';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { colors, radius, themedStyles } from '../theme';

type Props = { expenses: Expense[]; settings: Settings; month: Date; onMonthChange: (d: Date) => void; onEdit: (e: Expense) => void };

export function ActivityScreen({ expenses, settings, month, onMonthChange, onEdit }: Props) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string | null>(null);

  const monthList = expensesInMonth(expenses, month);
  const usedCats = CATEGORIES.filter((c) => monthList.some((e) => e.category === c.key));

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = monthList.filter(
      (e) =>
        (!cat || e.category === cat) &&
        (!q || e.note.toLowerCase().includes(q) || categoryOf(e.category).label.toLowerCase().includes(q))
    );
    const groups = new Map<string, Expense[]>();
    for (const e of [...filtered].sort((a, b) => b.date.localeCompare(a.date))) {
      groups.set(e.date, [...(groups.get(e.date) ?? []), e]);
    }
    return [...groups.entries()].map(([date, data]) => ({ date, data, total: sum(data) }));
  }, [monthList, query, cat]);

  const shownTotal = sections.reduce((t, s) => t + s.total, 0);

  return (
    <SectionList
      sections={sections}
      keyExtractor={(e) => e.id}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={{ gap: 10, marginBottom: 6 }}>
          <MonthSwitcher month={month} onChange={onMonthChange} />
          <TextInput
            keyboardAppearance={colors.keyboard}
            value={query}
            onChangeText={setQuery}
            placeholder="Search expenses"
            placeholderTextColor={colors.muted}
            style={styles.search}
            clearButtonMode="while-editing"
          />
          {usedCats.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Chip label="All" selected={!cat} onPress={() => setCat(null)} />
              {usedCats.map((c) => (
                <Chip key={c.key} label={c.short ?? c.label.split(' ')[0]} selected={cat === c.key} onPress={() => setCat(cat === c.key ? null : c.key)} />
              ))}
            </ScrollView>
          )}
          {monthList.length > 0 && (
            <Text style={styles.summary}>
              {sections.reduce((n, s) => n + s.data.length, 0)} expenses · {formatMoney(shownTotal, settings.currency)}
            </Text>
          )}
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{dayLabel(section.date)}</Text>
          <Text style={styles.sectionTotal}>{formatMoney(section.total, settings.currency)}</Text>
        </View>
      )}
      renderItem={({ item, index, section }) => (
        <View style={[styles.item, index === 0 && styles.first, index === section.data.length - 1 && styles.last]}>
          <ExpenseRow expense={item} currency={settings.currency} onPress={() => onEdit(item)} />
        </View>
      )}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={{ fontSize: 40 }}>🧾</Text>
          <Text style={styles.emptyTitle}>{monthList.length ? 'No matches' : 'Nothing here yet'}</Text>
          <Text style={styles.emptyText}>{monthList.length ? 'Try another search or category.' : 'Add an expense with + or turn on automatic import in the Bank & UPI tab.'}</Text>
        </View>
      }
    />
  );
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected && styles.chipSel]}>
      <Text style={[styles.chipText, selected && { color: colors.onPrimary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = themedStyles(() => ({
  container: { padding: 16, paddingBottom: 160 },
  search: { backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, color: colors.text },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  chipSel: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  summary: { fontSize: 13, color: colors.muted, marginLeft: 4 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4, paddingTop: 14, paddingBottom: 6 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.4 },
  sectionTotal: { fontSize: 13, fontWeight: '700', color: colors.muted },
  item: { backgroundColor: colors.card, paddingHorizontal: 14, borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border },
  first: { borderTopLeftRadius: radius, borderTopRightRadius: radius, borderTopWidth: 1, paddingTop: 4 },
  last: { borderBottomLeftRadius: radius, borderBottomRightRadius: radius, borderBottomWidth: 1, paddingBottom: 4 },
  empty: { alignItems: 'center', padding: 40, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  emptyText: { fontSize: 14, color: colors.muted, textAlign: 'center', lineHeight: 20 },
}));
