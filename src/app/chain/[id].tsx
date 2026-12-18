import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/AppText';
import { KeyboardSafe } from '@/components/KeyboardSafe';
import { Tap } from '@/components/Tap';
import { useToast } from '@/components/Toast';
import { MAX_STEPS, chainSteps, joinSteps, stepsFrom } from '@/lib/chain';
import { restartChain } from '@/lib/chainRun';
import { font, fonts, useTheme } from '@/lib/theme';
import { useHistory } from '@/store/HistoryProvider';
import { usePromptStore } from '@/store/PromptStore';
import type { ChainStep } from '@/store/types';

/**
 * Premium: a chain's steps, each with a name, the text that's copied, and a note to yourself that isn't. Opened from
 * a prompt's menu ("Make it a chain", which starts from the prompt's own text) or its Edit button once it is one.
 */
export default function ChainEditor() {
  const { id, make } = useLocalSearchParams<{ id: string; make?: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { getPrompt, updatePrompt } = usePromptStore();
  const history = useHistory();
  const prompt = getPrompt(id);
  const existing = prompt ? chainSteps(prompt) : null;
  const [steps, setSteps] = useState<ChainStep[]>(() => existing ?? (prompt ? stepsFrom(prompt.title, prompt.body) : []));

  const change = (i: number, patch: Partial<ChainStep>) => setSteps((all) => all.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const move = (i: number, by: -1 | 1) =>
    setSteps((all) => {
      const to = i + by;
      if (to < 0 || to >= all.length) return all;
      const next = [...all];
      [next[i], next[to]] = [next[to], next[i]];
      return next;
    });
  const remove = (i: number) => setSteps((all) => all.filter((_, j) => j !== i));
  const add = () => setSteps((all) => [...all, { title: '', body: '' }]);

  const ready = steps.length >= 2 && steps.every((s) => s.body.trim() || s.title.trim());
  const save = () => {
    if (!prompt || !ready) return;
    const clean = steps.map((s, i) => {
      const step: ChainStep = { title: s.title.trim() || `Step ${i + 1}`, body: s.body.trim() };
      if (s.note?.trim()) step.note = s.note.trim();
      return step;
    });
    history.snapshot(id);
    updatePrompt(id, { steps: clean, body: joinSteps(clean) });
    restartChain(id);
    toast(existing ? 'Saved the steps' : `It’s a chain of ${clean.length} steps now`);
    if (router.canGoBack()) router.back();
  };

  if (!prompt) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.bg }]}>
        <Text style={{ color: theme.textMuted }}>This prompt no longer exists.</Text>
      </View>
    );
  }

  return (
    <KeyboardSafe style={[styles.screen, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.heading, { color: theme.text }]} numberOfLines={2}>
          {prompt.title || 'Untitled'}
        </Text>
        <Text style={[styles.lead, { color: theme.textMuted }]}>
          {make === '1' && !existing
            ? 'Split into steps you copy one at a time. An answer you type once fills the same blank in every step.'
            : 'Each step is copied on its own. Notes stay with you and are never copied.'}
        </Text>

        {steps.map((step, i) => (
          <View key={i} style={[styles.step, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.stepHead}>
              <View style={[styles.num, { backgroundColor: theme.text }]}>
                <Text style={[styles.numText, { color: theme.bg }]}>{i + 1}</Text>
              </View>
              <TextInput
                value={step.title}
                onChangeText={(title) => change(i, { title: title.replace(/\n/g, ' ') })}
                placeholder={`Step ${i + 1}, like “Find the angle”`}
                placeholderTextColor={theme.textMuted}
                maxLength={60}
                accessibilityLabel={`Step ${i + 1} name`}
                style={[styles.title, { color: theme.text }]}
              />
            </View>
            <TextInput
              value={step.body}
              onChangeText={(body) => change(i, { body })}
              placeholder="What this step asks the AI. {{Blanks}} work here too."
              placeholderTextColor={theme.textMuted}
              multiline
              scrollEnabled={false}
              textAlignVertical="top"
              accessibilityLabel={`Step ${i + 1} text`}
              style={[styles.body, { color: theme.text, borderColor: theme.border, backgroundColor: theme.bg }]}
            />
            <View style={[styles.noteRow, { borderColor: theme.border }]}>
              <Ionicons name="bulb-outline" size={16} color={theme.textMuted} />
              <TextInput
                value={step.note ?? ''}
                onChangeText={(note) => change(i, { note })}
                placeholder="A note to yourself (not copied)"
                placeholderTextColor={theme.textMuted}
                maxLength={120}
                accessibilityLabel={`Step ${i + 1} note to yourself`}
                style={[styles.note, { color: theme.text }]}
              />
            </View>
            <View style={styles.tools}>
              <Tool theme={theme} icon="arrow-up" label="Move up" disabled={i === 0} onPress={() => move(i, -1)} />
              <Tool theme={theme} icon="arrow-down" label="Move down" disabled={i === steps.length - 1} onPress={() => move(i, 1)} />
              <View style={styles.flex} />
              <Tool theme={theme} icon="trash-outline" label="Remove this step" disabled={steps.length <= 1} onPress={() => remove(i)} />
            </View>
          </View>
        ))}

        {steps.length < MAX_STEPS && (
          <Pressable
            onPress={add}
            accessibilityRole="button"
            style={({ pressed }) => [styles.add, { borderColor: `${theme.textMuted}66` }, pressed && { backgroundColor: theme.chip }]}
          >
            <Ionicons name="add" size={18} color={theme.text} />
            <Text style={[styles.addText, { color: theme.text }]}>Add a step</Text>
          </Pressable>
        )}
      </ScrollView>

      <View style={[styles.bar, { backgroundColor: theme.bg, paddingBottom: insets.bottom + 12 }]}>
        <Tap onPress={save} disabled={!ready} accessibilityLabel="Save the chain" style={[styles.save, { backgroundColor: ready ? theme.primary : theme.chip }]}>
          <Text style={[styles.saveText, { color: ready ? theme.primaryText : theme.textMuted }]}>
            {ready ? (existing ? 'Save steps' : 'Make it a chain') : 'A chain needs two steps'}
          </Text>
        </Tap>
      </View>
    </KeyboardSafe>
  );
}

function Tool({ theme, icon, label, disabled, onPress }: { theme: ReturnType<typeof useTheme>; icon: keyof typeof Ionicons.glyphMap; label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.tool, { backgroundColor: theme.chip, opacity: disabled ? 0.35 : 1 }, pressed && { transform: [{ scale: 0.94 }] }]}
    >
      <Ionicons name={icon} size={17} color={theme.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 14, paddingBottom: 24 },
  heading: { fontFamily: fonts.head, fontSize: font.title, lineHeight: 28, fontWeight: '800', letterSpacing: -0.3 },
  lead: { fontSize: font.footnote, lineHeight: 20, marginTop: -6 },
  step: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 10 },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  num: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: fonts.head, fontSize: font.body, fontWeight: '800' },
  title: { flex: 1, fontFamily: fonts.head, fontSize: font.headline, fontWeight: '800', paddingVertical: 6 },
  body: { fontSize: font.body, lineHeight: 24, minHeight: 96, borderRadius: 16, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10 },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8 },
  note: { flex: 1, fontSize: font.footnote, fontWeight: '600', paddingVertical: 6 },
  tools: { flexDirection: 'row', gap: 8 },
  tool: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  add: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 44, borderRadius: 22, borderWidth: 1.5, paddingHorizontal: 16 },
  addText: { fontSize: font.body, fontWeight: '700' },
  bar: { paddingHorizontal: 16, paddingTop: 12 },
  save: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontSize: font.body, fontWeight: '800' },
});
