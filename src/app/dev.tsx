import { useState } from 'react';
import { ScrollView, View, Pressable, Text, TextInput, Share, Alert, Platform, I18nManager, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { observer } from '@legendapp/state/react';

import { C } from '@/theme/tokens';
import { stats, exportAll, reseed, clearAll, aiKeys, addAiKey, removeAiKey, moveAiKeyUp, store$ } from '@/store/db';
import { supabaseConfigured } from '@/lib/supabase';
import { runSync, syncState$ } from '@/store/sync';
import { todayStr } from '@/lib/format';

const AI_URL = (process.env.EXPO_PUBLIC_AI_URL || '').replace(/\/$/, '');

function Btn({ label, onPress, tone = 'default', disabled }: { label: string; onPress: () => void; tone?: 'default' | 'primary' | 'danger'; disabled?: boolean }) {
  const bg = tone === 'primary' ? C.green : tone === 'danger' ? C.red : C.surface;
  const fg = tone === 'default' ? C.ink : '#fff';
  const border = tone === 'default' ? C.line2 : 'transparent';
  return (
    <Pressable style={[d.btn, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.5 : 1 }]} onPress={onPress} disabled={disabled}>
      <Text style={{ color: fg, fontWeight: '700', fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

function Row({ k, v, good }: { k: string; v: string; good?: boolean }) {
  return (
    <View style={d.row}>
      <Text style={d.k}>{k}</Text>
      <Text style={[d.v, good !== undefined && { color: good ? C.greenDeep : C.red }]}>{v}</Text>
    </View>
  );
}

const mask = (s: string) => (s.length <= 8 ? s : s.slice(0, 5) + '…' + s.slice(-4));

export default observer(function DevSettings() {
  const st = stats();
  const sync = syncState$.get();
  const lastSync = sync.lastAt ? new Date(sync.lastAt).toLocaleTimeString() : 'never';

  const keys = aiKeys();
  const [provider, setProvider] = useState<'gemini' | 'grok'>('gemini');
  const [newKey, setNewKey] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string>('');

  function doExport() { try { Share.share({ message: exportAll() }); } catch {} }
  function doReseed() {
    Alert.alert('Reseed sample data?', 'Replaces current data with sample register data.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reseed', onPress: () => reseed() },
    ]);
  }
  function doClear() {
    Alert.alert('Clear ALL data?', 'Deletes everything on this device. Cannot undo.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: () => clearAll() },
    ]);
  }
  async function forceSync() {
    if (!supabaseConfigured) { Alert.alert('Not configured', 'Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, then restart.'); return; }
    const ok = await runSync();
    Alert.alert(ok ? 'Synced' : 'Sync failed', ok ? 'All pending data pushed to Supabase.' : String(syncState$.error.peek() || 'Check connection.'));
  }

  function addKey() {
    const k = newKey.trim();
    if (!k) return;
    addAiKey(provider, k);
    setNewKey('');
    setTestResult('');
  }
  function delKey(id: string) {
    Alert.alert('Remove key?', 'This AI key will be removed from this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeAiKey(id) },
    ]);
  }

  async function testAi() {
    setTesting(true);
    setTestResult('');
    try {
      if (!AI_URL) { setTestResult('AI URL not set (EXPO_PUBLIC_AI_URL).'); setTesting(false); return; }
      const data = {
        entries: Object.values(store$.entries.get()).filter((e: any) => e && !e.deleted).slice(-20),
        budgets: store$.budgets.get(),
        notes: [],
      };
      const r = await fetch(AI_URL + '/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'اس مہینے کتنا خرچ ہوا؟', data, today: todayStr(), keys: aiKeys().map((k) => ({ provider: k.provider, key: k.key })) }),
      });
      const j = await r.json();
      if (j && j.type === 'answer') setTestResult('OK ✓  ' + String(j.text || '').slice(0, 120) + (j.debug ? '  [debug: ' + j.debug + ']' : ''));
      else if (j && j.type === 'action') setTestResult('OK ✓  (action: ' + j.kind + ')');
      else setTestResult('Unexpected: ' + JSON.stringify(j).slice(0, 160));
    } catch (e: any) {
      setTestResult('Failed: ' + String(e && e.message));
    }
    setTesting(false);
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={d.bar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-forward" size={26} color={C.soft} />
        </Pressable>
        <Text style={d.title}>Developer Settings</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        {/* ============ AI KEYS ============ */}
        <Text style={d.section}>AI KEYS · FALLBACK ORDER</Text>
        <Text style={d.hint}>Keys are tried top-to-bottom. If key #1 hits its quota or fails, key #2 is used, then #3, and so on. Add several so the AI never runs out. Stored only on this device.</Text>

        <View style={d.card}>
          {keys.length === 0 ? (
            <View style={{ padding: 14 }}><Text style={{ color: C.soft, fontSize: 13 }}>No keys added. The app falls back to server keys if any are set.</Text></View>
          ) : (
            keys.map((k, i) => (
              <View key={k.id} style={[d.keyRow, i === keys.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={{ width: 22 }}><Text style={d.keyNum}>{i + 1}</Text></View>
                <View style={[d.badge, { backgroundColor: k.provider === 'grok' ? '#2B2B2B' : '#1B6B4C' }]}>
                  <Text style={d.badgeTxt}>{k.provider === 'grok' ? 'GROK' : 'GEMINI'}</Text>
                </View>
                <Text style={d.keyVal} numberOfLines={1}>{mask(k.key)}</Text>
                <Pressable hitSlop={8} onPress={() => moveAiKeyUp(k.id)} disabled={i === 0} style={{ opacity: i === 0 ? 0.25 : 1, padding: 4 }}>
                  <Ionicons name="arrow-up" size={18} color={C.ink} />
                </Pressable>
                <Pressable hitSlop={8} onPress={() => delKey(k.id)} style={{ padding: 4 }}>
                  <Ionicons name="trash-outline" size={18} color={C.red} />
                </Pressable>
              </View>
            ))
          )}
        </View>

        {/* add new key */}
        <View style={d.card}>
          <View style={d.provRow}>
            {(['gemini', 'grok'] as const).map((p) => (
              <Pressable key={p} onPress={() => setProvider(p)} style={[d.prov, provider === p && d.provOn]}>
                <Text style={[d.provTxt, provider === p && { color: '#fff' }]}>{p === 'grok' ? 'Grok (xAI)' : 'Gemini'}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={newKey}
            onChangeText={setNewKey}
            placeholder={provider === 'grok' ? 'Paste xAI key (xai-…)' : 'Paste Gemini API key (AIza… / AQ.…)'}
            placeholderTextColor={C.faint}
            style={d.input}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry={false}
          />
          <Btn label="+ Add key" onPress={addKey} tone="primary" disabled={!newKey.trim()} />
        </View>

        <Btn label={testing ? 'Testing…' : 'Test AI now'} onPress={testAi} disabled={testing} />
        {testing && <ActivityIndicator color={C.green} />}
        {!!testResult && <Text style={[d.hint, { color: testResult.startsWith('OK') ? C.greenDeep : C.red }]}>{testResult}</Text>}

        {/* ============ CLOUD ============ */}
        <Text style={d.section}>CLOUD / SUPABASE</Text>
        <View style={d.card}>
          <Row k="Supabase" v={supabaseConfigured ? 'Configured' : 'Not configured'} good={supabaseConfigured} />
          <Row k="Pending (unsynced)" v={String(st.pending)} />
          <Row k="Last sync" v={lastSync} />
          <Row k="Last result" v={sync.lastAt ? (sync.ok ? 'OK' : sync.error || 'failed') : '—'} good={sync.lastAt ? sync.ok : undefined} />
        </View>
        <Btn label={sync.running ? 'Syncing…' : 'Force Sync Now'} onPress={forceSync} tone="primary" />

        {/* ============ DATA ============ */}
        <Text style={d.section}>DATA</Text>
        <View style={d.card}>
          <Row k="Entries" v={String(st.entries)} />
          <Row k="Notes" v={String(st.notes)} />
          <Row k="Budgets" v={String(st.budgets)} />
        </View>
        <View style={{ gap: 8 }}>
          <Btn label="Export data (share JSON)" onPress={doExport} />
          <Btn label="Reseed sample data" onPress={doReseed} />
          <Btn label="Clear all data" onPress={doClear} tone="danger" />
        </View>

        {/* ============ APP ============ */}
        <Text style={d.section}>APP</Text>
        <View style={d.card}>
          <Row k="Version" v={Constants.expoConfig?.version ?? '1.0.0'} />
          <Row k="AI endpoint" v={AI_URL || 'not set'} good={!!AI_URL} />
          <Row k="RTL active" v={I18nManager.isRTL ? 'Yes' : 'No'} good={I18nManager.isRTL} />
          <Row k="Platform" v={`${Platform.OS} ${String(Platform.Version)}`} />
        </View>
        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
});

const d = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  title: { fontSize: 18, fontWeight: '800', color: C.ink },
  section: { fontSize: 12, fontWeight: '700', letterSpacing: 1, color: C.soft, marginTop: 6 },
  hint: { fontSize: 12, color: C.soft, lineHeight: 17 },
  card: { backgroundColor: C.surface, borderRadius: 12, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line },
  k: { fontSize: 14, color: C.soft },
  v: { fontSize: 14, fontWeight: '600', color: C.ink, flexShrink: 1, textAlign: 'right', marginLeft: 12 },
  btn: { borderRadius: 12, borderWidth: 1, paddingVertical: 13, alignItems: 'center' },
  keyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line },
  keyNum: { fontSize: 13, fontWeight: '800', color: C.soft },
  badge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  badgeTxt: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  keyVal: { flex: 1, fontSize: 13, color: C.ink, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  provRow: { flexDirection: 'row', gap: 8, padding: 10 },
  prov: { flex: 1, borderWidth: 1, borderColor: C.line2, borderRadius: 10, paddingVertical: 9, alignItems: 'center', backgroundColor: C.bg },
  provOn: { backgroundColor: C.green, borderColor: C.green },
  provTxt: { fontSize: 14, fontWeight: '700', color: C.ink },
  input: { marginHorizontal: 10, marginBottom: 10, backgroundColor: C.bg, borderWidth: 1.5, borderColor: C.line2, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: C.ink },
});
