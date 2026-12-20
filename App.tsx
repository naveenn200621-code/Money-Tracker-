import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, AppState, Platform, Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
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
import { applyTheme, colors, gradients, themedStyles } from './src/theme';
import { Icon } from './src/components/Icon';
import { Coin3D } from './src/components/three/Coin3D';

type Tab = 'overview' | 'activity' | 'import' | 'settings';
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'overview', label: 'Overview', icon: 'pie-chart' },
  { key: 'activity', label: 'Expenses', icon: 'receipt' },
  { key: 'import', label: 'Bank & UPI', icon: 'flash' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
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

  // Theme: pick light/dark before anything renders; children remount (key) so every style picks it up.
  const system = useColorScheme();
  const themeName = store.settings.theme === 'system' ? (system === 'light' ? 'light' : 'dark') : store.settings.theme;
  applyTheme(themeName);

  // App lock with fingerprint / Face ID / phone PIN.
  const [locked, setLocked] = useState(true);
  const lockReady = useRef(false);
  const unlock = useCallback(async () => {
    try {
      const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Money Tracker', cancelLabel: 'Cancel' });
      if (res.success) setLocked(false);
    } catch {
      setLocked(false); // never trap the user out of their own data if the sensor errors
    }
  }, []);
  useEffect(() => {
    if (!store.loaded || lockReady.current) return;
    lockReady.current = true;
    if (store.settings.appLock) unlock();
    else setLocked(false);
  }, [store.loaded, store.settings.appLock, unlock]);
  useEffect(() => {
    let leftAt = 0;
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'background') leftAt = Date.now();
      if (st === 'active' && leftAt && store.settings.appLock && Date.now() - leftAt > 30000) {
        setLocked(true);
        unlock();
      }
    });
    return () => sub.remove();
  }, [store.settings.appLock, unlock]);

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

  if (store.settings.appLock && locked) {
    return (
      <View key={themeName} style={[styles.fill, styles.lock]}>
        <StatusBar style={colors.statusBar} />
        <Coin3D symbol={store.settings.currency} size={110} />
        <Text style={styles.lockTitle}>Money Tracker is locked</Text>
        <Text style={styles.lockSub}>Your spending data is private and stays on this phone.</Text>
        <Pressable onPress={unlock} style={({ pressed }) => [styles.lockBtn, pressed && { opacity: 0.8 }]}>
          <Icon name="finger-print" size={22} color={colors.onPrimary} />
          <Text style={styles.lockBtnText}>Unlock</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <SafeAreaView key={themeName} style={styles.fill} edges={['top', 'left', 'right']}>
      <StatusBar style={colors.statusBar} />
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
        <Pressable onPress={openNew} accessibilityRole="button" accessibilityLabel="Add expense" style={({ pressed }) => [styles.fab, { bottom: 92 + insets.bottom }, pressed && { transform: [{ scale: 0.92 }] }]}>
          <LinearGradient colors={gradients.fab} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fabInner}>
            <Icon name="add" size={32} color={colors.onPrimary} />
          </LinearGradient>
        </Pressable>
      )}

      <View style={[styles.tabBar, { bottom: Math.max(insets.bottom, 12) }]}>
        {TABS.map((t) => {
          const sel = tab === t.key;
          return (
            <Pressable key={t.key} onPress={() => { setTab(t.key); Haptics.selectionAsync().catch(() => {}); }} style={styles.tabItem}>
              <View style={[styles.tabIconWrap, sel && styles.tabIconSel]}>
                <Icon name={sel ? t.icon : `${t.icon}-outline`} size={22} color={sel ? colors.primary : colors.muted} />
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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="checkmark-circle" size={18} color={colors.good} /><Text style={styles.toastText}>{toast}</Text></View>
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

const styles = themedStyles(() => ({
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
  toast: { position: 'absolute', left: 16, right: 16, backgroundColor: colors.toast, borderWidth: 1, borderColor: colors.primary + '80', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16 },
  toastText: { color: '#fff', fontSize: 14, fontWeight: '600', flexShrink: 1 },
  lock: { alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  lockTitle: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 12 },
  lockSub: { fontSize: 14, color: colors.muted, textAlign: 'center', lineHeight: 20 },
  lockBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 16, marginTop: 18 },
  lockBtnText: { color: colors.onPrimary, fontSize: 16, fontWeight: '800' },
  tabBar: {
    position: 'absolute', left: 14, right: 14, flexDirection: 'row', backgroundColor: colors.tabBar, borderRadius: 26,
    borderWidth: 1, borderColor: colors.border, paddingVertical: 8,
    ...Platform.select({ ios: { shadowColor: colors.shadow, shadowOpacity: colors.shadowOpacity, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } }, default: { elevation: 16 } }),
  },
  tabItem: { flex: 1, alignItems: 'center', gap: 2 },
  tabIconWrap: { paddingHorizontal: 16, paddingVertical: 4, borderRadius: 14 },
  tabIconSel: { backgroundColor: colors.primarySoft, transform: [{ scale: 1.08 }] },
  tabIcon: { fontSize: 20 },
  tabLabel: { fontSize: 11, color: colors.muted, fontWeight: '600' },
  tabLabelSel: { color: colors.primary },
}));
