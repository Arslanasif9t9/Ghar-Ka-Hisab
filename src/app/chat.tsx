import { useRef, useState } from 'react';
import { ScrollView, View, TextInput, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { observer } from '@legendapp/state/react';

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
  actions?: AiAction[]; // ek ya zyada actions (multi-action support)
  summary?: string;
  resolved?: 'done' | 'rejected';
};

let counter = 0;
const mkId = () => `m${++counter}`;

export default observer(function Chat() {
  const inputRef = useRef<TextInput>(null);
  const scrollRef = useRef<ScrollView>(null);
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: mkId(), role: 'ai', text: 'السلام علیکم! پوچھیں یا کوئی کام کہیں — مثلاً "چاول 5 کلو 560 روپے لکھو" یا "اس مہینے کتنا خرچ ہوا؟"۔ ایک ساتھ کئی چیزیں بھی کہہ سکتی ہیں۔' },
  ]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const dict = useDictation((t) => setQ(t));
  const auto = store$.settings.autoAccept.get();

  function onMic() {
    if (dict.available) {
      if (dict.listening) dict.stop();
      else dict.start();
    } else {
      inputRef.current?.focus();
      speakUrdu('بولنے کے لیے کی بورڈ کا مائیک دبائیں');
    }
  }

  function toggleAuto() {
    const next = !auto;
    store$.settings.autoAccept.set(next);
    speakUrdu(next ? 'اب میں بغیر پوچھے کام کر دوں گا' : 'اب ہر کام سے پہلے پوچھوں گا');
  }

  function push(m: Msg) {
    setMsgs((prev) => [...prev, m]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
  }
  function resolve(id: string, state: 'done' | 'rejected') {
    setMsgs((prev) => prev.map((m) => (m.id === id ? { ...m, resolved: state } : m)));
  }

  // AI response ko actions ki list mein badlo (single ya multi)
  function normalizeActions(resp: any): AiAction[] | null {
    if (resp && resp.type === 'action' && resp.kind) return [resp as AiAction];
    if (resp && resp.type === 'actions' && Array.isArray(resp.items)) {
      return resp.items
        .filter((it: any) => it && it.kind)
        .map((it: any) => ({ type: 'action', kind: it.kind, payload: it.payload } as AiAction));
    }
    return null;
  }

  // saare actions apply karo, natija ek jumla
  function applyAll(actions: AiAction[]): { okCount: number; failCount: number; text: string } {
    const done: string[] = [];
    let fail = 0;
    for (const a of actions) {
      const res = applyAiAction(a);
      if (res.ok) done.push(res.message);
      else fail++;
    }
    let text = done.length ? `ہو گیا: ${done.join('، ')}۔` : '';
    if (fail) text += ` ${fail} کام نہیں ہو سکے۔`;
    if (done.length) text += ' غلطی ہو تو اوپر ↶ سے واپس کر سکتی ہیں۔';
    return { okCount: done.length, failCount: fail, text: text.trim() || 'کچھ نہیں ہو سکا۔' };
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
      // purani guftagu (aakhri 10 messages) — follow-up sawal samajhne ke liye
      const history = msgs
        .filter((m) => (m.role === 'me' || m.role === 'ai') && m.text)
        .slice(-10)
        .map((m) => ({ role: m.role === 'me' ? 'user' : 'assistant', text: m.text }));
      const r = await fetch(AI_URL + '/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          data,
          today: todayStr(),
          history,
          keys: aiKeys().map((k) => ({ provider: k.provider, key: k.key })),
        }),
      });
      const resp = (await r.json()) as any;

      const actions = normalizeActions(resp);
      if (actions && actions.length) {
        const previews = actions.map((a) => ({ a, pv: previewAiAction(a) }));
        const valid = previews.filter((x) => x.pv.ok);
        const invalid = previews.filter((x) => !x.pv.ok);
        if (!valid.length) {
          const t = invalid[0]?.pv.summary || 'یہ کام نہیں کر سکا۔';
          push({ id: mkId(), role: 'ai', text: t });
          speakUrdu(t);
        } else if (auto) {
          // auto-accept ON — bina pooche kar do (undo phir bhi maujood)
          const res = applyAll(valid.map((x) => x.a));
          push({ id: mkId(), role: 'ai', text: res.text });
          speakUrdu(res.text);
        } else {
          const summary = valid.map((x) => x.pv.summary).join('\n');
          push({ id: mkId(), role: 'confirm', actions: valid.map((x) => x.a), summary });
          speakUrdu(valid.length > 1 ? `${valid.length} کام کروں؟` : valid[0].pv.summary);
        }
        if (invalid.length && valid.length) {
          push({ id: mkId(), role: 'ai', text: `نوٹ: ${invalid.length} کام سمجھ نہیں آئے۔` });
        }
      } else {
        const text = (resp && resp.text) || 'معذرت، جواب نہیں ملا۔';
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
    if (!m.actions?.length) return;
    const res = applyAll(m.actions);
    resolve(m.id, 'done');
    push({ id: mkId(), role: 'ai', text: res.text });
    speakUrdu(res.text);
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
        {/* Auto-accept toggle — on ho to AI bina pooche kaam kar deta hai (undo maujood) */}
        <Pressable onPress={toggleAuto} style={[s.auto, auto && s.autoOn]} hitSlop={8}>
          <Ionicons name={auto ? 'flash' : 'flash-off'} size={15} color={auto ? '#fff' : C.soft} />
          <Ur size={12} color={auto ? '#fff' : C.soft} style={{ lineHeight: 18 }}>خودکار</Ur>
        </Pressable>
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
        {msgs.map((m) => {
          if (m.role === 'confirm') {
            const many = (m.actions?.length ?? 0) > 1;
            return (
              <View key={m.id} style={s.confirm}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="help-circle" size={22} color={C.amber} />
                  <Ur size={15} weight="bold" color={C.ink}>{many ? `کیا میں یہ ${m.actions!.length} کام کروں؟` : 'کیا میں یہ کروں؟'}</Ur>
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
                      <Ur size={16} weight="bold" color="#fff" style={{ lineHeight: 26 }}>{many ? 'ہاں، سب کریں' : 'ہاں، کریں'}</Ur>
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
});

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  auto: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1.5, borderColor: C.line2, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: C.surface },
  autoOn: { backgroundColor: C.green, borderColor: C.green },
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
