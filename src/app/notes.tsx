import { useRef, useState } from 'react';
import { ScrollView, View, Pressable, TextInput, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { observer } from '@legendapp/state/react';

import { Ur } from '@/components/ui';
import { C, F } from '@/theme/tokens';
import { dateUrdu, todayStr } from '@/lib/format';
import { speakUrdu } from '@/lib/voice';
import { useDictation } from '@/lib/stt';
import { store$, addNote, deleteNote, type DayNote } from '@/store/db';

export default observer(function NotesScreen() {
  const inputRef = useRef<TextInput>(null);
  const [text, setText] = useState('');
  const dict = useDictation((t) => setText(t));

  function onMic() {
    if (dict.available) {
      if (dict.listening) dict.stop();
      else dict.start();
    } else {
      inputRef.current?.focus();
      speakUrdu('بولنے کے لیے کی بورڈ کا مائیک دبائیں');
    }
  }

  const notes = (Object.values(store$.notes.get()) as DayNote[])
    .filter((n) => n && !n.deleted)
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  function add() {
    if (!text.trim()) return;
    addNote(todayStr(), text);
    speakUrdu('یادداشت محفوظ ہو گئی');
    setText('');
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={s.bar}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-forward" size={26} color={C.soft} />
        </Pressable>
        <Ur size={22} weight="bold">یادداشتیں</Ur>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={s.addRow}>
          <TextInput
            ref={inputRef}
            value={text}
            onChangeText={setText}
            placeholder="یہاں یادداشت لکھیں"
            placeholderTextColor={C.faint}
            style={s.input}
            textAlign="right"
          />
          <Pressable style={[s.mic, dict.listening && { backgroundColor: C.red }]} onPress={onMic}>
            <Ionicons name={dict.listening ? 'stop' : 'mic'} size={20} color={dict.listening ? '#fff' : C.blue} />
          </Pressable>
        </View>
        <Pressable style={[s.add, !text.trim() && { opacity: 0.45 }]} onPress={add} disabled={!text.trim()}>
          <Ur size={17} weight="bold" color="#fff" style={{ lineHeight: 28 }}>یادداشت شامل کریں</Ur>
        </Pressable>

        {notes.length === 0 ? (
          <View style={{ padding: 24, alignItems: 'center' }}>
            <Ur size={16} color={C.faint}>ابھی کوئی یادداشت نہیں</Ur>
          </View>
        ) : (
          notes.map((n) => (
            <View key={n.id} style={s.note}>
              <View style={{ flex: 1 }}>
                <Ur size={18} weight="med">{n.text}</Ur>
                <Ur size={13} color={C.soft} style={{ marginTop: 2 }}>{dateUrdu(n.date)}</Ur>
              </View>
              <Pressable hitSlop={10} onPress={() => deleteNote(n.id)}>
                <Ionicons name="trash-outline" size={20} color={C.faint} />
              </Pressable>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
});

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1, backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.line2, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 12, fontFamily: F.urdu, fontSize: 18, color: C.ink, writingDirection: 'rtl',
  },
  mic: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#E9EEF7', alignItems: 'center', justifyContent: 'center' },
  add: { backgroundColor: C.green, borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
  note: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFDF6',
    borderWidth: 1, borderColor: C.line2, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12,
  },
});
