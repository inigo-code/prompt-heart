import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet } from '@/components/ActionSheet';
import type { SheetAction } from '@/components/ActionSheet';
import { Text, TextInput } from '@/components/AppText';
import { Tap } from '@/components/Tap';
import { useToast } from '@/components/Toast';
import { cleanRules, daysLabel, fitsRules, hasRules, plainFolders, timesLabel } from '@/lib/smart';
import { font, fonts, paperFor, paperTheme, useTheme } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import { useVisibleFolders } from '@/lib/useAiApps';
import { FOLDER_COLORS, usePromptStore } from '@/store/PromptStore';
import type { SmartRules } from '@/store/types';

type Kind = keyof SmartRules;
type Picking = { title: string; actions: SheetAction[] } | null;

const TIMES = [1, 3, 5, 10, 25];
const DAYS = [7, 30, 90, 365];
const dayWords = (n: number) => (n === 1 ? 'a day' : [7, 30, 365].includes(n) ? `a ${daysLabel(n)}` : `${n} days`);
const lastWords = (n: number) => (n === 1 ? 'day' : [7, 30, 365].includes(n) ? daysLabel(n) : `${n} days`);
const MAX_PREVIEW = 6;

/**
 * Premium: a category that fills itself from rules read as one sentence, with pickers in it (the board's drawing,
 * after Placify). Opened from Categories; `id` edits one already made.
 */
export default function SmartCategoryScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { prompts, allTags, createFolder, updateFolder } = usePromptStore();
  const folders = useVisibleFolders();
  const editing = folders.find((f) => f.id === id && f.rules);
  const fileable = plainFolders(folders);

  const [name, setName] = useState(editing?.name ?? '');
  const [rules, setRules] = useState<SmartRules>(
    editing?.rules ?? (fileable[0] ? { folders: [fileable[0].id], minCopies: 3, copiedWithinDays: 30 } : { minCopies: 3, copiedWithinDays: 30 }),
  );
  const [picking, setPicking] = useState<Picking>(null);

  const set = (patch: Partial<SmartRules>) => setRules((r) => ({ ...r, ...patch }));
  const drop = (kind: Kind) =>
    setRules((r) => {
      const next = { ...r };
      delete next[kind];
      return next;
    });

  const fitting = useMemo(() => prompts.filter((p) => fitsRules(p, rules, undefined, folders)), [prompts, rules, folders]);
  const ready = name.trim().length > 0 && hasRules(rules);

  const save = () => {
    if (!ready) return;
    const clean = cleanRules(rules);
    if (editing) {
      updateFolder(editing.id, { name: name.trim(), rules: clean });
      toast(`Saved “${name.trim()}”`);
    } else {
      createFolder(name, FOLDER_COLORS[folders.length % FOLDER_COLORS.length], { rules: clean });
      toast(`Made “${name.trim()}”. It fills itself from now on.`);
    }
    if (router.canGoBack()) router.back();
  };

  // Each pill opens a short list: the other choices, and a way to take that one out.
  const folderName = (fid: string) => folders.find((f) => f.id === fid)?.name ?? 'Deleted';
  const pickFolder = (at: number | null) => {
    const chosen = rules.folders ?? [];
    const others = fileable.filter((f) => !chosen.includes(f.id) || chosen[at ?? -1] === f.id);
    setPicking({
      title: at === null ? 'Or in' : 'Prompts in',
      actions: [
        ...others.map((f) => ({
          label: f.name,
          icon: 'folder-outline' as const,
          onPress: () => set({ folders: at === null ? [...chosen, f.id] : chosen.map((x, i) => (i === at ? f.id : x)) }),
        })),
        ...(at !== null ? [{ label: 'Take this one out', icon: 'close-circle-outline' as const, destructive: true, onPress: () => set({ folders: chosen.filter((_, i) => i !== at) }) }] : []),
      ],
    });
  };
  const pickTag = (at: number | null) => {
    const chosen = rules.tags ?? [];
    setPicking({
      title: at === null ? 'Or tagged' : 'Tagged',
      actions: [
        ...allTags
          .filter((t) => !chosen.includes(t) || chosen[at ?? -1] === t)
          .map((t) => ({ label: `#${t}`, icon: 'pricetag-outline' as const, onPress: () => set({ tags: at === null ? [...chosen, t] : chosen.map((x, i) => (i === at ? t : x)) }) })),
        ...(at !== null ? [{ label: 'Take this one out', icon: 'close-circle-outline' as const, destructive: true, onPress: () => set({ tags: chosen.filter((_, i) => i !== at) }) }] : []),
      ],
    });
  };
  const pickNumber = (title: string, values: number[], label: (n: number) => string, apply: (n: number) => void) =>
    setPicking({ title, actions: values.map((n) => ({ label: label(n), icon: 'checkmark-outline' as const, onPress: () => apply(n) })) });

  const addRule = () => {
    const options: SheetAction[] = [];
    if (!rules.folders?.length && fileable.length) options.push({ label: 'In a category', icon: 'folder-outline', onPress: () => set({ folders: [fileable[0].id] }) });
    if (!rules.tags?.length && allTags.length) options.push({ label: 'With a tag', icon: 'pricetag-outline', onPress: () => set({ tags: [allTags[0]] }) });
    if (!rules.minCopies) options.push({ label: 'Copied often', icon: 'copy-outline', onPress: () => set({ minCopies: 3 }) });
    if (!rules.copiedWithinDays) options.push({ label: 'Copied lately', icon: 'time-outline', onPress: () => set({ copiedWithinDays: 30, idleDays: undefined }) });
    if (!rules.idleDays) options.push({ label: 'Not copied for a while', icon: 'hourglass-outline', onPress: () => set({ idleDays: 30, copiedWithinDays: undefined }) });
    if (!rules.hasBlanks) options.push({ label: 'Has blanks to fill', icon: 'create-outline', onPress: () => set({ hasBlanks: true }) });
    setPicking({ title: 'Add a rule', actions: options });
  };

  // The sentence, one line per rule. "Prompts" starts whichever line comes first.
  const lines: { kind: Kind; parts: ReactNode[] }[] = [];
  if (rules.folders?.length) {
    const parts: ReactNode[] = ['in'];
    rules.folders.forEach((fid, i) => {
      if (i > 0) parts.push('or');
      parts.push(<Pill key={fid} theme={theme} label={folderName(fid)} onPress={() => pickFolder(i)} />);
    });
    if (fileable.length > rules.folders.length) parts.push(<Pill key="more" theme={theme} label="or…" quiet onPress={() => pickFolder(null)} />);
    lines.push({ kind: 'folders', parts });
  }
  if (rules.tags?.length) {
    const parts: ReactNode[] = ['tagged'];
    rules.tags.forEach((t, i) => {
      if (i > 0) parts.push('or');
      parts.push(<Pill key={t} theme={theme} label={`#${t}`} onPress={() => pickTag(i)} />);
    });
    if (allTags.length > rules.tags.length) parts.push(<Pill key="more" theme={theme} label="or…" quiet onPress={() => pickTag(null)} />);
    lines.push({ kind: 'tags', parts });
  }
  if (rules.minCopies)
    lines.push({
      kind: 'minCopies',
      parts: ['copied', <Pill key="n" theme={theme} label={timesLabel(rules.minCopies)} onPress={() => pickNumber('Copied', TIMES, timesLabel, (n) => set({ minCopies: n }))} />],
    });
  if (rules.copiedWithinDays)
    lines.push({
      kind: 'copiedWithinDays',
      parts: [
        rules.minCopies ? 'in the last' : 'copied in the last',
        <Pill key="d" theme={theme} label={lastWords(rules.copiedWithinDays)} onPress={() => pickNumber('In the last', DAYS, lastWords, (n) => set({ copiedWithinDays: n }))} />,
      ],
    });
  if (rules.idleDays)
    lines.push({
      kind: 'idleDays',
      parts: ['not copied for', <Pill key="d" theme={theme} label={dayWords(rules.idleDays)} onPress={() => pickNumber('Not copied for', DAYS, dayWords, (n) => set({ idleDays: n }))} />],
    });
  if (rules.hasBlanks) lines.push({ kind: 'hasBlanks', parts: ['with blanks to fill'] });

  return (
    <>
      <Stack.Screen options={{ title: editing ? 'Smart category' : 'New smart category' }} />
      <ScrollView
        style={{ backgroundColor: theme.bg }}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 110 }]}
        keyboardShouldPersistTaps="handled"
      >
        <TextInput
          value={name}
          onChangeText={setName}
          autoFocus={!editing}
          maxLength={40}
          placeholder="Weekly favourites"
          placeholderTextColor={theme.textMuted}
          accessibilityLabel="The category's name"
          style={[styles.name, { color: theme.text, borderColor: theme.text }]}
        />

        <View style={styles.sentence}>
          {lines.map((line, i) => (
            <View key={line.kind} style={styles.line}>
              {[i === 0 ? `Prompts ${line.parts[0] as string}` : line.parts[0], ...line.parts.slice(1)].map((part, j) =>
                typeof part === 'string' ? (
                  <Text key={j} style={[styles.word, { color: theme.text }]}>
                    {part}
                  </Text>
                ) : (
                  part
                ),
              )}
              <Pressable
                onPress={() => drop(line.kind)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Take this rule out"
                style={({ pressed }) => [styles.remove, pressed && { backgroundColor: theme.chip }]}
              >
                <Ionicons name="close" size={16} color={theme.textMuted} />
              </Pressable>
            </View>
          ))}
          {lines.length === 0 && <Text style={[styles.word, { color: theme.textMuted }]}>Add a rule, and the category fills itself.</Text>}
          <Pressable
            onPress={addRule}
            accessibilityRole="button"
            style={({ pressed }) => [styles.add, { borderColor: `${theme.textMuted}66` }, pressed && { backgroundColor: theme.chip }]}
          >
            <Ionicons name="add" size={18} color={theme.text} />
            <Text style={[styles.addText, { color: theme.text }]}>Add a rule</Text>
          </Pressable>
        </View>

        <View style={styles.nowRow}>
          <Text style={[styles.now, { color: theme.text }]}>
            {fitting.length === 1 ? '1 prompt now' : `${fitting.length} prompts now`}
          </Text>
          <Text style={[styles.by, { color: theme.textMuted }]}>Updates by itself</Text>
        </View>
        {fitting.slice(0, MAX_PREVIEW).map((p) => {
          const folder = folders.find((f) => f.id === p.folderId);
          const paper = folder ? paperFor(folder.color) : null;
          const t = paper ? paperTheme(theme, paper) : theme;
          return (
            <View key={p.id} style={[styles.card, { backgroundColor: paper ?? theme.card, borderWidth: paper || !theme.dark ? 0 : StyleSheet.hairlineWidth, borderColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: t.text }]} numberOfLines={2}>
                {p.title || 'Untitled'}
              </Text>
              <Text style={[styles.cardMeta, { color: t.textMuted }]}>
                {p.copyCount === 0 ? 'Not copied yet' : p.copyCount === 1 ? 'Copied once' : `Copied ${p.copyCount} times`}
              </Text>
            </View>
          );
        })}
        {fitting.length > MAX_PREVIEW && (
          <Text style={[styles.more, { color: theme.textMuted }]}>And {fitting.length - MAX_PREVIEW} more</Text>
        )}
      </ScrollView>

      <View style={[styles.bar, { backgroundColor: theme.bg, paddingBottom: insets.bottom + 12 }]}>
        <Tap
          onPress={save}
          disabled={!ready}
          accessibilityLabel={editing ? 'Save the category' : 'Make the category'}
          style={[styles.save, { backgroundColor: ready ? theme.primary : theme.chip }]}
        >
          <Text style={[styles.saveText, { color: ready ? theme.primaryText : theme.textMuted }]}>
            {ready ? (editing ? 'Save category' : 'Make category') : name.trim() ? 'Add a rule first' : 'Give it a name first'}
          </Text>
        </Tap>
      </View>

      <ActionSheet visible={picking !== null} title={picking?.title} actions={picking?.actions ?? []} onClose={() => setPicking(null)} />
    </>
  );
}

/** A picker inside the sentence: the value on a soft pill with a small up-down mark. */
function Pill({ theme, label, quiet, onPress }: { theme: Theme; label: string; quiet?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={quiet ? 'Add another' : `${label}. Change it`}
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => [
        styles.pill,
        quiet ? { borderWidth: 1.5, borderStyle: 'dashed', borderColor: `${theme.textMuted}88` } : { backgroundColor: theme.card },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}
    >
      <Text style={[styles.pillText, { color: quiet ? theme.textMuted : theme.text }]} numberOfLines={1}>
        {label}
      </Text>
      {!quiet && <Ionicons name="chevron-expand" size={14} color={theme.textMuted} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  name: { fontFamily: fonts.head, fontSize: font.title, fontWeight: '800', borderWidth: 2, borderRadius: 18, paddingHorizontal: 16, minHeight: 60 },
  sentence: { gap: 12, paddingVertical: 8 },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  word: { fontSize: font.headline, lineHeight: 24 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 38, borderRadius: 19, paddingHorizontal: 14, maxWidth: 220 },
  pillText: { fontSize: font.body, fontWeight: '700', flexShrink: 1 },
  remove: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 42, borderRadius: 21, borderWidth: 1.5, paddingHorizontal: 16 },
  addText: { fontSize: font.body, fontWeight: '700' },
  nowRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8 },
  now: { fontSize: font.body, fontWeight: '800' },
  by: { fontSize: font.footnote },
  card: { borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, gap: 2 },
  cardTitle: { fontSize: font.body, fontWeight: '800' },
  cardMeta: { fontSize: font.footnote },
  more: { textAlign: 'center', fontSize: font.footnote, paddingTop: 4 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12 },
  save: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontSize: font.body, fontWeight: '800' },
});
