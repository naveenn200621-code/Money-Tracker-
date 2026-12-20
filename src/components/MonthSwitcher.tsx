import { Pressable, StyleSheet, Text, View } from 'react-native';
import { addMonths, monthKey, monthLabel } from '../data';
import { colors, themedStyles } from '../theme';
import { Icon } from './Icon';

export function MonthSwitcher({ month, onChange }: { month: Date; onChange: (d: Date) => void }) {
  const isCurrent = monthKey(month) === monthKey(new Date());
  return (
    <View style={styles.row}>
      <Pressable hitSlop={12} onPress={() => onChange(addMonths(month, -1))} style={styles.arrow}>
        <Icon name="chevron-back" size={18} color={colors.text} />
      </Pressable>
      <Text style={styles.label}>{monthLabel(month)}</Text>
      <Pressable
        hitSlop={12}
        disabled={isCurrent}
        onPress={() => onChange(addMonths(month, 1))}
        style={[styles.arrow, isCurrent && { opacity: 0.25 }]}
      >
        <Icon name="chevron-forward" size={18} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = themedStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, paddingVertical: 8 },
  arrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  arrowText: { fontSize: 22, color: colors.text, marginTop: -2 },
  label: { fontSize: 17, fontWeight: '700', color: colors.text, minWidth: 150, textAlign: 'center' },
}));
