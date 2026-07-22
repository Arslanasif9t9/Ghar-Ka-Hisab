import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, Pressable, TextInput, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Ur, Num } from '@/components/ui';
import { C, F } from '@/theme/tokens';
import { num, money, todayStr } from '@/lib/format';
import { speakUrdu } from '@/lib/voice';
import { useDictation } from '@/lib/stt';
import { addEntry, recentNames } from '@/store/db';

const KEYS: { l: string; v: string | 'back' | null }[] = [
  { l: '7', v: '7' }, { l: '8', v: '8' }, { l: '9', v: '9' },
  { l: '4', v: '4' }, { l: '5', v: '5' }, { l: '6', v: '6' },
  { l: '1', v: '1' }, { l: '2', v: '2' }, { l: '3', v: '3' },
  { l: '⌫', v: 'back' }, { l: '0', v: '0' }, { l: '', v: null },
];

export default function AddEntry() {
  const params = useLocalSearchParams<{ voice?: string }>();
  const nameRef = useRef<TextInput>(null);
  const [name, setName] = useState('');
  const [amt, setAmt] = useState('');
  const dict = useDictation((t) => setName(t));

  const suggestions = recentNames(5);
  const valid = name.trim().length > 0 && Number(amt) > 0;

  function onMic() {
    if (dict.available) {
      if (dict.listening) dict.stop();
      else dict.start();
    } else {
      nameRef.current?.focus();
      speakUrdu('بولنے کے لیے کی بورڈ کا مائیک دبائیں');
    }
  }

  useEffect(() => {
    if (params.voice) {
      if (dict.available) {
        const t = setTimeout(() => dict.start(), 350);
        return () => clearTimeout(t);
      }
      speakUrdu('چیز کا نام لکھیں یا کی بورڈ کے مائیک سے بولیں');
      const t = setTimeout(() => nameRef.current?.focus(), 400);
      return () => clearTimeout(t);
    }
  }, []);

  function key(v: string | 'back' | null) {
    if (v === null) return;
    if (v === 'back') return setAmt((a) => a.slice(0, -1));
    setAmt((a) => (a.length >= 7 ? a : a === '0' ? v : a + v));
  }

  function save() {
    if (!valid) return;
    const amount = Number(amt);
    addEntry({ date: todayStr(), name, amount, category: 'گروسری' });
    speakUrdu(`${name} ${money(amount)} روپے محفوظ`);
    router.back();
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={s.bar}>
        <Pressable onPress={() => router.back()} hitSlop={14}>
          <Ionicons name="close" size={32} color={C.soft} />
        </Pressable>
        <Ur size={24} weight="bold">نئی چیز</Ur>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 30, gap: 10 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* 1) NAAM */}
        <Ur size={20} weight="bold">کیا چیز؟</Ur>
        <View style={s.nameRow}>
          <TextInput
            ref={nameRef}
            value={name}
            onChangeText={setName}
            placeholder="یہاں چیز کا نام لکھیں"
            placeholderTextColor={C.faint}
            style={s.nameInput}
            textAlign="right"
          />
          <Pressable style={[s.mic, dict.listening && { backgroundColor: C.red }]} onPress={onMic}>
            <Ionicons name={dict.listening ? 'stop' : 'mic'} size={26} color="#fff" />
          </Pressable>
        </View>
        <Ur size={13} color={dict.listening ? C.red : C.faint}>
          {dict.listening ? 'سن رہا ہوں… بولیں' : dict.available ? '🎤 مائیک دبائیں اور چیز کا نام بولیں' : '🎤 مائیک دبائیں، پھر کی بورڈ کے مائیک سے بولیں'}
        </Ur>
        {suggestions.length > 0 && (
          <View style={s.chipRow}>
            {suggestions.map((sug) => (
              <Pressable key={sug} style={s.sugg} onPress={() => setName(sug)}>
                <Ur size={17}>{sug}</Ur>
              </Pressable>
            ))}
          </View>
        )}

        {/* 2) QEEMAT */}
        <Ur size={20} weight="bold" style={{ marginTop: 8 }}>کتنے کی؟</Ur>
        <View style={s.amountBox}>
          <Num size={40} weight="bold" color={amt ? C.ink : C.faint}>{amt ? num(amt) : '0'}</Num>
          <Ur size={18} color={C.soft}>روپے</Ur>
        </View>
        <View style={s.keypad}>
          {KEYS.map((k, i) => (
            <Pressable key={i} style={[s.keyBtn, k.v === null && { backgroundColor: 'transparent', borderColor: 'transparent' }]} onPress={() => key(k.v)}>
              {k.v === 'back' ? <Ionicons name="backspace-outline" size={30} color={C.ink} /> : <Num size={30} weight="med">{k.l}</Num>}
            </Pressable>
          ))}
        </View>

        {/* 3) SAVE */}
        <Pressable style={[s.save, !valid && { opacity: 0.4 }]} onPress={save} disabled={!valid}>
          <Ionicons name="checkmark" size={28} color="#fff" />
          <Ur size={23} weight="bold" color="#fff" style={{ lineHeight: 34 }}>محفوظ کریں</Ur>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nameInput: {
    flex: 1, backgroundColor: C.surface, borderWidth: 2, borderColor: C.line2, borderRadius: 16,
    paddingHorizontal: 16, paddingVertical: 16, fontFamily: F.urdu, fontSize: 24, color: C.ink, writingDirection: 'rtl',
  },
  mic: { width: 60, height: 60, borderRadius: 16, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 2 },
  sugg: { backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.line2, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  amountBox: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: C.surface, borderWidth: 2, borderColor: C.line2, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 14,
  },
  keypad: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  keyBtn: { width: '31%', flexGrow: 1, backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.line2, borderRadius: 14, paddingVertical: 16, alignItems: 'center', justifyContent: 'center' },
  save: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.green, borderRadius: 18, paddingVertical: 18, marginTop: 12 },
});
