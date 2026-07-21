// گھر کا حساب — Local-first data store
// Source of truth = device (Legend-State + AsyncStorage). Sab kuch foran local par.
// Supabase sync baad mein add hoga (jab keys aayengi) — 'synced' flag isi liye hai.

import { observable, when } from '@legendapp/state';
import { configureObservablePersistence, persistObservable } from '@legendapp/state/persist';
import { ObservablePersistAsyncStorage } from '@legendapp/state/persist-plugins/async-storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { uid, ymOf, todayStr } from '@/lib/format';
import type { Category, Unit } from '@/theme/tokens';

export interface Entry {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  qty?: number;
  unit?: Unit;
  amount: number; // rupees (Western int)
  category: Category;
  person?: string;
  note?: string;
  createdAt: number;
  updatedAt: number;
  deleted?: boolean;
  synced?: boolean;
}
export interface Budget {
  id: string;
  ym: string; // YYYY-MM
  startAmount: number;
  updatedAt: number;
  synced?: boolean;
}
export interface DayNote {
  id: string;
  date: string;
  text: string;
  updatedAt: number;
  deleted?: boolean;
  synced?: boolean;
}
export interface Settings {
  textScale: number; // 1 = بڑا, 1.15 = اور بڑا
  urduNumbers: boolean;
  voice: boolean;
}

// ---- persistence ----
configureObservablePersistence({
  pluginLocal: ObservablePersistAsyncStorage,
  localOptions: { asyncStorage: { AsyncStorage } },
});

export const store$ = observable({
  entries: {} as Record<string, Entry>,
  budgets: {} as Record<string, Budget>, // key = ym
  notes: {} as Record<string, DayNote>,
  settings: { textScale: 1, urduNumbers: true, voice: true } as Settings,
  seeded: false,
});

const persistInfo = persistObservable(store$, { local: 'ghar-ka-hisab-v1' });
export const isLoaded$ = persistInfo.state.isLoadedLocal;

// ---- reads (observer components ke andar reactive) ----
export function activeEntries(): Entry[] {
  return Object.values(store$.entries.get()).filter((e) => e && !e.deleted);
}
export function monthEntries(ym: string): Entry[] {
  return activeEntries()
    .filter((e) => ymOf(e.date) === ym)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
}
export function dayEntries(date: string): Entry[] {
  return activeEntries()
    .filter((e) => e.date === date)
    .sort((a, b) => b.createdAt - a.createdAt);
}
export function monthSpent(ym: string): number {
  return monthEntries(ym).reduce((s, e) => s + e.amount, 0);
}
export function dayTotal(date: string): number {
  return dayEntries(date).reduce((s, e) => s + e.amount, 0);
}
export function budgetOf(ym: string): number {
  return store$.budgets[ym].get()?.startAmount ?? 0;
}
export function baqiOf(ym: string): number {
  return budgetOf(ym) - monthSpent(ym);
}
export function monthDays(ym: string): string[] {
  const set = new Set(monthEntries(ym).map((e) => e.date));
  return [...set].sort((a, b) => (a < b ? 1 : -1));
}
export function searchEntries(q: string): Entry[] {
  const s = q.trim();
  if (!s) return [];
  return activeEntries()
    .filter((e) => e.name.includes(s))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}
export function itemHistory(name: string): Entry[] {
  return activeEntries()
    .filter((e) => e.name === name)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}
export function recentNames(limit = 8): string[] {
  const seen = new Map<string, number>();
  for (const e of activeEntries()) seen.set(e.name, (seen.get(e.name) ?? 0) + 1);
  return [...seen.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]).slice(0, limit);
}
export function monthNotes(ym: string): DayNote[] {
  return Object.values(store$.notes.get())
    .filter((n) => n && !n.deleted && ymOf(n.date) === ym)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

// ---- writes ----
export function addEntry(p: {
  date: string;
  name: string;
  amount: number;
  category: Category;
  qty?: number;
  unit?: Unit;
  person?: string;
  note?: string;
}): string {
  const id = uid();
  const now = Date.now();
  store$.entries[id].set({
    id,
    date: p.date,
    name: p.name.trim(),
    qty: p.qty,
    unit: p.unit,
    amount: p.amount,
    category: p.category,
    person: p.person?.trim() || undefined,
    note: p.note?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
    synced: false,
  });
  return id;
}
export function deleteEntry(id: string): void {
  store$.entries[id].assign({ deleted: true, updatedAt: Date.now(), synced: false });
}
export function setBudget(ym: string, amount: number): void {
  const now = Date.now();
  const cur = store$.budgets[ym].get();
  if (cur) store$.budgets[ym].assign({ startAmount: amount, updatedAt: now, synced: false });
  else store$.budgets[ym].set({ id: uid(), ym, startAmount: amount, updatedAt: now, synced: false });
}
export function addNote(date: string, text: string): string {
  const id = uid();
  store$.notes[id].set({ id, date, text: text.trim(), updatedAt: Date.now(), synced: false });
  return id;
}
export function deleteNote(id: string): void {
  store$.notes[id].assign({ deleted: true, updatedAt: Date.now(), synced: false });
}

// ---- developer / admin helpers (dev screen ke liye) ----
export function pendingCount(): number {
  const e = Object.values(store$.entries.get()).filter((x) => x && x.synced !== true).length;
  const n = Object.values(store$.notes.get()).filter((x) => x && x.synced !== true).length;
  const b = Object.values(store$.budgets.get()).filter((x) => x && x.synced !== true).length;
  return e + n + b;
}
export function stats() {
  return {
    entries: activeEntries().length,
    notes: Object.values(store$.notes.get()).filter((n) => n && !n.deleted).length,
    budgets: Object.keys(store$.budgets.get()).length,
    pending: pendingCount(),
  };
}
export function exportAll(): string {
  return JSON.stringify(
    { entries: store$.entries.get(), budgets: store$.budgets.get(), notes: store$.notes.get(), exportedAt: new Date().toISOString() },
    null,
    2,
  );
}
export function clearAll(): void {
  store$.entries.set({});
  store$.budgets.set({});
  store$.notes.set({});
  store$.seeded.set(false);
}
export function reseed(): void {
  clearAll();
  seed();
}

// ---- sample data (pehli dafa, taake app zinda lage — register jaisa) ----
function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
function p2(n: number) {
  return n < 10 ? `0${n}` : String(n);
}

function seed() {
  const ym = ymOf(todayStr());
  setBudget(ym, 50000);
  const rows: Array<Parameters<typeof addEntry>[0]> = [
    { date: daysAgo(0), name: 'گوشت', qty: 1, unit: 'کلو', amount: 380, category: 'گروسری' },
    { date: daysAgo(0), name: 'پیاز', qty: 2, unit: 'کلو', amount: 160, category: 'گروسری' },
    { date: daysAgo(0), name: 'دودھ', amount: 100, category: 'گروسری' },
    { date: daysAgo(0), name: 'دہی', qty: 1, unit: 'پاؤ', amount: 50, category: 'گروسری' },
    { date: daysAgo(1), name: 'ارسلان خرچ', amount: 1500, category: 'فرد', person: 'ارسلان' },
    { date: daysAgo(1), name: 'بجلی بل', amount: 3270, category: 'بل' },
    { date: daysAgo(2), name: 'چاول', qty: 5, unit: 'کلو', amount: 560, category: 'گروسری' },
    { date: daysAgo(2), name: 'آٹا', qty: 2, unit: 'کلو', amount: 280, category: 'گروسری' },
    { date: daysAgo(14), name: 'چاول', qty: 5, unit: 'کلو', amount: 540, category: 'گروسری' },
    { date: daysAgo(30), name: 'چاول', qty: 5, unit: 'کلو', amount: 500, category: 'گروسری' },
  ];
  for (let i = rows.length - 1; i >= 0; i--) addEntry(rows[i]);
  addNote(daysAgo(2), 'مہمان آئے');
  addNote(daysAgo(0), 'فیضان آیا');
  store$.seeded.set(true);
}

// persistence load hone ke baad, agar khali hai to seed
when(isLoaded$, () => {
  if (!store$.seeded.peek() && Object.keys(store$.entries.peek()).length === 0) seed();
});
