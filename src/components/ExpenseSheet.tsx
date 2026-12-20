import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { addDays, CATEGORIES, dayLabel, Expense, METHODS, newId, parseISODate, PaymentMethod, toISODate } from '../data';
import { guessCategory } from '../importers';
import { colors, radius, themedStyles } from '../theme';
import { Icon } from './Icon';

type Props = {
  visible: boolean;
  initial?: Expense | null;
  currency: string;
  onClose: () => void;
  onSave: (e: Expense) => void;
  onDelete: (id: string) => void;
};

export function ExpenseSheet({ visible, initial, currency, onClose, onSave, onDelete }: Props) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(toISODate(new Date()));
  const [method, setMethod] = useState<PaymentMethod>('upi');
  const [categoryTouched, setCategoryTouched] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setAmount(initial ? String(initial.amount) : '');
    setCategory(initial?.category ?? 'food');
    setNote(initial?.note ?? '');
    setDate(initial?.date ?? toISODate(new Date()));
    setMethod(initial?.method ?? 'upi');
    setCategoryTouched(!!initial);
  }, [visible, initial]);

  const value = Number(amount.replace(/,/g, ''));
  const valid = value > 0 && isFinite(value);
  const isToday = date === toISODate(new Date());

  const onNoteChange = (t: string) => {
    setNote(t);
    if (!categoryTouched) {
      const g = guessCategory(t);
      if (g !== 'other') setCategory(g);
    }
  };

  const save = () => {
    if (!valid) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onSave({ ...(initial ?? { source: 'manual' }), id: initial?.id ?? newId(), amount: value, category, note: note.trim(), date, method });
    onClose();
  };

  const confirmDelete = () => {
    if (!initial) return;
    Alert.alert('Delete expense?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { onDelete(initial.id); onClose(); } },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={styles.headerBtn}>Cancel</Text></Pressable>
          <Text style={styles.headerTitle}>{initial ? 'Edit expense' : 'New expense'}</Text>
          <Pressable onPress={save} disabled={!valid} hitSlop={10}>
            <Text style={[styles.headerBtn, { fontWeight: '700' }, !valid && { opacity: 0.3 }]}>Save</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.amountRow}>
            <Text style={styles.currency}>{currency}</Text>
            <TextInput
            keyboardAppearance={colors.keyboard}
              value={amount}
              onChangeText={(t) => setAmount(t.replace(/[^0-9.,]/g, ''))}
              placeholder="0"
              placeholderTextColor={colors.placeholder}
              keyboardType="decimal-pad"
              autoFocus={!initial}
              style={styles.amountInput}
            />
          </View>

          <TextInput
            keyboardAppearance={colors.keyboard}
            value={note}
            onChangeText={onNoteChange}
            placeholder="What was it for? (e.g. Swiggy, petrol)"
            placeholderTextColor={colors.muted}
            style={styles.input}
            returnKeyType="done"
          />

          <Text style={styles.label}>Category</Text>
          <View style={styles.grid}>
            {CATEGORIES.map((c) => {
              const sel = c.key === category;
              return (
                <Pressable
                  key={c.key}
                  onPress={() => { setCategory(c.key); setCategoryTouched(true); Haptics.selectionAsync().catch(() => {}); }}
                  style={[styles.chip, sel && { backgroundColor: c.color + '1F', borderColor: c.color }]}
                >
                  <Icon name={c.ion} size={24} color={sel ? c.color : colors.muted} />
                  <Text style={[styles.chipText, sel && { color: colors.text, fontWeight: '700' }]} numberOfLines={1} adjustsFontSizeToFit>
                    {(c.short ?? c.label.split(' ')[0])}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Paid with</Text>
          <View style={styles.segment}>
            {METHODS.filter((m) => m.key !== 'other').map((m) => (
              <Pressable key={m.key} onPress={() => setMethod(m.key)} style={[styles.segItem, method === m.key && styles.segItemSel]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Icon name={m.ion} size={15} color={method === m.key ? colors.onPrimary : colors.muted} /><Text style={[styles.segText, method === m.key && styles.segTextSel]}>{m.label}</Text></View>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Date</Text>
          <View style={styles.dateRow}>
            <Pressable style={styles.dateBtn} onPress={() => setDate(toISODate(addDays(parseISODate(date), -1)))}>
              <Icon name="chevron-back" size={22} color={colors.primary} />
            </Pressable>
            <Text style={styles.dateText}>{dayLabel(date)}</Text>
            <Pressable
              style={[styles.dateBtn, isToday && { opacity: 0.3 }]}
              disabled={isToday}
              onPress={() => setDate(toISODate(addDays(parseISODate(date), 1)))}
            >
              <Icon name="chevron-forward" size={22} color={colors.primary} />
            </Pressable>
          </View>

          {initial && (
            <Pressable onPress={confirmDelete} style={styles.deleteBtn}>
              <Text style={styles.deleteText}>Delete expense</Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = themedStyles(() => ({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, paddingTop: Platform.OS === 'android' ? 40 : 16, backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.border },
  headerTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  headerBtn: { fontSize: 16, color: colors.primary },
  body: { padding: 20, gap: 10, paddingBottom: 60 },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 18 },
  currency: { fontSize: 34, fontWeight: '700', color: colors.muted, marginRight: 6 },
  amountInput: { fontSize: 52, fontWeight: '800', color: colors.text, minWidth: 80, textAlign: 'center' },
  input: { backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 14, fontSize: 16, color: colors.text },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, marginTop: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-start' },
  chip: { width: '23%', aspectRatio: 1.05, borderRadius: 14, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', gap: 4 },
  chipText: { fontSize: 12, color: colors.muted },
  segment: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 4 },
  segItem: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  segItemSel: { backgroundColor: colors.primary },
  segText: { fontSize: 13, color: colors.text, fontWeight: '600' },
  segTextSel: { color: colors.onPrimary },
  dateRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius, borderWidth: 1, borderColor: colors.border, padding: 6 },
  dateBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dateArrow: { fontSize: 26, color: colors.primary },
  dateText: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '600', color: colors.text },
  deleteBtn: { marginTop: 24, padding: 14, borderRadius: 12, alignItems: 'center', backgroundColor: colors.dangerSoft },
  deleteText: { color: colors.danger, fontWeight: '700', fontSize: 15 },
}));
