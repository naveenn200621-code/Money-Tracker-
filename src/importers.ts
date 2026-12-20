import { Expense, newId, PaymentMethod, toISODate } from './data';

export type ParsedTxn = Omit<Expense, 'id'>;

// ---------- auto categorisation from merchant / description ----------
const RULES: [string, RegExp][] = [
  ['food', /zomato|swiggy|domino|pizza|kfc|mcdonald|burger|starbucks|cafe|coffee|restaurant|hotel|dine|eatsure|chai|bakery|biryani|\btea\b|juice|canteen|mess|dhaba|sweets|bhavan|udupi/i],
  ['groceries', /bigbasket|blinkit|zepto|grofers|dmart|d-mart|reliance ?fresh|more retail|jiomart|instamart|grocery|supermarket|kirana|nature'?s basket|spencer/i],
  ['transport', /uber|ola|rapido|metro|irctc|redbus|petrol|fuel|diesel|hpcl|iocl|bpcl|indian ?oil|shell|fastag|parking|namma yatri|toll/i],
  ['shopping', /amazon|flipkart|myntra|ajio|meesho|nykaa|tata ?cliq|croma|reliance digital|decathlon|lifestyle|westside|ikea|shopping|mall/i],
  ['bills', /airtel|jio|vodafone|\bvi\b|bsnl|electricity|bescom|tneb|msedcl|tata power|adani|water|gas|broadband|recharge|bill ?pay|postpaid|dth|tata ?play|insurance|lic\b|emi/i],
  ['rent', /rent|nobroker|housing|society|maintenance|landlord/i],
  ['health', /apollo|pharm|medplus|netmeds|1mg|pharmeasy|hospital|clinic|diagnostic|lab|doctor|practo|cult\.?fit|gym/i],
  ['entertainment', /netflix|spotify|hotstar|prime ?video|youtube|bookmyshow|pvr|inox|cinema|steam|playstation|gaana|zee5|sonyliv|jiocinema/i],
  ['education', /school|college|universit|udemy|coursera|byju|unacademy|tuition|fees|book ?store|exam/i],
  ['travel', /makemytrip|goibibo|cleartrip|yatra|indigo|air ?india|vistara|spicejet|akasa|oyo|airbnb|booking\.com|agoda|ixigo/i],
];

export const guessCategory = (text: string) => RULES.find(([, re]) => re.test(text))?.[0] ?? 'other';

const guessMethod = (text: string): PaymentMethod => {
  if (/^sent rs|\bupi\b|vpa|@ok|@ybl|@ibl|@axl|@paytm|@apl|gpay|phonepe|paytm|bhim/i.test(text)) return 'upi';
  if (/atm|cash withdrawal|withdrawn at/i.test(text)) return 'cash';
  if (/card|\bpos\b|ecom|tap and pay|contactless/i.test(text)) return 'card';
  if (/neft|imps|rtgs|net ?banking|\bnach\b|ecs|auto ?debit|standing instruction/i.test(text)) return 'netbanking';
  return 'other';
};

// ---------- dates ----------
const MON: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const fullYear = (y: string) => (y.length === 2 ? 2000 + Number(y) : Number(y));

export function parseDateLoose(text: string): string | null {
  let m = text.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (m) return safeDate(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  m = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/);
  if (m) return safeDate(fullYear(m[3]), Number(m[2]) - 1, Number(m[1]));
  m = text.match(/\b(\d{1,2})[- ]?([A-Za-z]{3})[A-Za-z]*[-, ]*(\d{2,4})\b/);
  if (m && MON[m[2].toLowerCase()] !== undefined) return safeDate(fullYear(m[3]), MON[m[2].toLowerCase()], Number(m[1]));
  return null;
}

function safeDate(y: number, mo: number, d: number): string | null {
  const dt = new Date(y, mo, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo || dt.getDate() !== d) return null;
  if (dt.getTime() > Date.now() + 86400000) return null;
  return toISODate(dt);
}

// ---------- SMS / notification text ----------
const AMOUNT = /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i;
const DEBIT_WORDS = /debited|spent|paid|sent|withdrawn|purchase|txn of|transaction of|payment of|charged|dr\b|debit/i;
const SKIP_WORDS = /\botp\b|one time password|will be debited|is due|due on|request(ed)? (money|rs|inr)|collect request|minimum amount|statement (is|for)|offer|cashback of|credit limit|declined|failed|reversed|refund/i;

const cleanMerchant = (raw: string) => {
  let s = raw.trim().replace(/\s+/g, ' ');
  if (s.includes('@')) s = s.split('@')[0].replace(/[._-]+/g, ' ').replace(/\d{6,}/g, '').trim(); // a VPA
  s = s.replace(/^(vpa|mr\.?|ms\.?|m\/s)\s+/i, '').replace(/[.\-*]+$/, '').trim();
  if (!s || /^x+\d+$/i.test(s) || /^a\/?c/i.test(s)) return '';
  if (s === s.toUpperCase()) s = s.toLowerCase();
  return s.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 40);
};

const NOISE = /^(upi|pos|neft|imps|rtgs|ach|nach|ecom|atm|mb|ib|dr|cr|p2a|p2m|ref|txn|debit|purchase|payment|bil|onl|inb|vps|ips|to|by|from)$/i;
function statementMerchant(desc: string): string {
  const parts = desc.split(/[\/|\-:]+|\s{2,}/).flatMap((p) => p.split(' ')).map((p) => p.trim()).filter(Boolean);
  const words = parts.filter((p) => !NOISE.test(p) && !/\d{3,}|x{3,}/i.test(p) && /[a-z]{2,}/i.test(p) && !p.includes('@'));
  return cleanMerchant(words.slice(0, 3).join(' '));
}

function findMerchant(text: string): string {
  const stop = '(?=\\s+(?:on|ref|refno|ref no|upi|avl|avbl|via|from|using|thru|through|for|dated|txn|is|if|-)\\b|[.,;(]|$)';
  const patterns = [
    /;\s*([A-Za-z0-9 .&'_-]{2,40}?)\s+credited/i, // ICICI: "...; SWIGGY credited."
    new RegExp(`(?:trf to|transfer(?:red)? to|paid to|sent to|towards|info:?)\\s+([^\\n]{2,60}?)${stop}`, 'i'),
    new RegExp(`\\bto\\s+(?:vpa\\s+)?([^\\n]{2,60}?)${stop}`, 'i'),
    new RegExp(`\\bat\\s+([^\\n]{2,60}?)${stop}`, 'i'),
    /([a-z0-9.\-_]{2,}@[a-z]{2,})/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      const name = cleanMerchant(m[1]);
      if (name) return name;
    }
  }
  return '';
}

export function parseSms(text: string): ParsedTxn | null {
  const t = text.replace(/\s+/g, ' ').trim();
  if (!t || SKIP_WORDS.test(t)) return null;
  const isDebit = DEBIT_WORDS.test(t);
  const isCreditOnly = /credited|received|deposited/i.test(t) && !/debited|spent|paid|sent/i.test(t);
  if (!isDebit || isCreditOnly) return null;

  let m = t.match(AMOUNT) ?? t.match(/debited (?:by|for|with)\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (!m) return null;
  const amount = Number(m[1].replace(/,/g, ''));
  if (!amount || amount <= 0) return null;

  const merchant = findMerchant(t);
  const refMatch = t.match(/(?:ref(?:\s?no)?|refno|utr|rrn|txn id|transaction id)[\s.:#-]*([A-Za-z0-9]{6,})/i);
  return {
    amount,
    note: merchant,
    category: guessCategory(`${merchant} ${t}`),
    date: parseDateLoose(t) ?? toISODate(new Date()),
    method: guessMethod(t),
    source: 'sms',
    ref: refMatch ? refMatch[1] : undefined,
  };
}

/** Splits pasted text into separate messages and parses each one. */
export function parseSmsBatch(text: string) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  let messages = blocks;
  if (blocks.length === 1) {
    const lines = blocks[0].split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length > 1 && lines.filter((l) => AMOUNT.test(l)).length > 1) messages = lines;
  }
  const parsed: ParsedTxn[] = [];
  let skipped = 0;
  for (const msg of messages) {
    const p = parseSms(msg);
    if (p) parsed.push(p);
    else skipped++;
  }
  return { parsed, skipped };
}

// ---------- bank statement CSV ----------
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
}

const num = (s: string | undefined) => {
  if (!s) return 0;
  const n = Number(s.replace(/[^\d.\-]/g, ''));
  return isFinite(n) ? n : 0;
};

export function parseStatement(text: string) {
  const rows = parseCSV(text);
  const headerIdx = rows.findIndex((r) => {
    const h = r.join(' ').toLowerCase();
    return /date/.test(h) && /(debit|withdrawal|amount|dr)/.test(h);
  });
  if (headerIdx < 0) return { parsed: [] as ParsedTxn[], skipped: rows.length, error: "Couldn't find a header row with Date and Debit/Withdrawal/Amount columns." };

  const header = rows[headerIdx].map((h) => h.toLowerCase());
  const col = (re: RegExp) => header.findIndex((h) => re.test(h));
  const dateCol = col(/^(txn |transaction |value )?date|date/);
  const descCol = col(/narration|description|particulars|remarks|details|merchant|payee/);
  const debitCol = col(/debit|withdrawal|\bdr\b/);
  const amountCol = debitCol < 0 ? col(/amount/) : -1;
  const typeCol = col(/^(type|cr\/dr|dr\/cr|txn type)$/);

  const parsed: ParsedTxn[] = [];
  let skipped = 0;
  for (const r of rows.slice(headerIdx + 1)) {
    const date = parseDateLoose(r[dateCol] ?? '');
    let amount = 0;
    if (debitCol >= 0) amount = num(r[debitCol]);
    else if (amountCol >= 0) {
      const a = num(r[amountCol]);
      const type = typeCol >= 0 ? (r[typeCol] ?? '').toLowerCase() : '';
      if (type) amount = /dr|debit|withdraw/.test(type) ? Math.abs(a) : 0;
      else amount = a < 0 ? -a : 0; // signed amounts: negatives are spends
    }
    if (!date || amount <= 0) { skipped++; continue; }
    const desc = descCol >= 0 ? r[descCol] : '';
    const merchant = statementMerchant(desc);
    parsed.push({
      amount,
      note: merchant,
      category: guessCategory(desc),
      date,
      method: guessMethod(desc),
      source: 'statement',
    });
  }
  return { parsed, skipped, error: undefined as string | undefined };
}

export const withIds = (list: ParsedTxn[]): Expense[] => list.map((p) => ({ ...p, id: newId() }));
