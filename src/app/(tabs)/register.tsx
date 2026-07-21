import { useState } from 'react';
import { ScrollView, View, Pressable, Alert, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { observer } from '@legendapp/state/react';

import { Ur, Num } from '@/components/ui';
import { C } from '@/theme/tokens';
import { money, num, dateUrdu, weekdayUrdu, monthYearUrdu, currentYm } from '@/lib/format';
import { budgetOf, monthDays, dayEntries, dayTotal, monthEntries, deleteEntry, type Entry } from '@/store/db';

function shiftMonth(ym: string, by: number): string {
  let [y, m] = ym.split('-').map(Number);
  m += by;
  if (m < 1) { m = 12; y -= 1; }
  if (m > 12) { m = 1; y += 1; }
  return `${y}-${m < 10 ? '0' + m : m}`;
}
function entryTitle(e: Entry): string {
  return e.qty && e.unit ? `${e.name} ${num(e.qty)} ${e.unit}` : e.name;
}

export default observer(function Register() {
  const [ym, setYm] = useState(currentYm());
  const days = monthDays(ym);
  const budget = budgetOf(ym);
  const all = monthEntries(ym);
  const spentUpTo = (date: string) => all.filter((e) => e.date <= date).reduce((sm, e) => sm + e.amount, 0);

  function confirmDelete(e: Entry) {
    Alert.alert('حذف کریں؟', entryTitle(e), [
      { text: 'نہیں', style: 'cancel' },
      { text: 'حذف کریں', style: 'destructive', onPress: () => deleteEntry(e.id) },
    ]);
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={s.bar}>
        <Pressable hitSlop={10} onPress={() => setYm(shiftMonth(ym, -1))}>
          <Ionicons name="chevron-forward" size={26} color={C.soft} />
        </Pressable>
        <Ur size={20} weight="bold">{monthYearUrdu(ym)}</Ur>
        <Pressable hitSlop={10} onPress={() => setYm(shiftMonth(ym, 1))}>
          <Ionicons name="chevron-back" size={26} color={C.soft} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 14 }} showsVerticalScrollIndicator={false}>
        {days.length === 0 ? (
          <View style={{ padding: 30, alignItems: 'center' }}>
            <Ur size={17} color={C.faint}>اس مہینے کوئی حساب نہیں</Ur>
          </View>
        ) : (
          days.map((date) => {
            const items = dayEntries(date);
            const baqi = budget - spentUpTo(date);
            return (
              <View key={date} style={s.day}>
                <View style={s.dayHead}>
                  <Ur size={16} weight="bold">{dateUrdu(date)}</Ur>
                  <Ur size={13} color={C.soft}>{weekdayUrdu(date)}</Ur>
                </View>
                {items.map((e, i) => (
                  <Pressable key={e.id} onLongPress={() => confirmDelete(e)} style={[s.item, i === items.length - 1 && { borderBottomWidth: 0 }]}>
                    <Ur size={16} weight="med">{entryTitle(e)}</Ur>
                    <Num size={17} weight="bold">{money(e.amount)}</Num>
                  </Pressable>
                ))}
                <View style={s.dayFoot}>
                  <Ur size={14} color={C.soft}>دن کا کل: <Num size={15} color={C.ink} weight="med">{money(dayTotal(date))}</Num></Ur>
                  <Ur size={14} color={C.greenDeep}>باقی: <Num size={15} color={C.greenDeep} weight="bold">{money(baqi)}</Num></Ur>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
});

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 6, paddingBottom: 10 },
  day: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  dayHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F3F0FA', paddingHorizontal: 14, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.line },
  item: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.line },
  dayFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: C.greenSoft, paddingHorizontal: 14, paddingVertical: 10 },
});
