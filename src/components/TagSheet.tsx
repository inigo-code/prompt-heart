import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/AppText';
import { Sheet } from '@/components/Sheet';
import { font, fonts, useTheme } from '@/lib/theme';
import { normalizeTag } from '@/store/PromptStore';

type Props = {
  visible: boolean;
  /** e.g. "Tag 3 prompts" */
  title: string;
  existingTags: string[];
  onAdd: (tag: string) => void;
  onClose: () => void;
};

/** Bottom sheet to add one tag: type a new one or tap an existing tag. */
export function TagSheet({ visible, title, existingTags, onAdd, onClose }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const tag = normalizeTag(text);

  const add = (t: string) => {
    onAdd(t);
    setText('');
    onClose();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      style={[styles.sheet, { backgroundColor: theme.card, paddingBottom: insets.bottom + 16 }]}
      handle={<View style={[styles.grabber, { backgroundColor: theme.border }]} />}
    >
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      <View style={styles.inputRow}>
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => tag && add(tag)}
          placeholder="New tag, e.g. email"
          placeholderTextColor={theme.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
          style={[styles.input, { color: theme.text, backgroundColor: theme.bg, borderColor: theme.border }]}
        />
        <Pressable
          onPress={() => tag && add(tag)}
          disabled={!tag}
          accessibilityRole="button"
          accessibilityLabel={tag ? `Add tag ${tag}` : 'Add tag'}
          accessibilityState={{ disabled: !tag }}
          style={[styles.addBtn, { backgroundColor: tag ? theme.primary : theme.chip }]}
        >
          <Text style={[styles.addText, { color: tag ? theme.primaryText : theme.textMuted }]}>Add</Text>
        </Pressable>
      </View>
      {existingTags.length > 0 && (
        <>
          <Text style={[styles.label, { color: theme.textMuted }]}>Or pick one</Text>
          <ScrollView style={{ maxHeight: 160 }} contentContainerStyle={styles.tags}>
            {existingTags.map((t) => (
              <Pressable
                key={t}
                onPress={() => add(t)}
                accessibilityRole="button"
                accessibilityLabel={`Add tag ${t}`}
                hitSlop={{ top: 4, bottom: 4 }}
                style={({ pressed }) => [styles.tag, { backgroundColor: theme.chip, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
              >
                <Text style={{ color: theme.text, fontSize: font.body, fontWeight: '600' }}>#{t}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  grabber: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2 },
  sheet: { flexShrink: 1, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingTop: 8, gap: 12 },
  title: { fontFamily: fonts.head, fontSize: font.title, fontWeight: '800', letterSpacing: -0.3 },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, fontSize: font.body, height: 46, borderRadius: 23, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 18 },
  addBtn: { height: 46, paddingHorizontal: 20, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  addText: { fontSize: font.body, fontWeight: '700' },
  label: { fontSize: font.footnote, fontWeight: '600' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { paddingHorizontal: 14, height: 40, borderRadius: 20, justifyContent: 'center' },
});
