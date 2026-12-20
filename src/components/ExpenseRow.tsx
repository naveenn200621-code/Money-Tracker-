import { Pressable, StyleSheet, Text, View } from 'react-native';
import { categoryOf, Expense, formatMoney } from '../data';
import { colors } from '../theme';

export function ExpenseRow({ expense, currency, onPress }: { expense: Expense; currency: string; onPress: () => void }) {
  const cat = categoryOf(expense.category);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
      <View style={[styles.icon, { backgroundColor: cat.color + '22' }]}>
        <Text style={{ fontSize: 20 }}>{cat.icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>{expense.note || cat.label}</Text>
        <Text style={styles.sub}>{cat.label}</Text>
      </View>
      <Text style={styles.amount}>-{formatMoney(expense.amount, currency)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  icon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  sub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '700', color: colors.text },
});
