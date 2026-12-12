import Ionicons from '@expo/vector-icons/Ionicons';
import { Fragment, useEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/AppText';
import { Sheet } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { PLACEHOLDER, extractDefaults, extractVariables, fillTemplate } from '@/lib/templates';
import { font, fonts, paperFor, paperTheme, useTheme } from '@/lib/theme';
import { usePromptStore } from '@/store/PromptStore';
import type { Prompt } from '@/store/types';

type Props = {
  prompt: Prompt;
  variables: string[];
  initialValues: Record<string, string>;
  actionLabel?: string;
  /** What the sheet ends in: copying (the default) or sharing. */
  verb?: 'Copy' | 'Share';
  /** Called the moment Copy (or Share) is tapped; the sheet then slides away. */
  onCopy: (text: string, values: Record<string, string>) => void;
  /** Called once the sheet has slid away, after a copy or a cancel. */
  onClose: () => void;
};

// Mounted fresh for each copy, so its state always starts from initialValues. It closes itself (so the
// slide down can play) and tells the parent when it's gone.
//
// One blank at a time (DESIGN.md, "Fill the blanks"): a step bar to jump between them, one big field, and a preview
// on the prompt's paper that fills in as you type.
export function FillTemplateSheet({ prompt, variables, initialValues, verb = 'Copy', actionLabel, onCopy, onClose }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { folders } = usePromptStore();
  const [values, setValues] = useState(initialValues);
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(true);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const close = () => setOpen(false);

  const defaults = extractDefaults(prompt.body);
  const name = variables[step];
  const last = step === variables.length - 1;
  const value = values[name] ?? '';
  const filled = fillTemplate(prompt.body, values);
  // Blanks left in the text: a cleared field with a default is still filled in.
  const remaining = extractVariables(filled).length;
  const isFilled = (v: string) => !!values[v]?.trim() || !!defaults[v];

  const folder = folders.find((f) => f.id === prompt.folderId);
  const paper = folder ? paperFor(folder.color) : null;
  const onPaper = paper ? paperTheme(theme, paper) : theme;

  // The marker swipe: a stroke under the field grows in from the left once the blank has words in it.
  const stroke = useSharedValue(value.trim() ? 1 : 0);
  useEffect(() => {
    stroke.set(withTiming(value.trim() ? 1 : 0, { duration: reduced ? 0 : 220 }));
  }, [value, reduced, stroke]);
  const strokeStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: stroke.get() }] }));

  const go = (to: number) => {
    setStep(to);
    input.current?.focus();
  };
  const copyFilled = () => {
    onCopy(filled, values);
    close();
  };

  return (
    <Sheet
      visible={open}
      onClose={close}
      onClosed={onClose}
      style={[styles.sheet, { backgroundColor: theme.card, paddingBottom: insets.bottom + 16 }]}
      handle={<View style={[styles.grabber, { backgroundColor: theme.border }]} />}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <View style={styles.headText}>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
              Fill the blanks
            </Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]} numberOfLines={1}>
              {prompt.title || 'Untitled'}
            </Text>
          </View>
          {variables.length > 1 && (
            <Text style={[styles.count, { color: theme.textMuted }]}>
              {step + 1} of {variables.length}
            </Text>
          )}
        </View>

        {variables.length > 1 && (
          <View style={styles.steps}>
            {variables.map((v, i) => (
              <Pressable
                key={v}
                onPress={() => go(i)}
                hitSlop={{ top: 14, bottom: 14 }}
                accessibilityRole="button"
                accessibilityLabel={`Blank ${i + 1}: ${blankLabel(v)}${isFilled(v) ? ', filled' : ''}`}
                accessibilityState={{ selected: i === step }}
                style={[styles.stepBar, { backgroundColor: i === step ? theme.text : isFilled(v) ? theme.accentInk : theme.chip }]}
              />
            ))}
          </View>
        )}

        <View style={styles.labelRow}>
          <Text style={[styles.label, { color: theme.text }]}>{blankLabel(name)}</Text>
          <Text style={[styles.hint, { color: theme.textMuted }]} numberOfLines={1}>
            {defaults[name] ? `Left empty, it's ${defaults[name]}` : 'Left empty, it stays a blank'}
          </Text>
        </View>
        <View>
          <TextInput
            key={name}
            ref={input}
            value={value}
            onChangeText={(v) => setValues((prev) => ({ ...prev, [name]: v }))}
            placeholder={defaults[name] || `Type the ${blankLabel(name).toLowerCase()}`}
            placeholderTextColor={theme.textMuted}
            autoFocus
            multiline
            submitBehavior={last ? 'newline' : 'submit'}
            onSubmitEditing={() => !last && go(step + 1)}
            returnKeyType={last ? 'default' : 'next'}
            style={[styles.input, { color: theme.text, backgroundColor: theme.bg, borderColor: theme.text }]}
          />
          <Animated.View pointerEvents="none" style={[styles.stroke, { backgroundColor: theme.accent }, strokeStyle]} />
        </View>

        <View style={[styles.preview, { backgroundColor: paper ?? theme.bg }]}>
          <Text style={[styles.previewLabel, { color: onPaper.textMuted }]}>{`What you'll ${verb.toLowerCase()}`}</Text>
          <ScrollView style={styles.previewScroll} nestedScrollEnabled>
            <Text style={[styles.previewText, { color: onPaper.text }]}>{previewOf(prompt.body, values, name, onPaper)}</Text>
          </ScrollView>
        </View>
      </ScrollView>

      <View style={styles.actions}>
        <Tap
          onPress={() => {
            onCopy(prompt.body, values);
            close();
          }}
          style={[styles.btn, styles.ghost, { borderColor: theme.border }]}
          accessibilityLabel={`${verb} the prompt without filling the blanks`}
        >
          <Text style={[styles.btnText, { color: theme.text }]}>{verb} as is</Text>
        </Tap>
        <Tap
          onPress={last ? copyFilled : () => go(step + 1)}
          style={[styles.btn, styles.primary, { backgroundColor: theme.primary }]}
          accessibilityLabel={last ? `${verb} the filled prompt${remaining > 0 ? `, ${remaining} ${remaining === 1 ? 'blank' : 'blanks'} left` : ''}` : 'Next blank'}
        >
          <Text style={[styles.btnText, { color: theme.primaryText }]} numberOfLines={1}>
            {last
              ? (actionLabel ?? (remaining > 0 ? `${verb} (${remaining} ${remaining === 1 ? 'blank' : 'blanks'} left)` : `${verb} prompt`))
              : 'Next blank'}
          </Text>
          {!last && <Ionicons name="arrow-forward" size={18} color={theme.primaryText} />}
        </Tap>
      </View>
    </Sheet>
  );
}

/** The prompt with what's typed so far: answers on a marker stroke, blanks still empty underlined, the current one bold. */
function previewOf(body: string, values: Record<string, string>, current: string, t: ReturnType<typeof paperTheme>) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of body.matchAll(PLACEHOLDER)) {
    const at = m.index ?? 0;
    if (at > last) out.push(body.slice(last, at));
    const v = m[1];
    const text = values[v]?.trim() || m[2]?.trim();
    out.push(
      <Fragment key={at}>
        {text ? (
          <Text style={{ backgroundColor: t.mark, color: t.markInk, fontWeight: '700' }}>{` ${text} `}</Text>
        ) : (
          <Text style={{ fontWeight: v === current ? '800' : '600', textDecorationLine: 'underline' }}>{blankLabel(v).toLowerCase()}</Text>
        )}
      </Fragment>,
    );
    last = at + m[0].length;
  }
  if (last < body.length) out.push(body.slice(last));
  return out;
}

/** A blank's name as a field label: "number_of_posts" reads "Number of posts". */
const blankLabel = (name: string) => {
  const words = name.replace(/[_-]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const styles = StyleSheet.create({
  sheet: { maxHeight: '88%', flexShrink: 1, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 20, paddingTop: 10 },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, marginBottom: 6 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: 12, paddingBottom: 14 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  headText: { flex: 1 },
  title: { fontFamily: fonts.head, fontSize: font.title2 + 2, lineHeight: 32, fontWeight: '800', letterSpacing: -0.6 },
  subtitle: { fontSize: font.footnote, fontWeight: '500', marginTop: 1 },
  count: { fontSize: font.footnote, fontWeight: '700', marginTop: 8 },
  steps: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  stepBar: { flex: 1, height: 6, borderRadius: 3 },
  labelRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  label: { fontSize: font.body, fontWeight: '700' },
  hint: { flexShrink: 1, fontSize: font.caption, fontWeight: '500' },
  input: {
    fontFamily: fonts.head,
    fontSize: font.title - 1,
    fontWeight: '700',
    minHeight: 60,
    maxHeight: 150,
    borderRadius: 20,
    borderWidth: 2.5,
    paddingHorizontal: 16,
    paddingTop: 15,
    paddingBottom: 15,
  },
  stroke: { position: 'absolute', left: 18, right: 18, bottom: 8, height: 4, borderRadius: 2, transformOrigin: 'left' },
  preview: { borderRadius: 22, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, gap: 4 },
  previewLabel: { fontSize: font.caption, fontWeight: '700' },
  previewScroll: { maxHeight: 150 },
  previewText: { fontSize: font.body - 1, lineHeight: 24 },
  actions: { flexDirection: 'row', gap: 10, paddingTop: 4 },
  btn: { flexDirection: 'row', gap: 8, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  ghost: { borderWidth: 2 },
  primary: { flex: 1 },
  btnText: { fontSize: font.headline - 1, fontWeight: '700' },
});
