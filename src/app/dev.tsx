import { ScrollView, View, Pressable, Text, Share, Alert, Platform, I18nManager, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { observer } from '@legendapp/state/react';

import { C } from '@/theme/tokens';
import { stats, exportAll, reseed, clearAll } from '@/store/db';
import { supabaseConfigured } from '@/lib/supabase';
import { runSync, syncState$ } from '@/store/sync';

function Btn({ label, onPress, tone = 'default' }: { label: string; onPress: () => void; tone?: 'default' | 'primary' | 'danger' }) {
  const bg = tone === 'primary' ? C.green : tone === 'danger' ? C.red : C.surface;
  const fg = tone === 'default' ? C.ink : '#fff';
  const border = tone === 'default' ? C.line2 : 'transparent';
  return (
    <Pressable style={[d.btn, { backgroundColor: bg, borderColor: border }]} onPress={onPress}>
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

export default observer(function DevSettings() {
  const st = stats();
  const sync = syncState$.get();
  const lastSync = sync.lastAt ? new Date(sync.lastAt).toLocaleTimeString() : 'never';

  function doExport() {
    try {
      Share.share({ message: exportAll() });
    } catch {}
  }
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
    if (!supabaseConfigured) {
      Alert.alert('Not configured', 'Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env, then restart.');
      return;
    }
    const ok = await runSync();
    Alert.alert(ok ? 'Synced' : 'Sync failed', ok ? 'All pending data pushed to Supabase.' : String(syncState$.error.peek() || 'Check connection.'));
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

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <Text style={d.section}>CLOUD / SUPABASE</Text>
        <View style={d.card}>
          <Row k="Supabase" v={supabaseConfigured ? 'Configured' : 'Not configured'} good={supabaseConfigured} />
          <Row k="Pending (unsynced)" v={String(st.pending)} />
          <Row k="Last sync" v={lastSync} />
          <Row k="Last result" v={sync.lastAt ? (sync.ok ? 'OK' : sync.error || 'failed') : '—'} good={sync.lastAt ? sync.ok : undefined} />
        </View>
        <Btn label={sync.running ? 'Syncing…' : 'Force Sync Now'} onPress={forceSync} tone="primary" />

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

        <Text style={d.section}>APP</Text>
        <View style={d.card}>
          <Row k="Version" v={Constants.expoConfig?.version ?? '1.0.0'} />
          <Row k="RTL active" v={I18nManager.isRTL ? 'Yes' : 'No'} good={I18nManager.isRTL} />
          <Row k="Platform" v={`${Platform.OS} ${String(Platform.Version)}`} />
          <Row k="AI (Gemini)" v="Future phase" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
});

const d = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  title: { fontSize: 18, fontWeight: '800', color: C.ink },
  section: { fontSize: 12, fontWeight: '700', letterSpacing: 1, color: C.soft, marginTop: 6 },
  card: { backgroundColor: C.surface, borderRadius: 12, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line },
  k: { fontSize: 14, color: C.soft },
  v: { fontSize: 14, fontWeight: '600', color: C.ink, flexShrink: 1, textAlign: 'right', marginLeft: 12 },
  btn: { borderRadius: 12, borderWidth: 1, paddingVertical: 13, alignItems: 'center' },
});
