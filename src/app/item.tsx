import { ScrollView, View, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { observer } from '@legendapp/state/react';

import { Ur, Num } from '@/components/ui';
import { C } from '@/theme/tokens';
import { money, num, dateUrdu } from '@/lib/format';
import { speakUrdu } from '@/lib/voice';
import { itemHistory, type Entry } from '@/store/db';

function qtyLabel(e: Entry): string {
  return e.qty && e.unit ? `${num(e.qty)} ${e.unit}` : '';
}

export default observer(function ItemScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const history = itemHistory(name ?? '');
  const last = history[0];

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={s.bar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-forward" size={26} color={C.soft} />
        </Pressable>
        <Ur size={22} weight="bold">{name}</Ur>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} showsVerticalScrollIndicator={false}>
        {last && (
          <Pressable
            style={s.summary}
            onPress={() => speakUrdu(`${name} سب سے آخری بار ${dateUrdu(last.date)} کو ${money(last.amount)} روپے میں لیا تھا`)}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Ur size={16} color="#EAF3EE">سب سے آخری بار</Ur>
              <Ionicons name="volume-high" size={20} color="#CFE3D8" />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 6 }}>
              <Ur size={18} color="#F6F1E3">{dateUrdu(last.date)}</Ur>
              <Num size={28} weight="bold" color="#F6F1E3">{money(last.amount)}</Num>
            </View>
            <Ur size={14} color="#D7E7DE" style={{ marginTop: 6 }}>کل {num(history.length)} بار لیا</Ur>
          </Pressable>
        )}

        <View style={s.list}>
          {history.map((e, i) => (
            <View key={e.id} style={[s.item, i === history.length - 1 && { borderBottomWidth: 0 }]}>
              <View>
                <Ur size={16} weight="med">{dateUrdu(e.date)}</Ur>
                {qtyLabel(e) ? <Ur size={13} color={C.soft}>{qtyLabel(e)}</Ur> : null}
              </View>
              <Num size={18} weight="bold" color={C.greenDeep}>{money(e.amount)}</Num>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
});

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  summary: { backgroundColor: C.green, borderRadius: 18, padding: 18 },
  list: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  item: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
});
