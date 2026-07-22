import { useState } from 'react';
import { ScrollView, View, TextInput, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { observer } from '@legendapp/state/react';

import { Ur, Num } from '@/components/ui';
import { C, F } from '@/theme/tokens';
import { money, num, dateUrdu } from '@/lib/format';
import { speakUrdu } from '@/lib/voice';
import { useDictation } from '@/lib/stt';
import { searchEntries, type Entry } from '@/store/db';

function entryTitle(e: Entry): string {
  return e.qty && e.unit ? `${e.name} ${num(e.qty)} ${e.unit}` : e.name;
}

export default observer(function Search() {
  const [q, setQ] = useState('');
  const results = searchEntries(q);
  const dict = useDictation((t) => setQ(t));

  function onMic() {
    if (dict.available) {
      if (dict.listening) dict.stop();
      else dict.start();
    } else {
      speakUrdu('کوئی چیز لکھ کر تلاش کریں');
    }
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: 8 }}>
        <Ur size={24} weight="bold">تلاش</Ur>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 10 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={s.search}>
          <Ionicons name="search" size={22} color={C.soft} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="یہاں چیز کا نام لکھیں"
            placeholderTextColor={C.faint}
            style={s.input}
            textAlign="right"
            autoFocus
          />
          <Pressable hitSlop={8} onPress={onMic}>
            <Ionicons name={dict.listening ? 'stop' : 'mic'} size={22} color={dict.listening ? C.red : C.blue} />
          </Pressable>
        </View>

        {q.trim().length === 0 ? (
          <View style={{ padding: 26, alignItems: 'center' }}>
            <Ur size={17} color={C.faint}>کوئی چیز لکھ کر تلاش کریں</Ur>
            <Ur size={15} color={C.faint} style={{ marginTop: 4 }}>مثلاً: چاول کب لیا تھا؟</Ur>
          </View>
        ) : results.length === 0 ? (
          <View style={{ padding: 26, alignItems: 'center' }}>
            <Ur size={17} color={C.faint}>کچھ نہیں ملا</Ur>
          </View>
        ) : (
          <>
            <Ur size={15} color={C.soft}>{num(results.length)} نتیجے — سب سے آخری اوپر</Ur>
            {results.map((e) => (
              <Pressable key={e.id} style={s.result} onPress={() => router.push({ pathname: '/item', params: { name: e.name } })}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <Ur size={17} weight="med">{entryTitle(e)}</Ur>
                  <Num size={17} weight="bold" color={C.greenDeep}>{money(e.amount)}</Num>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                  <Ur size={13} color={C.soft}>{dateUrdu(e.date)}</Ur>
                  <Pressable hitSlop={8} onPress={() => speakUrdu(`${entryTitle(e)}، ${money(e.amount)} روپے، ${dateUrdu(e.date)}`)}>
                    <Ionicons name="volume-high" size={19} color={C.blue} />
                  </Pressable>
                </View>
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
});

const s = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.line2, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  input: { flex: 1, fontFamily: F.urdu, fontSize: 19, color: C.ink, writingDirection: 'rtl' },
  result: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11 },
});
