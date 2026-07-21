import { ScrollView, View, Pressable, Alert, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { observer } from '@legendapp/state/react';

import { Ur, Num } from '@/components/ui';
import { C } from '@/theme/tokens';
import { money, num, dateUrdu, todayStr, currentYm } from '@/lib/format';
import { speakUrdu } from '@/lib/voice';
import { baqiOf, budgetOf, monthSpent, dayEntries, dayTotal, deleteEntry, undo, redo, history$, type Entry } from '@/store/db';

function entryTitle(e: Entry): string {
  if (e.qty && e.unit) return `${e.name} ${num(e.qty)} ${e.unit}`;
  return e.name;
}

export default observer(function Home() {
  const today = todayStr();
  const ym = currentYm();
  const baqi = baqiOf(ym);
  const items = dayEntries(today);
  const hist = history$.get();

  function confirmDelete(e: Entry) {
    Alert.alert('حذف کریں؟', entryTitle(e), [
      { text: 'نہیں', style: 'cancel' },
      { text: 'حذف کریں', style: 'destructive', onPress: () => deleteEntry(e.id) },
    ]);
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={s.bar}>
        <Ur size={24} weight="bold">آج</Ur>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable disabled={!hist.undo} hitSlop={8} onPress={() => { if (undo()) speakUrdu('واپس کر دیا'); }}>
            <Ionicons name="arrow-undo" size={23} color={hist.undo ? C.blue : C.line2} />
          </Pressable>
          <Pressable disabled={!hist.redo} hitSlop={8} onPress={() => { if (redo()) speakUrdu('دوبارہ کر دیا'); }}>
            <Ionicons name="arrow-redo" size={23} color={hist.redo ? C.blue : C.line2} />
          </Pressable>
          <View style={s.chip}>
            <Ionicons name="checkmark-circle" size={15} color={C.greenDeep} />
            <Ur size={13} color={C.greenDeep} style={{ lineHeight: 20 }}>محفوظ</Ur>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 12 }} showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => speakUrdu(`اس مہینے باقی رقم ${money(baqi)} روپے`)} style={s.baqi}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Ur size={16} color="#EAF3EE">اس مہینے باقی رقم</Ur>
            <Ionicons name="volume-high" size={20} color="#CFE3D8" />
          </View>
          <Num size={44} weight="bold" color="#F6F1E3" style={{ marginTop: 2 }}>{money(baqi)}</Num>
          <View style={s.baqiSub}>
            <Ur size={13} color="#D7E7DE">بجٹ: <Num size={13} color="#D7E7DE">{money(budgetOf(ym))}</Num></Ur>
            <Ur size={13} color="#D7E7DE">خرچ: <Num size={13} color="#D7E7DE">{money(monthSpent(ym))}</Num></Ur>
          </View>
        </Pressable>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 2 }}>
          <Ur size={16} color={C.soft}>آج — {dateUrdu(today)}</Ur>
          <Ur size={15} color={C.soft}>آج کا خرچہ: <Num size={16} color={C.ink} weight="med">{money(dayTotal(today))}</Num></Ur>
        </View>

        <View style={s.list}>
          {items.length === 0 ? (
            <View style={{ padding: 22, alignItems: 'center' }}>
              <Ur size={17} color={C.faint}>آج کوئی چیز نہیں لکھی</Ur>
            </View>
          ) : (
            items.map((e, i) => (
              <Pressable key={e.id} onLongPress={() => confirmDelete(e)} style={[s.item, i === items.length - 1 && { borderBottomWidth: 0 }]}>
                <Ur size={18} weight="med">{entryTitle(e)}</Ur>
                <Num size={19} weight="bold">{money(e.amount)}</Num>
              </Pressable>
            ))
          )}
        </View>
        {items.length > 0 && <Ur size={12} color={C.faint} style={{ textAlign: 'center' }}>کسی چیز کو حذف کرنے کے لیے دبا کر رکھیں</Ur>}

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
          <Pressable style={[s.big, { backgroundColor: C.green }]} onPress={() => router.push('/entry')}>
            <Ionicons name="add-circle" size={24} color="#fff" />
            <Ur size={18} weight="bold" color="#fff" style={{ lineHeight: 30 }}>نئی چیز</Ur>
          </Pressable>
          <Pressable style={[s.big, { backgroundColor: C.blue }]} onPress={() => router.push('/entry?voice=1')}>
            <Ionicons name="mic" size={24} color="#fff" />
            <Ur size={18} weight="bold" color="#fff" style={{ lineHeight: 30 }}>بول کر لکھیں</Ur>
          </Pressable>
        </View>

        <Pressable style={s.chatBtn} onPress={() => router.push('/chat')}>
          <Ionicons name="chatbubble-ellipses" size={22} color={C.blue} />
          <Ur size={17} weight="bold" color={C.blue} style={{ lineHeight: 28 }}>بات کریں (AI سے پوچھیں)</Ur>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
});

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 6, paddingBottom: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.greenSoft, paddingHorizontal: 11, paddingVertical: 4, borderRadius: 999 },
  baqi: { backgroundColor: C.green, borderRadius: 20, padding: 18, shadowColor: C.greenDeep, shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  baqiSub: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.22)' },
  list: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  item: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  big: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 16, paddingVertical: 16 },
  chatBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.blue, borderRadius: 16, paddingVertical: 14, marginTop: 2 },
});
