import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/AppText';
import { PremiumBadge } from '@/components/Premium';
import { useExtraAccess } from '@/components/PremiumGate';
import { Sheet } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { useToast } from '@/components/Toast';
import { nameForAnswers } from '@/lib/blankValues';
import type { AnswerSet } from '@/lib/blankValues';
import { BLANK_OFF, PLACEHOLDER, extractBlanks, extractVariables, fillTemplate, formatBlankDate, parseBlank, quickDates } from '@/lib/templates';
import type { Blank } from '@/lib/templates';
import { font, fonts, paperFor, paperTheme, useTheme } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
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
  /** This prompt's answer sets saved by name (Premium), newest first. */
  sets?: AnswerSet[];
  onSaveSet?: (set: AnswerSet) => void;
  onRemoveSet?: (name: string) => void;
};

// Mounted fresh for each copy, so its state always starts from initialValues. It closes itself (so the
// slide down can play) and tells the parent when it's gone.
//
// One blank at a time (DESIGN.md, "Fill the blanks"): a step bar to jump between them, one control, and a preview
// on the prompt's paper that fills in as you go. The control follows the blank's kind: a field, choices as pills,
// a number with plus and minus, a date with quick picks, or a switch for a line you can leave out.
export function FillTemplateSheet({ prompt, variables, initialValues, verb = 'Copy', actionLabel, onCopy, onClose, sets = [], onSaveSet, onRemoveSet }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const toast = useToast();
  const access = useExtraAccess();
  const { folders } = usePromptStore();
  const [values, setValues] = useState(initialValues);
  const [saved, setSaved] = useState(sets);
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(true);
  const then = useRef<(() => void) | null>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const close = () => setOpen(false);

  const blanks = useMemo(() => {
    const byName = new Map(extractBlanks(prompt.body).map((b) => [b.name, b]));
    return variables.map((v) => byName.get(v) ?? parseBlank(v));
  }, [prompt.body, variables]);
  const blank = blanks[step];
  const name = blank.name;
  const last = step === variables.length - 1;
  const value = values[name] ?? '';
  const filled = fillTemplate(prompt.body, values);
  // Blanks left in the text: a cleared field with a default is still filled in.
  const remaining = extractVariables(filled).length;
  const isFilled = (b: Blank) => b.kind === 'optional' || !!values[b.name]?.trim() || !!b.fallback;
  const set = (v: string) => setValues((prev) => ({ ...prev, [name]: v }));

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
    // Only a typed blank wants the keyboard; choices, numbers, dates and switches are tapped.
    if (blanks[to].kind === 'text') input.current?.focus();
  };
  const copyFilled = () => {
    onCopy(filled, values);
    close();
  };
  // Closes first, then goes, so the sheet never sits over the next screen.
  const closeThen = (fn: () => void) => {
    then.current = fn;
    close();
  };

  const saveAnswers = () => {
    if (access !== 'open') return closeThen(() => router.push('/premium'));
    const setName = nameForAnswers(variables, values, BLANK_OFF);
    const next = { name: setName, values: { ...values } };
    setSaved((list) => [next, ...list.filter((s) => s.name.toLowerCase() !== setName.toLowerCase())]);
    onSaveSet?.(next);
    toast(`Saved these answers as “${setName}”`);
  };
  const useSet = (s: AnswerSet) => setValues((prev) => ({ ...prev, ...s.values }));
  const removeSet = (s: AnswerSet) => {
    setSaved((list) => list.filter((x) => x !== s));
    onRemoveSet?.(s.name);
    toast(`Removed “${s.name}”`);
  };

  const hint =
    blank.kind === 'choice'
      ? 'Pick one, or type your own'
      : blank.kind === 'date'
        ? 'Pick a day, or type one'
        : blank.kind === 'optional'
          ? 'Switch off to leave this line out'
          : blank.fallback
            ? `Left empty, it's ${blank.fallback}`
            : 'Left empty, it stays a blank';

  return (
    <Sheet
      visible={open}
      onClose={close}
      onClosed={() => {
        onClose();
        then.current?.();
      }}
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

        {access !== 'hidden' && (
          <SavedAnswers theme={theme} sets={saved} locked={access === 'locked'} onUse={useSet} onRemove={removeSet} onSave={saveAnswers} />
        )}

        {variables.length > 1 && (
          <View style={styles.steps}>
            {blanks.map((b, i) => (
              <Pressable
                key={b.name}
                onPress={() => go(i)}
                hitSlop={{ top: 14, bottom: 14 }}
                accessibilityRole="button"
                accessibilityLabel={`Blank ${i + 1}: ${b.label}${isFilled(b) ? ', filled' : ''}`}
                accessibilityState={{ selected: i === step }}
                style={[styles.stepBar, { backgroundColor: i === step ? theme.text : isFilled(b) ? theme.accentInk : theme.chip }]}
              />
            ))}
          </View>
        )}

        <View style={styles.labelRow}>
          <Text style={[styles.label, { color: theme.text }]}>{blank.label}</Text>
          <Text style={[styles.hint, { color: theme.textMuted }]} numberOfLines={1}>
            {hint}
          </Text>
        </View>

        {blank.kind === 'choice' ? (
          <Choices key={name} theme={theme} blank={blank} value={value} onChange={set} />
        ) : blank.kind === 'number' ? (
          <NumberPicker key={name} theme={theme} blank={blank} value={value} onChange={set} />
        ) : blank.kind === 'date' ? (
          <DatePicker key={name} theme={theme} value={value} onChange={set} />
        ) : blank.kind === 'optional' ? (
          <OptionalLine key={name} theme={theme} blank={blank} on={value !== BLANK_OFF} onChange={(on) => set(on ? blank.fallback : BLANK_OFF)} />
        ) : (
          <View>
            <TextInput
              key={name}
              ref={input}
              value={value}
              onChangeText={set}
              placeholder={blank.fallback || `Type the ${blank.label.toLowerCase()}`}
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
        )}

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

/** Saved answers (Premium): each set as a pill that fills every blank in one tap, then "Save these". */
function SavedAnswers({ theme, sets, locked, onUse, onRemove, onSave }: {
  theme: Theme;
  sets: AnswerSet[];
  locked: boolean;
  onUse: (s: AnswerSet) => void;
  onRemove: (s: AnswerSet) => void;
  onSave: () => void;
}) {
  return (
    <View style={styles.saved}>
      <Text style={[styles.savedLabel, { color: theme.textMuted }]}>Saved answers</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.savedRow}>
        {sets.map((s) => (
          <Pressable
            key={s.name}
            onPress={() => onUse(s)}
            onLongPress={() => onRemove(s)}
            delayLongPress={400}
            hitSlop={{ top: 6, bottom: 6 }}
            accessibilityRole="button"
            accessibilityLabel={`Use the answers “${s.name}”`}
            accessibilityHint="Long-press to remove them"
            style={({ pressed }) => [styles.pill, { backgroundColor: theme.premiumSoft, borderColor: theme.premium }, pressed && { opacity: 0.75 }]}
          >
            <Ionicons name="bookmark" size={13} color={theme.dark ? theme.premium : theme.premiumInk} />
            <Text style={[styles.pillText, { color: theme.text }]} numberOfLines={1}>
              {s.name}
            </Text>
          </Pressable>
        ))}
        <Pressable
          onPress={onSave}
          hitSlop={{ top: 6, bottom: 6 }}
          accessibilityRole="button"
          accessibilityLabel={locked ? 'Save these answers. Premium. Opens Prompt Heart Premium' : 'Save these answers'}
          style={({ pressed }) => [styles.pill, styles.pillAction, { borderColor: `${theme.textMuted}66` }, pressed && { opacity: 0.75 }]}
        >
          <Ionicons name="add" size={15} color={theme.text} />
          <Text style={[styles.pillText, { color: theme.text }]}>Save these</Text>
          {locked && <PremiumBadge theme={theme} style={styles.mark} />}
        </Pressable>
      </ScrollView>
    </View>
  );
}

/** A choice blank: its options as pills, and "Other" to type your own. */
function Choices({ theme, blank, value, onChange }: { theme: Theme; blank: Blank; value: string; onChange: (v: string) => void }) {
  const chosen = value || blank.fallback;
  const [other, setOther] = useState(!!value && !blank.options.includes(value));
  return (
    <View style={styles.choiceWrap}>
      <View style={styles.choices} accessibilityRole="radiogroup">
        {blank.options.map((o) => {
          const on = !other && chosen === o;
          return (
            <Pressable
              key={o}
              onPress={() => {
                setOther(false);
                onChange(o);
              }}
              hitSlop={{ top: 4, bottom: 4 }}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [styles.choice, { backgroundColor: on ? theme.chipActive : theme.bg, borderColor: on ? theme.chipActive : theme.border }, pressed && { opacity: 0.8 }]}
            >
              <Text style={[styles.choiceText, { color: on ? theme.chipActiveText : theme.text }]}>{o}</Text>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() => {
            setOther(true);
            if (blank.options.includes(value)) onChange('');
          }}
          hitSlop={{ top: 4, bottom: 4 }}
          accessibilityRole="radio"
          accessibilityState={{ selected: other }}
          style={({ pressed }) => [styles.choice, styles.choiceOther, { backgroundColor: other ? theme.chipActive : 'transparent', borderColor: other ? theme.chipActive : `${theme.textMuted}66` }, pressed && { opacity: 0.8 }]}
        >
          <Ionicons name="create-outline" size={15} color={other ? theme.chipActiveText : theme.text} />
          <Text style={[styles.choiceText, { color: other ? theme.chipActiveText : theme.text }]}>Other</Text>
        </Pressable>
      </View>
      {other && (
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={`Type your own ${blank.label.toLowerCase()}`}
          placeholderTextColor={theme.textMuted}
          autoFocus
          style={[styles.input, styles.inputSmall, { color: theme.text, backgroundColor: theme.bg, borderColor: theme.text }]}
        />
      )}
    </View>
  );
}

const JUMPS = [1, 3, 5, 10, 20];

/** A number blank: minus, the number, plus, and a row of quick jumps. */
function NumberPicker({ theme, blank, value, onChange }: { theme: Theme; blank: Blank; value: string; onChange: (v: string) => void }) {
  const current = value.trim() === '' ? blank.fallback : value;
  const n = Number.parseFloat(current);
  const known = Number.isFinite(n);
  const bump = (by: number) => onChange(String(Math.max(0, (known ? n : 0) + by)));
  const jumps = [...new Set([...(blank.fallback && Number.isFinite(Number(blank.fallback)) ? [Number(blank.fallback)] : []), ...JUMPS])].sort((a, b) => a - b).slice(0, 6);
  const round = (icon: 'remove' | 'add', by: number, label: string) => (
    <Tap
      onPress={() => bump(by)}
      disabled={icon === 'remove' && (!known || n <= 0)}
      accessibilityLabel={label}
      scale={0.92}
      style={[styles.round, { backgroundColor: theme.chip, opacity: icon === 'remove' && (!known || n <= 0) ? 0.45 : 1 }]}
    >
      <Ionicons name={icon} size={26} color={theme.text} />
    </Tap>
  );
  return (
    <View style={styles.numberWrap}>
      <View style={[styles.stepper, { backgroundColor: theme.bg, borderColor: theme.text }]}>
        {round('remove', -1, 'One less')}
        <TextInput
          value={value}
          onChangeText={(t) => onChange(t.replace(/[^\d.]/g, ''))}
          placeholder={blank.fallback || '0'}
          placeholderTextColor={theme.textMuted}
          keyboardType="number-pad"
          selectTextOnFocus
          accessibilityLabel={blank.label}
          style={[styles.number, { color: theme.text }]}
        />
        {round('add', 1, 'One more')}
      </View>
      <View style={styles.choices}>
        {jumps.map((j) => {
          const on = known && n === j;
          return (
            <Pressable
              key={j}
              onPress={() => onChange(String(j))}
              hitSlop={{ top: 4, bottom: 4 }}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [styles.choice, styles.jump, { backgroundColor: on ? theme.chipActive : theme.bg, borderColor: on ? theme.chipActive : theme.border }, pressed && { opacity: 0.8 }]}
            >
              <Text style={[styles.choiceText, { color: on ? theme.chipActiveText : theme.text }]}>{j}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** A date blank: quick picks from today, or a day typed in. */
function DatePicker({ theme, value, onChange }: { theme: Theme; value: string; onChange: (v: string) => void }) {
  const picks = useMemo(() => quickDates().map((q) => ({ label: q.label, text: formatBlankDate(q.date) })), []);
  return (
    <View style={styles.choiceWrap}>
      <View style={styles.choices}>
        {picks.map((p) => {
          const on = value === p.text;
          return (
            <Pressable
              key={p.label}
              onPress={() => onChange(p.text)}
              hitSlop={{ top: 4, bottom: 4 }}
              accessibilityRole="button"
              accessibilityLabel={`${p.label}, ${p.text}`}
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [styles.choice, { backgroundColor: on ? theme.chipActive : theme.bg, borderColor: on ? theme.chipActive : theme.border }, pressed && { opacity: 0.8 }]}
            >
              <Ionicons name="calendar-outline" size={14} color={on ? theme.chipActiveText : theme.textMuted} />
              <Text style={[styles.choiceText, { color: on ? theme.chipActiveText : theme.text }]}>{p.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Or type a day, like 3 March"
        placeholderTextColor={theme.textMuted}
        style={[styles.input, styles.inputSmall, { color: theme.text, backgroundColor: theme.bg, borderColor: theme.text }]}
      />
    </View>
  );
}

/** A line that can be left out: its words, and a switch. */
function OptionalLine({ theme, blank, on, onChange }: { theme: Theme; blank: Blank; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <Pressable
      onPress={() => onChange(!on)}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={`${blank.label}: ${blank.fallback}`}
      style={[styles.optional, { backgroundColor: theme.bg, borderColor: on ? theme.text : theme.border }]}
    >
      <Text style={[styles.optionalText, { color: on ? theme.text : theme.textMuted, textDecorationLine: on ? 'none' : 'line-through' }]}>{blank.fallback}</Text>
      <Switch
        value={on}
        onValueChange={onChange}
        trackColor={{ true: theme.accentInk, false: theme.dark ? '#3A3733' : '#CFC9BF' }}
        thumbColor="#ffffff"
        importantForAccessibility="no-hide-descendants"
      />
    </Pressable>
  );
}

/** The prompt with what's chosen so far: answers on a marker stroke, blanks still empty underlined, the current one bold. */
function previewOf(body: string, values: Record<string, string>, current: string, t: ReturnType<typeof paperTheme>) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of body.matchAll(PLACEHOLDER)) {
    const at = m.index ?? 0;
    if (at > last) out.push(body.slice(last, at));
    const blank = parseBlank(m[1], m[2]);
    const typed = values[blank.name];
    last = at + m[0].length;
    if (blank.kind === 'optional' && typed === BLANK_OFF) {
      // A line switched off that stood alone takes its line break with it.
      if ((at === 0 || body[at - 1] === '\n') && body[last] === '\n') last += 1;
      continue;
    }
    const text = (typed && typed !== BLANK_OFF ? typed : '').trim() || blank.fallback.trim();
    out.push(
      <Fragment key={at}>
        {text ? (
          <Text style={{ backgroundColor: t.mark, color: t.markInk, fontWeight: blank.name === current ? '800' : '700' }}>{` ${text} `}</Text>
        ) : (
          <Text style={{ fontWeight: blank.name === current ? '800' : '600', textDecorationLine: 'underline' }}>{blank.label.toLowerCase()}</Text>
        )}
      </Fragment>,
    );
  }
  if (last < body.length) out.push(body.slice(last));
  return out;
}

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
  saved: { gap: 6 },
  savedLabel: { fontSize: font.caption, fontWeight: '700' },
  savedRow: { gap: 8, paddingRight: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 18, borderWidth: 1.5, maxWidth: 220 },
  pillAction: { borderWidth: 1, borderStyle: 'dashed' },
  pillText: { fontSize: font.footnote, fontWeight: '700', flexShrink: 1 },
  mark: { marginLeft: 2 },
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
  inputSmall: { fontSize: font.headline, minHeight: 52, paddingTop: 12, paddingBottom: 12 },
  stroke: { position: 'absolute', left: 18, right: 18, bottom: 8, height: 4, borderRadius: 2, transformOrigin: 'left' },
  choiceWrap: { gap: 10 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 18, paddingVertical: 8, borderRadius: 22, borderWidth: 1.5 },
  choiceOther: { borderStyle: 'dashed', borderWidth: 1 },
  choiceText: { fontSize: font.body, fontWeight: '700' },
  numberWrap: { gap: 10 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 30, borderWidth: 2.5, padding: 6 },
  round: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  number: { flex: 1, minWidth: 0, width: 0, textAlign: 'center', fontFamily: fonts.head, fontSize: font.largeTitle + 4, fontWeight: '800', paddingVertical: 4 },
  jump: { minWidth: 52, justifyContent: 'center', paddingHorizontal: 14 },
  optional: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, borderWidth: 2.5, paddingLeft: 16, paddingRight: 10, paddingVertical: 12 },
  optionalText: { flex: 1, fontSize: font.body, lineHeight: 22, fontWeight: '600' },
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
