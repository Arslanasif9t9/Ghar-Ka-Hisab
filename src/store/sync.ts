// Offline-first sync engine (outbox). Configured ho to background mein Supabase se push/pull.
// Unconfigured / offline ho to bilkul no-op — local app kabhi na ruke.

import { AppState } from 'react-native';
import { observable } from '@legendapp/state';
import { supabase, supabaseConfigured } from '@/lib/supabase';
import { store$, type Entry, type Budget, type DayNote } from '@/store/db';

export const syncState$ = observable({ running: false, lastAt: 0, ok: false, error: '' });

// ---- mappers ----
const toEntryRow = (uid: string) => (e: Entry) => ({
  id: e.id, user_id: uid, entry_date: e.date, name: e.name, qty: e.qty ?? null, unit: e.unit ?? null,
  amount: e.amount, category: e.category, person: e.person ?? null, note: e.note ?? null,
  created_at: e.createdAt, updated_at: e.updatedAt, deleted: !!e.deleted,
});
const fromEntryRow = (r: any): Entry => ({
  id: r.id, date: r.entry_date, name: r.name, qty: r.qty ?? undefined, unit: r.unit ?? undefined,
  amount: r.amount, category: r.category, person: r.person ?? undefined, note: r.note ?? undefined,
  createdAt: Number(r.created_at), updatedAt: Number(r.updated_at), deleted: !!r.deleted, synced: true,
});
const toBudgetRow = (uid: string) => (b: Budget) => ({
  id: b.id, user_id: uid, ym: b.ym, start_amount: b.startAmount, updated_at: b.updatedAt,
});
const fromBudgetRow = (r: any): Budget => ({
  id: r.id, ym: r.ym, startAmount: r.start_amount, updatedAt: Number(r.updated_at), synced: true,
});
const toNoteRow = (uid: string) => (n: DayNote) => ({
  id: n.id, user_id: uid, note_date: n.date, text: n.text, updated_at: n.updatedAt, deleted: !!n.deleted,
});
const fromNoteRow = (r: any): DayNote => ({
  id: r.id, date: r.note_date, text: r.text, updatedAt: Number(r.updated_at), deleted: !!r.deleted, synced: true,
});

async function ensureUid(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  if (data.session?.user?.id) return data.session.user.id;
  const { data: signIn, error } = await supabase.auth.signInAnonymously();
  if (error) return null;
  return signIn.user?.id ?? null;
}

async function pull(uid: string) {
  if (!supabase) return;
  const [e, b, n] = await Promise.all([
    supabase.from('gkh_entries').select('*').eq('user_id', uid),
    supabase.from('gkh_budgets').select('*').eq('user_id', uid),
    supabase.from('gkh_notes').select('*').eq('user_id', uid),
  ]);
  for (const r of e.data ?? []) {
    const local = store$.entries[r.id].peek();
    if (!local || Number(r.updated_at) > local.updatedAt) store$.entries[r.id].set(fromEntryRow(r));
  }
  for (const r of b.data ?? []) {
    const local = store$.budgets[r.ym].peek();
    if (!local || Number(r.updated_at) > local.updatedAt) store$.budgets[r.ym].set(fromBudgetRow(r));
  }
  for (const r of n.data ?? []) {
    const local = store$.notes[r.id].peek();
    if (!local || Number(r.updated_at) > local.updatedAt) store$.notes[r.id].set(fromNoteRow(r));
  }
}

async function push(uid: string) {
  if (!supabase) return;
  const entries = Object.values(store$.entries.peek()).filter((x) => x && x.synced !== true);
  if (entries.length) {
    const { error } = await supabase.from('gkh_entries').upsert(entries.map(toEntryRow(uid)));
    if (!error) entries.forEach((x) => store$.entries[x.id].synced.set(true));
  }
  const budgets = Object.values(store$.budgets.peek()).filter((x) => x && x.synced !== true);
  if (budgets.length) {
    const { error } = await supabase.from('gkh_budgets').upsert(budgets.map(toBudgetRow(uid)));
    if (!error) budgets.forEach((x) => store$.budgets[x.ym].synced.set(true));
  }
  const notes = Object.values(store$.notes.peek()).filter((x) => x && x.synced !== true);
  if (notes.length) {
    const { error } = await supabase.from('gkh_notes').upsert(notes.map(toNoteRow(uid)));
    if (!error) notes.forEach((x) => store$.notes[x.id].synced.set(true));
  }
}

let inFlight = false;
export async function runSync(): Promise<boolean> {
  if (!supabaseConfigured || !supabase || inFlight) return false;
  inFlight = true;
  syncState$.running.set(true);
  try {
    const uid = await ensureUid();
    if (!uid) throw new Error('auth failed');
    await pull(uid);
    await push(uid);
    syncState$.assign({ running: false, ok: true, error: '', lastAt: Date.now() });
    return true;
  } catch (err: any) {
    // offline / error → chup-chaap; data local par mehfooz, agli dafa dobara try
    syncState$.assign({ running: false, ok: false, error: String(err?.message ?? err), lastAt: Date.now() });
    return false;
  } finally {
    inFlight = false;
  }
}

export function startSync(): () => void {
  if (!supabaseConfigured) return () => {};
  runSync();
  const interval = setInterval(runSync, 15000);
  const sub = AppState.addEventListener('change', (s) => {
    if (s === 'active') runSync();
  });
  return () => {
    clearInterval(interval);
    sub.remove();
  };
}
