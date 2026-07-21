import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, Pressable, TextInput, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Ur, Num } from '@/components/ui';
import { C, F, CATEGORY_LIST, CATEGORIES, UNITS, type Category, type Unit } from '@/theme/tokens';
import { num, money, todayStr } from '@/lib/format';
import { speakUrdu } from '@/lib/voice';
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
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState<Unit | undefined>(undefined);
  const [category, setCategory] = useState<Category>('گروسری');
  const [amt, setAmt] = useState('');

  const suggestions = recentNames(6);
  const valid = name.trim().length > 0 && Number(amt) > 0;

  // "بول کر لکھیں" se aaya to naam field khud khul jaye (keyboard mic ready)
  useEffect(() => {
    if (params.voice) {
      speakUrdu('چیز کا نام بولیں');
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
    addEntry({ date: todayStr(), name, amount, category, qty: qty ? Number(qty) : undefined, unit });
    speakUrdu(`${name} ${money(amount)} روپے محفوظ ہو گیا`);
    router.back();
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={s.bar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={28} color={C.soft} />
        </Pressable>
        <Ur size={22} weight="bold">نئی چیز</Ur>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30, gap: 8 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Ur size={16} weight="med">چیز کا نام</Ur>
        <View style={s.nameRow}>
          <TextInput
            ref={nameRef}
            value={name}
            onChangeText={setName}
            placeholder="مثلاً چاول"
            placeholderTextColor={C.faint}
            style={s.nameInput}
            textAlign="right"
          />
          <Pressable style={s.mic} onPress={() => { speakUrdu('بولیں'); nameRef.current?.focus(); }}>
            <Ionicons name="mic" size={20} color={C.blue} />
          </Pressable>
        </View>
        <Ur size={13} color={C.soft}>🎤 دبا کر، کی بورڈ کے مائیک سے بول کر بھی لکھ سکتی ہیں</Ur>
        {suggestions.length > 0 && (
          <View style={s.chipRow}>
            {suggestions.map((sug) => (
              <Pressable key={sug} style={s.sugg} onPress={() => setName(sug)}>
                <Ur size={16}>{sug}</Ur>
              </Pressable>
            ))}
          </View>
        )}

        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
          <View style={{ width: 90 }}>
            <Ur size={16} weight="med">تعداد</Ur>
            <TextInput
              value={qty}
              onChangeText={(t) => setQty(t.replace(/[^0-9.]/g, ''))}
              keyboardType="numeric"
              placeholder="1"
              placeholderTextColor={C.faint}
              style={[s.input, { textAlign: 'center', marginTop: 6 }]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Ur size={16} weight="med">اکائی</Ur>
            <View style={[s.chipRow, { marginTop: 6 }]}>
              {UNITS.map((u) => (
                <Pressable key={u} style={[s.chip, unit === u && s.chipOn]} onPress={() => setUnit(unit === u ? undefined : u)}>
                  <Ur size={15} color={unit === u ? '#fff' : C.ink}>{u}</Ur>
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        <Ur size={16} weight="med" style={{ marginTop: 4 }}>قسم</Ur>
        <View style={s.chipRow}>
          {CATEGORY_LIST.map((cat) => (
            <Pressable
              key={cat}
              style={[s.chip, category === cat && { backgroundColor: CATEGORIES[cat].color, borderColor: CATEGORIES[cat].color }]}
              onPress={() => setCategory(cat)}
            >
              <Ur size={15} color={category === cat ? '#fff' : C.ink}>{CATEGORIES[cat].label}</Ur>
            </Pressable>
          ))}
        </View>

        <Ur size={16} weight="med" style={{ marginTop: 4 }}>قیمت (روپے)</Ur>
        <View style={s.amountBox}>
          <Num size={34} weight="bold" color={amt ? C.ink : C.faint}>{amt ? num(amt) : '0'}</Num>
        </View>
        <View style={s.keypad}>
          {KEYS.map((k, i) => (
            <Pressable key={i} style={[s.keyBtn, k.v === null && { backgroundColor: 'transparent', borderColor: 'transparent' }]} onPress={() => key(k.v)}>
              {k.v === 'back' ? <Ionicons name="backspace-outline" size={24} color={C.ink} /> : <Num size={24} weight="med">{k.l}</Num>}
            </Pressable>
          ))}
        </View>

        <Pressable style={[s.save, !valid && { opacity: 0.45 }]} onPress={save} disabled={!valid}>
          <Ur size={20} weight="bold" color="#fff" style={{ lineHeight: 30 }}>محفوظ کریں</Ur>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nameInput: {
    flex: 1, backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.line2, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 12, fontFamily: F.urdu, fontSize: 19, color: C.ink, writingDirection: 'rtl',
  },
  mic: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#E9EEF7', alignItems: 'center', justifyContent: 'center' },
  input: {
    backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.line2, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 12, fontFamily: F.urdu, fontSize: 19, color: C.ink, writingDirection: 'rtl',
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 2 },
  sugg: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line2, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  chip: { backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.line2, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  chipOn: { backgroundColor: C.green, borderColor: C.green },
  amountBox: { backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.line2, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'flex-start' },
  keypad: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  keyBtn: { width: '31%', flexGrow: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line2, borderRadius: 12, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  save: { backgroundColor: C.green, borderRadius: 16, paddingVertical: 15, alignItems: 'center', marginTop: 14 },
});
