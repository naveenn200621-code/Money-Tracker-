import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Expense, formatMoney, useStore } from './src/data';
import { useAutoImport } from './src/autoImport';
import { ExpenseSheet } from './src/components/ExpenseSheet';
import { OverviewScreen } from './src/screens/OverviewScreen';
import { ActivityScreen } from './src/screens/ActivityScreen';
import { ImportScreen } from './src/screens/ImportScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { makeSampleData } from './src/sampleData';
import { colors, gradients } from './src/theme';

type Tab = 'overview' | 'activity' | 'import' | 'settings';
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'overview', label: 'Overview', icon: '📊' },
  { key: 'activity', label: 'Expenses', icon: '🧾' },
  { key: 'import', label: 'Bank & UPI', icon: '⚡' },
  { key: 'settings', label: 'Settings', icon: '⚙️' },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const store = useStore();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('overview');
  const [month, setMonth] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastAnim = useRef(new Animated.Value(0)).current;
  const onAutoAdded = useCallback((added: Expense[]) => {
    const total = added.reduce((t, e) => t + e.amount, 0);
    const cur = store.settings.currency;
    setToast(
      added.length === 1
        ? `Added ${formatMoney(total, cur)}${added[0].note ? ` · ${added[0].note}` : ''}`
        : `Added ${added.length} expenses from your bank SMS · ${formatMoney(total, cur)}`
    );
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, [store.settings.currency]);
  useEffect(() => {
    if (!toast) return;
    Animated.spring(toastAnim, { toValue: 1, useNativeDriver: true }).start();
    const t = setTimeout(() => Animated.timing(toastAnim, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => setToast(null)), 3500);
    return () => clearTimeout(t);
  }, [toast, toastAnim]);

  const { syncNow } = useAutoImport({
    loaded: store.loaded,
    settings: store.settings,
    setSettings: store.setSettings,
    addMany: store.addMany,
    onAdded: onAutoAdded,
  });

  const openNew = () => { setEditing(null); setSheetOpen(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
  const openEdit = (e: Expense) => { setEditing(e); setSheetOpen(true); };

  if (!store.loaded) {
    return <View style={[styles.fill, { justifyContent: 'center' }]}><ActivityIndicator color={colors.primary} /></View>;
  }

  return (
    <SafeAreaView style={styles.fill} edges={['top', 'left', 'right']}>
      <StatusBar style="light" />
      <View style={styles.fill}>
        {tab === 'overview' && <OverviewScreen expenses={store.expenses} settings={store.settings} month={month} onMonthChange={setMonth} />}
        {tab === 'activity' && <ActivityScreen expenses={store.expenses} settings={store.settings} month={month} onMonthChange={setMonth} onEdit={openEdit} />}
        {tab === 'import' && <ImportScreen settings={store.settings} onImport={store.addMany} onSettings={store.setSettings} syncNow={syncNow} />}
        {tab === 'settings' && (
          <SettingsScreen
            settings={store.settings}
            expenses={store.expenses}
            onChange={store.setSettings}
            onClearAll={store.clearAll}
            onLoadSample={() => { store.addMany(makeSampleData()); setTab('overview'); }}
          />
        )}
      </View>

      {(tab === 'overview' || tab === 'activity') && (
        <Pressable onPress={openNew} style={({ pressed }) => [styles.fab, { bottom: 92 + insets.bottom }, pressed && { transform: [{ scale: 0.92 }] }]}>
          <LinearGradient colors={gradients.fab} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fabInner}>
            <Text style={styles.fabText}>＋</Text>
          </LinearGradient>
        </Pressable>
      )}

      <View style={[styles.tabBar, { bottom: Math.max(insets.bottom, 12) }]}>
        {TABS.map((t) => {
          const sel = tab === t.key;
          return (
            <Pressable key={t.key} onPress={() => { setTab(t.key); Haptics.selectionAsync().catch(() => {}); }} style={styles.tabItem}>
              <View style={[styles.tabIconWrap, sel && styles.tabIconSel]}>
                <Text style={[styles.tabIcon, !sel && { opacity: 0.55 }]}>{t.icon}</Text>
              </View>
              <Text style={[styles.tabLabel, sel && styles.tabLabelSel]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {toast && (
        <Animated.View
          pointerEvents="none"
          style={[styles.toast, { top: insets.top + 8, opacity: toastAnim, transform: [{ translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }] }]}
        >
          <Text style={styles.toastText}>⚡ {toast}</Text>
        </Animated.View>
      )}

      <ExpenseSheet
        visible={sheetOpen}
        initial={editing}
        currency={store.settings.currency}
        onClose={() => setSheetOpen(false)}
        onSave={store.upsertExpense}
        onDelete={store.deleteExpense}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  fabInner: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  fab: {
    position: 'absolute', right: 20, width: 62, height: 62, borderRadius: 31,
    ...Platform.select({
      ios: { shadowColor: colors.primary, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
      default: { elevation: 12 },
    }),
  },
  fabText: { color: '#fff', fontSize: 30, fontWeight: '300', marginTop: -2 },
  toast: { position: 'absolute', left: 16, right: 16, backgroundColor: '#1E2540', borderWidth: 1, borderColor: 'rgba(124,92,255,0.5)', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16 },
  toastText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  tabBar: {
    position: 'absolute', left: 14, right: 14, flexDirection: 'row', backgroundColor: 'rgba(20,26,42,0.97)', borderRadius: 26,
    borderWidth: 1, borderColor: colors.border, paddingVertical: 8,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } }, default: { elevation: 16 } }),
  },
  tabItem: { flex: 1, alignItems: 'center', gap: 2 },
  tabIconWrap: { paddingHorizontal: 16, paddingVertical: 4, borderRadius: 14 },
  tabIconSel: { backgroundColor: colors.primarySoft, transform: [{ scale: 1.08 }] },
  tabIcon: { fontSize: 20 },
  tabLabel: { fontSize: 11, color: colors.muted, fontWeight: '600' },
  tabLabelSel: { color: colors.primary },
});
