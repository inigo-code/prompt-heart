import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/AppText';
import { Sheet } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { writeBlank } from '@/lib/templates';
import type { BlankKind } from '@/lib/templates';
import { font, fonts } from '@/lib/theme';
import type { Theme } from '@/lib/theme';

type Kind = Exclude<BlankKind, 'text'>;

const KINDS: { kind: Kind; icon: keyof typeof Ionicons.glyphMap; title: string; note: string; name: string }[] = [
  { kind: 'choice', icon: 'list', title: 'Choices', note: 'A list to pick from', name: 'platform' },
  { kind: 'number', icon: 'add-circle-outline', title: 'Number', note: 'Plus and minus', name: 'number of posts' },
  { kind: 'date', icon: 'calendar-outline', title: 'Date', note: 'Quick picks from today', name: 'deadline' },
  { kind: 'optional', icon: 'toggle-outline', title: 'Line to switch off', note: 'Left in, or left out', name: 'call to action' },
];

/**
 * Premium: makes a smarter blank and hands back its text for the editor to put at the cursor. Words selected in the
 * editor start it off: as a switchable line's words, or as the blank's name.
 */
export function BlankMakerSheet({ theme, selected, onAdd, onClose }: { theme: Theme; selected: string; onAdd: (text: string) => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const longSelection = selected.trim().length > 30;
  const [open, setOpen] = useState(true);
  const [kind, setKind] = useState<Kind>(longSelection ? 'optional' : 'choice');
  const [name, setName] = useState(longSelection ? '' : selected.trim());
  const [options, setOptions] = useState<string[]>([]);
  const [option, setOption] = useState('');
  const [fallback, setFallback] = useState(longSelection ? selected.trim() : '');
  const added = useRef<string | null>(null);

  const allOptions = option.trim() ? [...options, option.trim()] : options;
  const text = writeBlank(kind, name, { options: allOptions, fallback });
  const spec = KINDS.find((k) => k.kind === kind)!;
  const close = () => setOpen(false);

  const addOption = () => {
    const o = option.trim();
    if (o && !options.includes(o)) setOptions((list) => [...list, o]);
    setOption('');
  };

  return (
    <Sheet
      visible={open}
      onClose={close}
      onClosed={() => {
        if (added.current) onAdd(added.current);
        onClose();
      }}
      style={[styles.sheet, { backgroundColor: theme.card, paddingBottom: insets.bottom + 16 }]}
      handle={<View style={[styles.grabber, { backgroundColor: theme.border }]} />}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          Add a smart blank
        </Text>

        <View style={styles.kinds} accessibilityRole="radiogroup">
          {KINDS.map((k) => {
            const on = k.kind === kind;
            return (
              <Pressable
                key={k.kind}
                onPress={() => setKind(k.kind)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${k.title}: ${k.note}`}
                style={({ pressed }) => [
                  styles.kind,
                  { backgroundColor: on ? theme.chipActive : theme.bg, borderColor: on ? theme.chipActive : theme.border },
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Ionicons name={k.icon} size={22} color={on ? theme.chipActiveText : theme.text} />
                <Text style={[styles.kindTitle, { color: on ? theme.chipActiveText : theme.text }]}>{k.title}</Text>
                <Text style={[styles.kindNote, { color: on ? theme.chipActiveText : theme.textMuted }]} numberOfLines={1}>
                  {k.note}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.field}>
          <Text style={[styles.label, { color: theme.text }]}>{"What it's called"}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={`Like “${spec.name}”`}
            placeholderTextColor={theme.textMuted}
            maxLength={40}
            style={[styles.input, { color: theme.text, backgroundColor: theme.bg, borderColor: theme.border }]}
          />
        </View>

        {kind === 'choice' && (
          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.text }]}>The choices</Text>
            {options.length > 0 && (
              <View style={styles.options}>
                {options.map((o, i) => (
                  <Pressable
                    key={o}
                    onPress={() => setOptions((list) => list.filter((x) => x !== o))}
                    accessibilityRole="button"
                    accessibilityLabel={`${o}${i === 0 ? ', the default' : ''}. Removes it`}
                    style={({ pressed }) => [styles.option, { backgroundColor: theme.chip }, pressed && { opacity: 0.75 }]}
                  >
                    <Text style={[styles.optionText, { color: theme.text }]}>{o}</Text>
                    <Ionicons name="close" size={14} color={theme.textMuted} />
                  </Pressable>
                ))}
              </View>
            )}
            <View style={styles.addRow}>
              <TextInput
                value={option}
                onChangeText={setOption}
                onSubmitEditing={addOption}
                submitBehavior="submit"
                returnKeyType="done"
                placeholder={options.length ? 'Another choice' : 'The first one is the default'}
                placeholderTextColor={theme.textMuted}
                maxLength={60}
                style={[styles.input, styles.flex, { color: theme.text, backgroundColor: theme.bg, borderColor: theme.border }]}
              />
              <Tap onPress={addOption} disabled={!option.trim()} accessibilityLabel="Add this choice" style={[styles.addBtn, { backgroundColor: theme.chip, opacity: option.trim() ? 1 : 0.5 }]}>
                <Ionicons name="add" size={22} color={theme.text} />
              </Tap>
            </View>
          </View>
        )}

        {kind === 'number' && (
          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.text }]}>Starts at</Text>
            <TextInput
              value={fallback}
              onChangeText={(t) => setFallback(t.replace(/[^\d.]/g, ''))}
              keyboardType="number-pad"
              placeholder="Like 5"
              placeholderTextColor={theme.textMuted}
              maxLength={6}
              style={[styles.input, { color: theme.text, backgroundColor: theme.bg, borderColor: theme.border }]}
            />
          </View>
        )}

        {kind === 'optional' && (
          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.text }]}>The line</Text>
            <TextInput
              value={fallback}
              onChangeText={setFallback}
              placeholder="Like “End with a clear call to action.”"
              placeholderTextColor={theme.textMuted}
              multiline
              maxLength={400}
              style={[styles.input, styles.multi, { color: theme.text, backgroundColor: theme.bg, borderColor: theme.border }]}
            />
          </View>
        )}
      </ScrollView>

      <Tap
        onPress={() => {
          if (!text) return;
          added.current = text;
          close();
        }}
        disabled={!text}
        accessibilityLabel="Add this blank to the prompt"
        style={[styles.primary, { backgroundColor: text ? theme.primary : theme.chip }]}
      >
        <Text style={[styles.primaryText, { color: text ? theme.primaryText : theme.textMuted }]}>Add blank</Text>
      </Tap>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  sheet: { maxHeight: '88%', flexShrink: 1, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 20, paddingTop: 10 },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, marginBottom: 6 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: 16, paddingBottom: 16 },
  title: { fontFamily: fonts.head, fontSize: font.title2 + 2, lineHeight: 32, fontWeight: '800', letterSpacing: -0.6 },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kind: { flexBasis: '47%', flexGrow: 1, borderRadius: 22, borderWidth: 1.5, padding: 14, gap: 4 },
  kindTitle: { fontSize: font.body, fontWeight: '800', marginTop: 4 },
  kindNote: { fontSize: font.caption, fontWeight: '500' },
  field: { gap: 8 },
  label: { fontSize: font.body, fontWeight: '700' },
  input: { fontSize: font.body, fontWeight: '600', minHeight: 50, borderRadius: 16, borderWidth: 1.5, paddingHorizontal: 14, paddingVertical: 12 },
  multi: { minHeight: 80, textAlignVertical: 'top' },
  flex: { flex: 1 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 14, borderRadius: 18 },
  optionText: { fontSize: font.footnote, fontWeight: '700' },
  addRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  addBtn: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  primary: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  primaryText: { fontSize: font.headline - 1, fontWeight: '700' },
});
