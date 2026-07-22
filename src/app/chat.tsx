import { useRef, useState } from 'react';
import { ScrollView, View, TextInput, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Ur } from '@/components/ui';
import { C, F } from '@/theme/tokens';
import { speakUrdu } from '@/lib/voice';
import { useDictation } from '@/lib/stt';
import { todayStr } from '@/lib/format';
import { store$, previewAiAction, applyAiAction, aiKeys, type AiAction } from '@/store/db';

const AI_URL = (process.env.EXPO_PUBLIC_AI_URL || '').replace(/\/$/, '');

type Msg = {
  id: string;
  role: 'me' | 'ai' | 'confirm';
  text?: string;
  action?: AiAction;
  summary?: string;
  resolved?: 'done' | 'rejected';
};

let counter = 0;
const mkId = () => `m${++counter}`;

export default function Chat() {
  const inputRef = useRef<TextInput>(null);
  const scrollRef = useRef<ScrollView>(null);
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: mkId(), role: 'ai', text: 'السلام علیکم! پوچھیں یا کوئی کام کہیں — مثلاً "چاول 5 کلو 560 روپے لکھو" یا "اس مہینے کتنا خرچ ہوا؟"۔ کوئی بھی کام کرنے سے پہلے میں آپ سے پوچھوں گا۔' },
  ]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const dict = useDictation((t) => setQ(t));

  function onMic() {
    if (dict.available) {
      if (dict.listening) dict.stop();
      else dict.start();
    } else {
      inputRef.current?.focus();
      speakUrdu('بولنے کے لیے کی بورڈ کا مائیک دبائیں');
    }
  }

  function push(m: Msg) {
    setMsgs((prev) => [...prev, m]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
  }
  function resolve(id: string, state: 'done' | 'rejected') {
    setMsgs((prev) => prev.map((m) => (m.id === id ? { ...m, resolved: state } : m)));
  }

  async function send() {
    const question = q.trim();
    if (!question || busy) return;
    push({ id: mkId(), role: 'me', text: question });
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
        body: JSON.stringify({ question, data, today: todayStr(), keys: aiKeys().map((k) => ({ provider: k.provider, key: k.key })) }),
      });
      const resp = (await r.json()) as AiAction & { debug?: string };

      if (resp && resp.type === 'action') {
        const pv = previewAiAction(resp);
        if (!pv.ok) {
          push({ id: mkId(), role: 'ai', text: pv.summary || 'یہ کام نہیں کر سکا۔' });
          speakUrdu(pv.summary || 'یہ کام نہیں کر سکا');
        } else {
          push({ id: mkId(), role: 'confirm', action: resp, summary: pv.summary });
          speakUrdu(pv.summary);
        }
      } else {
        const text = (resp && (resp as any).text) || 'معذرت، جواب نہیں ملا۔';
        push({ id: mkId(), role: 'ai', text });
        speakUrdu(text);
      }
    } catch {
      push({ id: mkId(), role: 'ai', text: AI_URL ? 'معذرت، ابھی رابطہ نہیں ہو سکا۔ دوبارہ کوشش کریں۔' : 'AI ابھی تیار ہو رہا ہے۔' });
    } finally {
      setBusy(false);
    }
  }

  function accept(m: Msg) {
    if (!m.action) return;
    const res = applyAiAction(m.action);
    resolve(m.id, 'done');
    const text = res.ok ? `ہو گیا: ${res.message}۔ غلطی ہو تو اوپر ↶ سے واپس کر سکتی ہیں۔` : `نہیں ہو سکا: ${res.message}`;
    push({ id: mkId(), role: 'ai', text });
    speakUrdu(res.ok ? res.message : text);
  }
  function reject(m: Msg) {
    resolve(m.id, 'rejected');
    push({ id: mkId(), role: 'ai', text: 'ٹھیک ہے، کچھ نہیں کیا۔' });
    speakUrdu('ٹھیک ہے، کچھ نہیں کیا');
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
        {msgs.map((m) => {
          if (m.role === 'confirm') {
            return (
              <View key={m.id} style={s.confirm}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="help-circle" size={22} color={C.amber} />
                  <Ur size={15} weight="bold" color={C.ink}>کیا میں یہ کروں؟</Ur>
                </View>
                <Ur size={17} style={{ marginTop: 6 }}>{m.summary}</Ur>
                {m.resolved ? (
                  <Ur size={14} color={m.resolved === 'done' ? C.greenDeep : C.soft} style={{ marginTop: 8 }}>
                    {m.resolved === 'done' ? '✔ ہو گیا' : '✕ منسوخ'}
                  </Ur>
                ) : (
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                    <Pressable style={[s.cbtn, { backgroundColor: C.green }]} onPress={() => accept(m)}>
                      <Ionicons name="checkmark" size={20} color="#fff" />
                      <Ur size={16} weight="bold" color="#fff" style={{ lineHeight: 26 }}>ہاں، کریں</Ur>
                    </Pressable>
                    <Pressable style={[s.cbtn, { backgroundColor: C.red }]} onPress={() => reject(m)}>
                      <Ionicons name="close" size={20} color="#fff" />
                      <Ur size={16} weight="bold" color="#fff" style={{ lineHeight: 26 }}>نہیں</Ur>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          }
          return (
            <View key={m.id} style={[s.bub, m.role === 'ai' ? s.ai : s.me]}>
              <Ur size={17} color={m.role === 'ai' ? C.ink : '#fff'}>{m.text}</Ur>
            </View>
          );
        })}
        {busy && (
          <View style={[s.bub, s.ai, { flexDirection: 'row', gap: 8, alignItems: 'center' }]}>
            <ActivityIndicator color={C.green} />
            <Ur size={15} color={C.soft}>سوچ رہا ہوں…</Ur>
          </View>
        )}
      </ScrollView>

      <View style={s.inputBar}>
        <Pressable style={[s.mic, dict.listening && { backgroundColor: C.red }]} onPress={onMic}>
          <Ionicons name={dict.listening ? 'stop' : 'mic'} size={22} color={dict.listening ? '#fff' : C.blue} />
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
  confirm: { alignSelf: 'flex-start', maxWidth: '92%', backgroundColor: '#FFFDF6', borderWidth: 1.5, borderColor: C.amber, borderRadius: 16, padding: 14 },
  cbtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 12, paddingVertical: 12 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.surface },
  mic: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#E9EEF7', alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, backgroundColor: C.bg, borderWidth: 1.5, borderColor: C.line2, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontFamily: F.urdu, fontSize: 18, color: C.ink, writingDirection: 'rtl' },
  send: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' },
});
