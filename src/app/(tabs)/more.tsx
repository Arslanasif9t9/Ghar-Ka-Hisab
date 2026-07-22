import { ScrollView, View, Pressable, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { observer } from '@legendapp/state/react';

import { Ur, Num } from '@/components/ui';
import { C } from '@/theme/tokens';
import { money, currentYm } from '@/lib/format';
import { store$, baqiOf } from '@/store/db';
import { speakUrdu } from '@/lib/voice';

function Seg({ options, value, onChange }: { options: { k: string; l: string }[]; value: string; onChange: (k: string) => void }) {
  return (
    <View style={s.seg}>
      {options.map((o) => (
        <Pressable key={o.k} onPress={() => onChange(o.k)} style={[s.segItem, value === o.k && s.segOn]}>
          <Ur size={15} weight={value === o.k ? 'med' : 'reg'} color={C.ink}>{o.l}</Ur>
        </Pressable>
      ))}
    </View>
  );
}

function LinkRow({ icon, label, onPress, last }: { icon: any; label: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable style={[s.row, !last && { borderBottomWidth: 1 }]} onPress={onPress}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Ionicons name={icon} size={22} color={C.green} />
        <Ur size={16}>{label}</Ur>
      </View>
      <Ionicons name="chevron-back" size={20} color={C.faint} />
    </Pressable>
  );
}

export default observer(function More() {
  const settings = store$.settings.get();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      {/* Header — long-press ya faint gear = hidden Developer Settings (sirf aap ke liye) */}
      <Pressable
        onLongPress={() => router.push('/dev')}
        delayLongPress={700}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 6, paddingBottom: 8 }}
      >
        <Ur size={24} weight="bold">اور</Ur>
        <Pressable onPress={() => router.push('/dev')} hitSlop={16} style={{ opacity: 0.45, padding: 4 }}>
          <Ionicons name="construct-outline" size={20} color={C.soft} />
        </Pressable>
      </Pressable>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={s.card}>
          <LinkRow icon="wallet" label="مہینے کا بجٹ" onPress={() => router.push('/budget')} />
          <LinkRow icon="document-text" label="یادداشتیں" onPress={() => router.push('/notes')} last />
        </View>

        <View style={s.card}>
          <View style={[s.row, { borderBottomWidth: 1 }]}>
            <Ur size={16}>لکھائی کا سائز</Ur>
            <Seg
              options={[{ k: 'big', l: 'بڑا' }, { k: 'bigger', l: 'اور بڑا' }]}
              value={settings.textScale > 1 ? 'bigger' : 'big'}
              onChange={(k) => store$.settings.textScale.set(k === 'bigger' ? 1.15 : 1)}
            />
          </View>
          <Pressable style={s.row} onPress={() => store$.settings.voice.set(!settings.voice)}>
            <Ur size={16}>آواز مدد</Ur>
            <View style={[s.sw, !settings.voice && s.swOff]}>
              <View style={[s.knob, !settings.voice && { alignSelf: 'flex-start' }]} />
            </View>
          </Pressable>
        </View>

        <View style={s.card}>
          <View style={[s.row, { borderBottomWidth: 1 }]}>
            <Ur size={16}>اس مہینے باقی</Ur>
            <Num size={17} weight="bold" color={C.greenDeep}>{money(baqiOf(currentYm()))}</Num>
          </View>
          <View style={s.row}>
            <Ur size={16}>ڈیٹا کی حالت</Ur>
            <View style={s.chip}>
              <Ionicons name="checkmark-circle" size={15} color={C.greenDeep} />
              <Ur size={13} color={C.greenDeep} style={{ lineHeight: 20 }}>محفوظ ہے</Ur>
            </View>
          </View>
        </View>

        <Pressable style={s.note} onPress={() => speakUrdu('فکر نہ کریں، سارا حساب فون میں محفوظ رہتا ہے۔ انٹرنیٹ آتے ہی خود اپلوڈ ہو جائے گا')}>
          <Ur size={15} weight="med">انٹرنیٹ نہ ہو تو؟</Ur>
          <Ur size={14} color={C.soft} style={{ marginTop: 2 }}>فکر نہ کریں — سارا حساب فون میں محفوظ رہتا ہے۔ انٹرنیٹ آتے ہی خود اپلوڈ ہو جائے گا۔</Ur>
        </Pressable>

        {/* Developer / admin — English label so the mother ignores it; son taps it to manage AI keys */}
        <Pressable style={s.dev} onPress={() => router.push('/dev')}>
          <Ionicons name="construct" size={18} color={C.soft} />
          <Text style={s.devTxt}>Developer settings · AI keys</Text>
          <Ionicons name="chevron-back" size={18} color={C.faint} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
});

const s = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 14, borderBottomColor: C.line },
  seg: { flexDirection: 'row', backgroundColor: '#EFE7D4', borderRadius: 10, padding: 2 },
  segItem: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 },
  segOn: { backgroundColor: C.surface },
  sw: { width: 46, height: 27, borderRadius: 999, backgroundColor: C.green, justifyContent: 'center', paddingHorizontal: 3 },
  swOff: { backgroundColor: '#CFC6B0' },
  knob: { width: 21, height: 21, borderRadius: 999, backgroundColor: '#fff', alignSelf: 'flex-end' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.greenSoft, paddingHorizontal: 11, paddingVertical: 4, borderRadius: 999 },
  note: { backgroundColor: '#FFFDF6', borderWidth: 1, borderColor: C.line2, borderRadius: 14, padding: 14 },
  dev: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginTop: 4 },
  devTxt: { flex: 1, fontSize: 14, fontWeight: '700', color: C.soft },
});
