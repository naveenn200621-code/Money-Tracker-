import { addDays, addMonths, Expense, newId, PaymentMethod, toISODate } from './data';

const TEMPLATES: [string, string, number, PaymentMethod][] = [
  ['food', 'Swiggy', 420, 'upi'], ['food', 'Zomato', 380, 'upi'], ['food', 'Cafe Coffee Day', 260, 'card'],
  ['groceries', 'Blinkit', 640, 'upi'], ['groceries', 'DMart', 2100, 'card'], ['transport', 'Uber', 310, 'upi'],
  ['transport', 'Petrol', 1500, 'card'], ['transport', 'Metro recharge', 500, 'upi'], ['shopping', 'Amazon', 1899, 'card'],
  ['shopping', 'Myntra', 1299, 'upi'], ['bills', 'Airtel postpaid', 599, 'netbanking'], ['bills', 'Electricity', 1450, 'upi'],
  ['entertainment', 'Netflix', 649, 'card'], ['entertainment', 'BookMyShow', 540, 'upi'], ['health', 'Apollo Pharmacy', 380, 'upi'],
];

/** Generates three months of realistic sample spending so the charts have something to show. */
export function makeSampleData(): Expense[] {
  const out: Expense[] = [];
  const today = new Date();
  for (let m = 2; m >= 0; m--) {
    const start = addMonths(today, -m);
    const days = m === 0 ? today.getDate() : new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
    out.push({ id: newId(), amount: 15000, category: 'rent', note: 'House rent', date: toISODate(start), method: 'netbanking', source: 'manual' });
    for (let d = 0; d < days; d++) {
      const count = Math.floor(Math.random() * 2.2);
      for (let k = 0; k < count; k++) {
        const [category, note, base, method] = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)];
        const amount = Math.round(base * (0.7 + Math.random() * 0.6));
        out.push({ id: newId(), amount, category, note, date: toISODate(addDays(start, d)), method, source: 'manual' });
      }
    }
  }
  return out;
}
