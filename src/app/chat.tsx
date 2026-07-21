import { useRef, useState } from 'react';
import { ScrollView, View, TextInput, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Ur } from '@/components/ui';
import { C, F } from '@/theme/tokens';
import { speakUrdu } from '@/lib/voice';
import { store$ } from '@/store/db';

const AI_URL = (process.env.EXPO_PUBLIC_AI_URL || '').replace(/\/$/, '');

type Msg = { role: 'me' | 'ai'; text: string };

export default function Chat() {
  const inputRef = useRef<TextInput>(null);
  const scrollRef = useRef<ScrollView>(null);
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: 'ai', text: 'السلام علیکم! پوچھیں — مثلاً: چاول پچھلی دفعہ کب لیا تھا؟ یا اس مہینے کتنا خرچ ہوا؟' },
  ]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  function add(m: Msg) {
    setMsgs((prev) => [...prev, m]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
  }

  async function send() {
    const question = q.trim();
    if (!question || busy) return;
    add({ role: 'me', text: question });
    setQ('');
    setBusy(true);
    try {
      if (!AI_URL) throw new Error('no-url');
      const data = {
        entries: Object.values(store$.entries.get()).filter((e: any) => e && !e.deleted).slice(-200),
        budgets: store$.budgets.get(),
        notes: Object.values(store$.notes.get()).filter((n: any) => n && !n.deleted),
      };
      const r = await fetch(AI_URL + '/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, data }),
      });
      const j = await r.json();
      const ans = (j && j.answer) || 'معذرت، جواب نہیں ملا۔';
      add({ role: 'ai', text: ans });
      speakUrdu(ans);
    } catch {
      add({ role: 'ai', text: AI_URL ? 'معذرت، ابھی رابطہ نہیں ہو سکا۔ دوبارہ کوشش کریں۔' : 'AI ابھی تیار ہو رہا ہے — بہت جلد دستیاب ہوگا۔' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={s.bar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-forward" size={26} color={C.soft} />
        </Pressable>
        <Ur size={22} weight="bold">بات کریں</Ur>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
        {msgs.map((m, i) => (
          <View key={i} style={[s.bub, m.role === 'ai' ? s.ai : s.me]}>
            <Ur size={17} color={m.role === 'ai' ? C.ink : '#fff'}>{m.text}</Ur>
          </View>
        ))}
        {busy && (
          <View style={[s.bub, s.ai, { flexDirection: 'row', gap: 8, alignItems: 'center' }]}>
            <ActivityIndicator color={C.green} />
            <Ur size={15} color={C.soft}>سوچ رہا ہوں…</Ur>
          </View>
        )}
      </ScrollView>

      <View style={s.inputBar}>
        <Pressable style={s.mic} onPress={() => inputRef.current?.focus()}>
          <Ionicons name="mic" size={22} color={C.blue} />
        </Pressable>
        <TextInput
          ref={inputRef}
          value={q}
          onChangeText={setQ}
          placeholder="یہاں لکھیں یا بولیں…"
          placeholderTextColor={C.faint}
          style={s.input}
          textAlign="right"
          onSubmitEditing={send}
          returnKeyType="send"
        />
        <Pressable style={[s.send, (!q.trim() || busy) && { opacity: 0.5 }]} onPress={send} disabled={!q.trim() || busy}>
          <Ionicons name="send" size={20} color="#fff" />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  bub: { maxWidth: '86%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16 },
  ai: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, alignSelf: 'flex-start', borderBottomRightRadius: 5 },
  me: { backgroundColor: C.green, alignSelf: 'flex-end', borderBottomLeftRadius: 5 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.surface },
  mic: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#E9EEF7', alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, backgroundColor: C.bg, borderWidth: 1.5, borderColor: C.line2, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontFamily: F.urdu, fontSize: 18, color: C.ink, writingDirection: 'rtl' },
  send: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' },
});
