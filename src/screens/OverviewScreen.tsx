import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  addMonths, byCategory, byMethod, categoryOf, daysInMonth, Expense, expensesInMonth, formatMoney,
  monthKey, monthlyTrend, Settings, shortMonth, sum,
} from '../data';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { colors, radius, themedStyles } from '../theme';
import { TiltCard } from '../components/three/TiltCard';
import { Pie3D } from '../components/three/Pie3D';
import { Bars3D } from '../components/three/Bars3D';
import { Coin3D } from '../components/three/Coin3D';
import { CategoryIcon, Icon, IconTile } from '../components/Icon';

type Props = { expenses: Expense[]; settings: Settings; month: Date; onMonthChange: (d: Date) => void };

export function OverviewScreen({ expenses, settings, month, onMonthChange }: Props) {
  const cur = settings.currency;
  const money = (n: number) => formatMoney(n, cur);
  const list = expensesInMonth(expenses, month);
  const prevList = expensesInMonth(expenses, addMonths(month, -1));
  const total = sum(list);
  const prevTotal = sum(prevList);
  const cats = byCategory(list);
  const prevCats = new Map(byCategory(prevList).map((c) => [c.category.key, c.total]));
  const trend = monthlyTrend(expenses, month);
  const maxTrend = Math.max(1, ...trend.map((t) => t.total));

  const isCurrentMonth = monthKey(month) === monthKey(new Date());
  const daysElapsed = isCurrentMonth ? new Date().getDate() : daysInMonth(month);
  const dailyAvg = total / daysElapsed;
  const projected = isCurrentMonth ? dailyAvg * daysInMonth(month) : total;
  const change = prevTotal > 0 ? (total - prevTotal) / prevTotal : null;
  const biggest = list.reduce<Expense | null>((b, e) => (!b || e.amount > b.amount ? e : b), null);

  // Category that grew the most vs last month (absolute amount)
  const growth = cats
    .map((c) => ({ c, prev: prevCats.get(c.category.key) ?? 0 }))
    .filter((g) => g.prev > 0 && g.c.total > g.prev)
    .sort((a, b) => b.c.total - b.prev - (a.c.total - a.prev))[0];

  const budget = settings.monthlyBudget;
  const budgetUsed = budget > 0 ? total / budget : 0;
  const budgetColor = budgetUsed >= 1 ? colors.danger : budgetUsed >= 0.8 ? colors.warn : colors.good;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greet}>{greeting()}</Text>
          <Text style={styles.brand}>Money Tracker</Text>
        </View>
        <View style={styles.trust}>
          <Icon name="shield-checkmark" size={14} color={colors.good} />
          <Text style={styles.trustText}>Private · on this phone</Text>
        </View>
      </View>
      <MonthSwitcher month={month} onChange={onMonthChange} />

      {/* Total: a 3D card that tilts with the phone */}
      <TiltCard>
        <View style={styles.heroTop}>
          <Text style={styles.heroLabel}>SPENT IN {shortMonth(month).toUpperCase()}</Text>
          <View style={styles.chipGlass}><Text style={styles.chipGlassText}>{list.length} txns</Text></View>
        </View>
        <Text style={styles.heroAmount} adjustsFontSizeToFit numberOfLines={1}>{money(total)}</Text>
        {change !== null ? (
          <View style={[styles.delta, { backgroundColor: change > 0 ? 'rgba(248,113,113,0.25)' : 'rgba(52,211,153,0.25)' }]}>
            <Text style={styles.deltaText}>
              {change >= 0 ? '▲' : '▼'} {Math.abs(change * 100).toFixed(0)}% vs {shortMonth(addMonths(month, -1))} · {money(prevTotal)}
            </Text>
          </View>
        ) : (
          <Text style={styles.heroSub}>Daily average {money(dailyAvg)}</Text>
        )}
        {budget > 0 && (
          <View style={{ marginTop: 16 }}>
            <View style={styles.budgetTrack}>
              <View style={[styles.budgetFill, { width: `${Math.min(100, budgetUsed * 100)}%`, backgroundColor: budgetColor }]} />
            </View>
            <Text style={styles.heroSub}>
              {budgetUsed >= 1 ? `Over budget by ${money(total - budget)}` : `${money(budget - total)} left of ${money(budget)}`}
            </Text>
          </View>
        )}
      </TiltCard>

      {/* quick stats */}
      {list.length > 0 && (
        <View style={styles.statsRow}>
          <Stat label="Per day" value={money(dailyAvg)} />
          <Stat label={isCurrentMonth ? 'Forecast' : 'Total'} value={money(projected)} tone={budget > 0 && projected > budget ? colors.danger : undefined} />
          <Stat label="Biggest" value={biggest ? money(biggest.amount) : '-'} />
        </View>
      )}

      {list.length === 0 ? (
        <View style={[styles.card, { alignItems: 'center', paddingVertical: 28 }]}>
          <Coin3D symbol={cur} />
          <Text style={styles.emptyTitle}>No expenses this month</Text>
          <Text style={[styles.muted, { textAlign: 'center' }]}>Turn on automatic import in Bank & UPI, or tap + to add one. Your spending breakdown appears here.</Text>
        </View>
      ) : (
        <>
          {/* Insights */}
          <Text style={styles.section}>Insights</Text>
          <View style={styles.card}>
            {cats[0] && (
              <Insight
                icon={cats[0].category.ion} tint={cats[0].category.color}
                text={`You spend the most on ${cats[0].category.label}: ${money(cats[0].total)}, which is ${(cats[0].share * 100).toFixed(0)}% of this month.`}
              />
            )}
            {growth && (
              <Insight
                icon="trending-up" tint={colors.danger}
                text={`${growth.c.category.label} is up ${money(growth.c.total - growth.prev)} compared with last month.`}
              />
            )}
            {biggest && (
              <Insight
                icon="receipt" tint={colors.primary}
                text={`Biggest single expense: ${money(biggest.amount)} on ${biggest.note || categoryOf(biggest.category).label}.`}
              />
            )}
            <Insight icon="calendar" tint={colors.accent} text={`You spend about ${money(dailyAvg)} a day.`} />
            {isCurrentMonth && (
              <Insight
                icon="analytics" tint={colors.warn}
                text={
                  budget > 0 && projected > budget
                    ? `At this pace you'll spend ${money(projected)} this month, ${money(projected - budget)} over budget.`
                    : `At this pace you'll spend about ${money(projected)} this month.`
                }
              />
            )}
          </View>

          {/* Category breakdown */}
          <Text style={styles.section}>Where your money goes</Text>
          <View style={styles.card}>
            <Pie3D data={cats.map((c) => ({ value: c.total, color: c.category.color }))} size={240} />
            <View style={styles.legendTop}>
              <Text style={styles.legendBig}>{(cats[0].share * 100).toFixed(0)}%</Text>
              <Text style={styles.muted}>of your money went to {cats[0].category.label}</Text>
            </View>
            {cats.map((c) => (
              <View key={c.category.key} style={styles.catRow}>
                <CategoryIcon category={c.category} size={40} />
                <View style={{ flex: 1 }}>
                  <View style={styles.catHeader}>
                    <Text style={styles.catLabel}>{c.category.label}</Text>
                    <Text style={styles.catAmount}>{money(c.total)}</Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${(c.total / cats[0].total) * 100}%`, backgroundColor: c.category.color }]} />
                  </View>
                  <Text style={styles.catSub}>
                    {(c.share * 100).toFixed(1)}% · {c.count} expense{c.count === 1 ? '' : 's'}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* Payment method split */}
          <Text style={styles.section}>How you paid</Text>
          <View style={[styles.card, styles.methods]}>
            {byMethod(list).map((m) => (
              <View key={m.method.key} style={styles.methodTile}>
                <IconTile name={m.method.ion} color={colors.primary} bg={colors.primarySoft} size={34} />
                <Text style={styles.methodAmt}>{money(m.total)}</Text>
                <Text style={styles.catSub}>{m.method.label} · {(m.share * 100).toFixed(0)}%</Text>
              </View>
            ))}
          </View>
        </>
      )}

      {/* Trend */}
      <Text style={styles.section}>Last 6 months</Text>
      <View style={styles.card}>
        <Bars3D
          data={trend.map((t) => ({ label: shortMonth(t.month), value: t.total, highlight: monthKey(t.month) === monthKey(month) }))}
          format={compact}
        />
      </View>
    </ScrollView>
  );
}

const compact = (n: number) => (n >= 100000 ? `${(n / 100000).toFixed(1)}L` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${Math.round(n)}`);

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, tone ? { color: tone } : null]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    </View>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function Insight({ icon, tint, text }: { icon: string; tint: string; text: string }) {
  return (
    <View style={styles.insight}>
      <IconTile name={icon} color={tint} bg={tint + '1F'} size={36} />
      <Text style={styles.insightText}>{text}</Text>
    </View>
  );
}

const styles = themedStyles(() => ({
  container: { padding: 16, paddingBottom: 160, gap: 10 },
  card: { backgroundColor: colors.card, borderRadius: radius, padding: 16, borderWidth: 1, borderColor: colors.border },
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  greet: { fontSize: 13, color: colors.muted, fontWeight: '600' },
  brand: { fontSize: 24, color: colors.text, fontWeight: '900', letterSpacing: -0.5 },
  trust: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.goodSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  trustText: { fontSize: 11, fontWeight: '700', color: colors.good },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  chipGlass: { backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  chipGlassText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  heroAmount: { color: '#fff', fontSize: 44, fontWeight: '900', marginTop: 10, letterSpacing: -1 },
  heroSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 8 },
  delta: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, marginTop: 8 },
  deltaText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  budgetTrack: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' },
  budgetFill: { height: 8, borderRadius: 4 },
  statsRow: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: colors.border },
  statLabel: { fontSize: 11, color: colors.muted, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  statValue: { fontSize: 16, color: colors.text, fontWeight: '800', marginTop: 4 },
  section: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 14, marginLeft: 2 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: colors.text, marginBottom: 6 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  insight: { flexDirection: 'row', gap: 12, paddingVertical: 8, alignItems: 'center' },
  insightIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.cardHi, alignItems: 'center', justifyContent: 'center' },
  insightText: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 20 },
  legendTop: { alignItems: 'center', marginTop: 4, marginBottom: 10 },
  legendBig: { fontSize: 22, fontWeight: '900', color: colors.text },
  catRow: { flexDirection: 'row', gap: 12, paddingVertical: 9, alignItems: 'center' },
  catIcon: { fontSize: 22, width: 40, height: 40, lineHeight: 40, textAlign: 'center', borderRadius: 12, backgroundColor: colors.cardHi, overflow: 'hidden' },
  catHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  catLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
  catAmount: { fontSize: 14, fontWeight: '800', color: colors.text },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: colors.cardHi, marginTop: 7, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  catSub: { fontSize: 12, color: colors.muted, marginTop: 4 },
  methods: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  methodTile: { flexGrow: 1, minWidth: '28%', backgroundColor: colors.cardHi, borderRadius: 14, padding: 12, gap: 2 },
  methodAmt: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 4 },
}));
