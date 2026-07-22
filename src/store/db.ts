// گھر کا حساب — Local-first data store + undo/redo + AI actions
// Source of truth = device (Legend-State + AsyncStorage). Sab kuch foran local par.

import { observable, when } from '@legendapp/state';
import { configureObservablePersistence, persistObservable } from '@legendapp/state/persist';
import { ObservablePersistAsyncStorage } from '@legendapp/state/persist-plugins/async-storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { uid, ymOf, todayStr, currentYm, money, dateUrdu } from '@/lib/format';
import { CATEGORIES, type Category, type Unit } from '@/theme/tokens';

export interface Entry {
  id: string; date: string; name: string; qty?: number; unit?: Unit; amount: number;
  category: Category; person?: string; note?: string;
  createdAt: number; updatedAt: number; deleted?: boolean; synced?: boolean;
}
export interface Budget { id: string; ym: string; startAmount: number; updatedAt: number; synced?: boolean; }
export interface DayNote { id: string; date: string; text: string; updatedAt: number; deleted?: boolean; synced?: boolean; }
export interface Settings { textScale: number; urduNumbers: boolean; voice: boolean; autoAccept: boolean; }
// AI keys — device par local (Supabase par sync NAHI hoti). Fallback order = array order.
export interface ApiKey { id: string; provider: 'gemini' | 'grok'; key: string; }

// ---- persistence ----
configureObservablePersistence({
  pluginLocal: ObservablePersistAsyncStorage,
  localOptions: { asyncStorage: { AsyncStorage } },
});

export const store$ = observable({
  entries: {} as Record<string, Entry>,
  budgets: {} as Record<string, Budget>,
  notes: {} as Record<string, DayNote>,
  settings: { textScale: 1, urduNumbers: true, voice: true, autoAccept: false } as Settings,
  dev: { keys: [] as ApiKey[] },
  seeded: false,
});

// ---- AI keys (developer settings) — local only, sync se bahar ----
export function aiKeys(): ApiKey[] { return store$.dev.keys.get() || []; }
export function addAiKey(provider: 'gemini' | 'grok', key: string): void {
  const k = key.trim(); if (!k) return;
  store$.dev.keys.set([...(store$.dev.keys.get() || []), { id: uid(), provider, key: k }]);
}
export function removeAiKey(id: string): void {
  store$.dev.keys.set((store$.dev.keys.get() || []).filter((x) => x.id !== id));
}
export function moveAiKeyUp(id: string): void {
  const arr = [...(store$.dev.keys.get() || [])];
  const i = arr.findIndex((x) => x.id === id);
  if (i > 0) { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; store$.dev.keys.set(arr); }
}

const persistInfo = persistObservable(store$, { local: 'ghar-ka-hisab-v1' });
export const isLoaded$ = persistInfo.state.isLoadedLocal;

// ================= UNDO / REDO =================
export const history$ = observable({ undo: 0, redo: 0 });
const UNDO_MAX = 20;
let undoStack: string[] = [];
let redoStack: string[] = [];
let recording = true;

function currentSnap(): string {
  return JSON.stringify({ entries: store$.entries.peek(), budgets: store$.budgets.peek(), notes: store$.notes.peek() });
}
function restoreSnap(s: string) {
  const o = JSON.parse(s);
  store$.entries.set(o.entries || {});
  store$.budgets.set(o.budgets || {});
  store$.notes.set(o.notes || {});
}
// har mutation se pehle
function snap() {
  if (!recording) return;
  undoStack.push(currentSnap());
  if (undoStack.length > UNDO_MAX) undoStack.shift();
  redoStack = [];
  history$.set({ undo: undoStack.length, redo: 0 });
}
export function undo(): boolean {
  if (!undoStack.length) return false;
  redoStack.push(currentSnap());
  restoreSnap(undoStack.pop() as string);
  history$.set({ undo: undoStack.length, redo: redoStack.length });
  return true;
}
export function redo(): boolean {
  if (!redoStack.length) return false;
  undoStack.push(currentSnap());
  restoreSnap(redoStack.pop() as string);
  history$.set({ undo: undoStack.length, redo: redoStack.length });
  return true;
}

// ---- reads ----
export function activeEntries(): Entry[] {
  return Object.values(store$.entries.get()).filter((e) => e && !e.deleted);
}
export function monthEntries(ym: string): Entry[] {
  return activeEntries().filter((e) => ymOf(e.date) === ym)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
}
export function dayEntries(date: string): Entry[] {
  return activeEntries().filter((e) => e.date === date).sort((a, b) => b.createdAt - a.createdAt);
}
export function monthSpent(ym: string): number { return monthEntries(ym).reduce((s, e) => s + e.amount, 0); }
export function dayTotal(date: string): number { return dayEntries(date).reduce((s, e) => s + e.amount, 0); }
export function budgetOf(ym: string): number { return store$.budgets[ym].get()?.startAmount ?? 0; }
export function baqiOf(ym: string): number { return budgetOf(ym) - monthSpent(ym); }
export function monthDays(ym: string): string[] {
  return [...new Set(monthEntries(ym).map((e) => e.date))].sort((a, b) => (a < b ? 1 : -1));
}
export function searchEntries(q: string): Entry[] {
  const s = q.trim(); if (!s) return [];
  return activeEntries().filter((e) => e.name.includes(s)).sort((a, b) => (a.date < b.date ? 1 : -1));
}
export function itemHistory(name: string): Entry[] {
  return activeEntries().filter((e) => e.name === name).sort((a, b) => (a.date < b.date ? 1 : -1));
}
export function recentNames(limit = 8): string[] {
  const seen = new Map<string, number>();
  for (const e of activeEntries()) seen.set(e.name, (seen.get(e.name) ?? 0) + 1);
  return [...seen.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]).slice(0, limit);
}
export function monthNotes(ym: string): DayNote[] {
  return Object.values(store$.notes.get()).filter((n) => n && !n.deleted && ymOf(n.date) === ym)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}
export function findLatestEntry(name?: string, date?: string, amount?: number): Entry | undefined {
  const nm = (name || '').trim();
  let list = activeEntries();
  if (nm) list = list.filter((e) => e.name === nm || e.name.includes(nm));
  if (date) list = list.filter((e) => e.date === date);
  if (amount != null) list = list.filter((e) => e.amount === Number(amount));
  list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
  return list[0];
}

// ---- writes (har ek se pehle snap()) ----
export function addEntry(p: {
  date: string; name: string; amount: number; category: Category;
  qty?: number; unit?: Unit; person?: string; note?: string;
}): string {
  snap();
  const id = uid(); const now = Date.now();
  store$.entries[id].set({
    id, date: p.date, name: p.name.trim(), qty: p.qty, unit: p.unit, amount: p.amount,
    category: p.category, person: p.person?.trim() || undefined, note: p.note?.trim() || undefined,
    createdAt: now, updatedAt: now, synced: false,
  });
  return id;
}
export function updateEntry(id: string, changes: Partial<Entry>): void {
  snap();
  store$.entries[id].assign({ ...changes, updatedAt: Date.now(), synced: false });
}
export function deleteEntry(id: string): void {
  snap();
  store$.entries[id].assign({ deleted: true, updatedAt: Date.now(), synced: false });
}
export function setBudget(ym: string, amount: number): void {
  snap();
  const now = Date.now(); const cur = store$.budgets[ym].get();
  if (cur) store$.budgets[ym].assign({ startAmount: amount, updatedAt: now, synced: false });
  else store$.budgets[ym].set({ id: uid(), ym, startAmount: amount, updatedAt: now, synced: false });
}
export function addNote(date: string, text: string): string {
  snap();
  const id = uid();
  store$.notes[id].set({ id, date, text: text.trim(), updatedAt: Date.now(), synced: false });
  return id;
}
export function deleteNote(id: string): void {
  snap();
  store$.notes[id].assign({ deleted: true, updatedAt: Date.now(), synced: false });
}

// ================= AI ACTIONS =================
export type AiAction =
  | { type: 'answer'; text: string }
  | { type: 'action'; kind: 'add' | 'delete' | 'update' | 'set_budget' | 'add_note'; payload: any; summary?: string };

function titleOf(e: Entry): string {
  return e.qty && e.unit ? `${e.name} ${e.qty} ${e.unit}` : e.name;
}
function safeCat(c: any): Category {
  return (CATEGORIES as any)[c] ? (c as Category) : 'متفرق';
}

// Confirmation ke liye — kya hoga (kuch badle baghair)
export function previewAiAction(a: AiAction): { ok: boolean; summary: string } {
  if (a.type !== 'action') return { ok: false, summary: '' };
  const p = a.payload || {};
  switch (a.kind) {
    case 'add': {
      const q = p.qty ? ` ${p.qty} ${p.unit || ''}` : '';
      return { ok: !!p.name && Number(p.amount) > 0, summary: `شامل کریں: ${p.name || '؟'}${q} — ${money(Number(p.amount) || 0)} روپے (${CATEGORIES[safeCat(p.category)].label})` };
    }
    case 'delete': {
      const e = findLatestEntry(p.name, p.date, p.amount);
      if (!e) return { ok: false, summary: `"${p.name || ''}" نہیں ملی — کچھ نہیں کروں گا` };
      return { ok: true, summary: `حذف کریں: ${titleOf(e)} — ${money(e.amount)} روپے (${dateUrdu(e.date)})` };
    }
    case 'update': {
      const e = findLatestEntry(p.name, p.date);
      if (!e) return { ok: false, summary: `"${p.name || ''}" نہیں ملی` };
      const c = p.changes || {}; const parts: string[] = [];
      if (c.amount != null) parts.push(`قیمت ${money(Number(c.amount))}`);
      if (c.qty != null) parts.push(`تعداد ${c.qty} ${c.unit || e.unit || ''}`);
      if (c.name) parts.push(`نام ${c.name}`);
      return { ok: parts.length > 0, summary: `تبدیل کریں: ${e.name} → ${parts.join('، ') || '؟'}` };
    }
    case 'set_budget':
      return { ok: Number(p.amount) > 0, summary: `اس مہینے کا بجٹ ${money(Number(p.amount) || 0)} روپے کریں` };
    case 'add_note':
      return { ok: !!p.text, summary: `یادداشت شامل کریں: "${p.text || ''}"` };
    default:
      return { ok: false, summary: 'سمجھ نہیں آیا' };
  }
}

// Accept ke baad — asal amal (snap() andar mutations se hota hai)
export function applyAiAction(a: AiAction): { ok: boolean; message: string } {
  if (a.type !== 'action') return { ok: false, message: '' };
  const p = a.payload || {};
  switch (a.kind) {
    case 'add':
      if (!p.name || !(Number(p.amount) > 0)) return { ok: false, message: 'نامکمل معلومات' };
      addEntry({ date: p.date || todayStr(), name: p.name, amount: Number(p.amount), category: safeCat(p.category), qty: p.qty ? Number(p.qty) : undefined, unit: p.unit });
      return { ok: true, message: `${p.name} شامل ہو گیا` };
    case 'delete': {
      const e = findLatestEntry(p.name, p.date, p.amount);
      if (!e) return { ok: false, message: 'وہ چیز نہیں ملی' };
      deleteEntry(e.id);
      return { ok: true, message: `${e.name} حذف ہو گیا` };
    }
    case 'update': {
      const e = findLatestEntry(p.name, p.date);
      if (!e) return { ok: false, message: 'وہ چیز نہیں ملی' };
      const c = p.changes || {}; const ch: Partial<Entry> = {};
      if (c.amount != null) ch.amount = Number(c.amount);
      if (c.qty != null) ch.qty = Number(c.qty);
      if (c.unit) ch.unit = c.unit;
      if (c.name) ch.name = String(c.name).trim();
      updateEntry(e.id, ch);
      return { ok: true, message: `${e.name} تبدیل ہو گیا` };
    }
    case 'set_budget':
      if (!(Number(p.amount) > 0)) return { ok: false, message: 'نامکمل' };
      setBudget(p.ym || currentYm(), Number(p.amount));
      return { ok: true, message: 'بجٹ مقرر ہو گیا' };
    case 'add_note':
      if (!p.text) return { ok: false, message: 'خالی یادداشت' };
      addNote(p.date || todayStr(), p.text);
      return { ok: true, message: 'یادداشت شامل ہو گئی' };
    default:
      return { ok: false, message: 'سمجھ نہیں آیا' };
  }
}

// ---- developer / admin helpers ----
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
  return JSON.stringify({ entries: store$.entries.get(), budgets: store$.budgets.get(), notes: store$.notes.get(), exportedAt: new Date().toISOString() }, null, 2);
}
export function clearAll(): void {
  recording = false;
  store$.entries.set({}); store$.budgets.set({}); store$.notes.set({}); store$.seeded.set(false);
  undoStack = []; redoStack = []; history$.set({ undo: 0, redo: 0 });
  recording = true;
}
export function reseed(): void { clearAll(); recording = false; seed(); recording = true; }

// ---- sample data (pehli dafa) ----
function daysAgo(n: number): string {
  const d = new Date(); d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
function p2(n: number) { return n < 10 ? `0${n}` : String(n); }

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

when(isLoaded$, () => {
  if (!store$.seeded.peek() && Object.keys(store$.entries.peek()).length === 0) {
    recording = false; seed(); recording = true;
    undoStack = []; redoStack = []; history$.set({ undo: 0, redo: 0 });
  }
});
