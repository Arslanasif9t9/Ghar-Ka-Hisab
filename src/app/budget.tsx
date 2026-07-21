import { useState } from 'react';
import { ScrollView, View, Pressable, TextInput, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { observer } from '@legendapp/state/react';

import { Ur, Num } from '@/components/ui';
import { C, F } from '@/theme/tokens';
import { money, monthYearUrdu, currentYm } from '@/lib/format';
import { speakUrdu } from '@/lib/voice';
import { budgetOf, monthSpent, setBudget } from '@/store/db';

export default observer(function BudgetScreen() {
  const ym = currentYm();
  const [val, setVal] = useState(String(budgetOf(ym) || ''));
  const spent = monthSpent(ym);
  const baqi = (Number(val) || 0) - spent;

  function save() {
    setBudget(ym, Number(val) || 0);
    speakUrdu(`اس مہینے کا بجٹ ${money(Number(val) || 0)} روپے محفوظ ہو گیا`);
    router.back();
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={s.bar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-forward" size={26} color={C.soft} />
        </Pressable>
        <Ur size={22} weight="bold">مہینے کا بجٹ</Ur>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Ur size={16} color={C.soft}>{monthYearUrdu(ym)}</Ur>

        <Ur size={16} weight="med">اس مہینے کا کل بجٹ</Ur>
        <View style={s.inputRow}>
          <TextInput
            value={val}
            onChangeText={(t) => setVal(t.replace(/[^0-9]/g, ''))}
            keyboardType="numeric"
            placeholder="50000"
            placeholderTextColor={C.faint}
            style={s.input}
          />
          <Ur size={16} color={C.soft}>روپے</Ur>
        </View>

        <View style={s.baqi}>
          <Ur size={15} color="#EAF3EE">باقی رقم</Ur>
          <Num size={40} weight="bold" color="#F6F1E3">{money(baqi)}</Num>
        </View>

        <View style={s.card}>
          <View style={[s.row, { borderBottomWidth: 1 }]}>
            <Ur size={16}>کل خرچ ہوا</Ur>
            <Num size={17} weight="bold" color={C.red}>{money(spent)}</Num>
          </View>
          <View style={s.row}>
            <Ur size={16}>کل بجٹ</Ur>
            <Num size={17} weight="bold">{money(Number(val) || 0)}</Num>
          </View>
        </View>

        <Pressable style={s.save} onPress={save}>
          <Ur size={20} weight="bold" color="#fff" style={{ lineHeight: 30 }}>بجٹ محفوظ کریں</Ur>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
});

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: {
    flex: 1, backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.line2, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 12, fontSize: 24, fontWeight: '700', color: C.ink, textAlign: 'left',
  },
  baqi: { backgroundColor: C.green, borderRadius: 18, padding: 18 },
  card: { backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 13, borderBottomColor: C.line },
  save: { backgroundColor: C.green, borderRadius: 16, paddingVertical: 15, alignItems: 'center', marginTop: 6 },
});
