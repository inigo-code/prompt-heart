import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet } from '@/components/ActionSheet';
import { Text, TextInput } from '@/components/AppText';
import { Segmented } from '@/components/SettingsUI';
import { Tap } from '@/components/Tap';
import { useToast } from '@/components/Toast';
import { describeChange, diffWords, putBack, summarize } from '@/lib/diff';
import { formatStamp } from '@/lib/format';
import { font, fonts, paperFor, paperTheme, useTheme } from '@/lib/theme';
import { useHistory } from '@/store/HistoryProvider';
import type { Version } from '@/store/HistoryProvider';
import { usePromptStore } from '@/store/PromptStore';

type Side = { at: number | 'now'; title: string; body: string; label: string; name?: string };
type View3 = 'changes' | 'before' | 'now';

/**
 * Premium: two versions of a prompt side by side, as one text with what came in on a marker stroke and what went
 * struck through. Pick any two; with the current text as the newer one, a single change can be put back.
 */
export default function CompareScreen() {
  const { id, from, to } = useLocalSearchParams<{ id: string; from?: string; to?: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { getPrompt, updatePrompt, folders } = usePromptStore();
  const history = useHistory();
  const prompt = getPrompt(id);
  // The text sits on its category's paper, as the prompt's own card does (DESIGN.md).
  const folder = folders.find((f) => f.id === prompt?.folderId && !f.deletedAt);
  const paper = folder ? paperFor(folder.color) : null;
  const t = paper ? paperTheme(theme, paper) : theme;
  const versions = history.versionsFor(id);

  const now: Side = { at: 'now', title: prompt?.title ?? '', body: prompt?.body ?? '', label: 'Now' };
  const sides: Side[] = [now, ...versions.map((v: Version) => ({ at: v.at, title: v.title, body: v.body, label: v.name || formatStamp(v.at), name: v.name }))];
  const find = (key: string | undefined, fallback: Side) => sides.find((s) => String(s.at) === key) ?? fallback;
  const [olderKey, setOlderKey] = useState(from ?? String(versions[0]?.at ?? 'now'));
  const [newerKey, setNewerKey] = useState(to ?? 'now');
  const older = find(olderKey, sides[1] ?? now);
  const newer = find(newerKey, now);
  const [view, setView] = useState<View3>('changes');
  const [picking, setPicking] = useState<'older' | 'newer' | null>(null);
  const [naming, setNaming] = useState<string | null>(null);

  // Worked out on each draw: this screen only redraws when a picker or tab changes, and the diff is quick.
  const diff = diffWords(older.body, newer.body);
  const titleChanged = older.title !== newer.title;
  const editable = newer.at === 'now' && older.at !== 'now';

  const putBackOne = (index: number) => {
    history.snapshot(id);
    updatePrompt(id, { body: putBack(diff, index) });
    toast('Put that change back', { label: 'Undo', onPress: () => history.restore(id, { at: Date.now(), title: newer.title, body: newer.body }) });
  };
  const restoreOlder = () => {
    if (older.at === 'now') return;
    history.restore(id, { at: older.at, title: older.title, body: older.body });
    toast(`Restored ${older.name ? `“${older.name}”` : `the version from ${formatStamp(older.at)}`}`);
    if (router.canGoBack()) router.back();
  };
  const saveName = () => {
    if (older.at === 'now' || naming === null) return;
    history.rename(id, older.at, naming);
    toast(naming.trim() ? `Named it “${naming.trim()}”` : 'Took the name away');
    setNaming(null);
  };

  if (!prompt) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.bg }]}>
        <Text style={{ color: theme.textMuted }}>This prompt no longer exists.</Text>
      </View>
    );
  }

  const pickerFor = picking === 'older' ? sides.filter((s) => s.at !== newer.at) : sides.filter((s) => s.at !== older.at);

  return (
    <>
      <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 120 }]}>
        <View style={styles.pickers}>
          <Picker theme={theme} caption="Before" side={older} onPress={() => setPicking('older')} />
          <Ionicons name="arrow-forward" size={18} color={theme.textMuted} />
          <Picker theme={theme} caption="Now" side={newer} onPress={() => setPicking('newer')} />
        </View>

        <Segmented
          theme={theme}
          value={view}
          onChange={setView}
          options={[
            { value: 'changes', label: 'Changes' },
            { value: 'before', label: 'Before' },
            { value: 'now', label: 'Now' },
          ]}
        />

        <View style={[styles.card, { backgroundColor: paper ?? theme.card, borderWidth: paper || !theme.dark ? 0 : StyleSheet.hairlineWidth, borderColor: theme.border }]}>
          <Text style={[styles.title, { color: t.text }]} numberOfLines={2}>
            {newer.title || 'Untitled'}
          </Text>
          {titleChanged && view === 'changes' && (
            <Text style={[styles.titleLine, { color: t.textMuted }]}>
              Was called <Text style={[styles.removed, { color: t.textMuted }]}>{older.title || 'Untitled'}</Text>
            </Text>
          )}
          <Text selectable style={[styles.body, { color: t.text }]}>
            {view === 'before'
              ? older.body
              : view === 'now'
                ? newer.body
                : diff.parts.map((p, i) =>
                    p.kind === 'same' ? (
                      p.text
                    ) : p.kind === 'added' ? (
                      <Text key={i} style={[styles.added, { backgroundColor: t.mark, color: t.markInk }]}>
                        {p.text}
                      </Text>
                    ) : (
                      <Text key={i} style={[styles.removed, { color: t.textMuted }]}>
                        {p.text}
                      </Text>
                    ),
                  )}
          </Text>
        </View>

        <View style={styles.summary}>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryText, { color: theme.text }]}>{changeCount(diff.changes.length)}</Text>
            <Text style={[styles.counts, { color: theme.textMuted }]}>{summarize(diff).split(' · ')[1] ?? ''}</Text>
          </View>
          {diff.changes.map((c) => (
            <View key={c.index} style={[styles.change, { backgroundColor: theme.card, borderWidth: theme.dark ? StyleSheet.hairlineWidth : 0, borderColor: theme.border }]}>
              <Text style={[styles.changeText, { color: theme.text }]} numberOfLines={3}>
                {describeChange(c)}
              </Text>
              {editable && (
                <Pressable
                  onPress={() => putBackOne(c.index)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Put back: ${describeChange(c)}`}
                  style={({ pressed }) => [styles.round, { backgroundColor: theme.chip }, pressed && { transform: [{ scale: 0.94 }] }]}
                >
                  <Ionicons name="arrow-undo-outline" size={17} color={theme.text} />
                </Pressable>
              )}
            </View>
          ))}
        </View>

        {naming !== null && older.at !== 'now' && (
          <View style={[styles.naming, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.label, { color: theme.text }]}>A name for the version from {formatStamp(older.at)}</Text>
            <TextInput
              value={naming}
              onChangeText={setNaming}
              autoFocus
              maxLength={60}
              placeholder="Like “Before the client call”"
              placeholderTextColor={theme.textMuted}
              onSubmitEditing={saveName}
              returnKeyType="done"
              style={[styles.input, { color: theme.text, backgroundColor: theme.bg, borderColor: theme.border }]}
            />
            <View style={styles.row}>
              <Tap onPress={() => setNaming(null)} style={[styles.btn, styles.ghost, { borderColor: theme.border }]} accessibilityLabel="Cancel">
                <Text style={[styles.btnText, { color: theme.text }]}>Cancel</Text>
              </Tap>
              <Tap onPress={saveName} style={[styles.btn, styles.flex, { backgroundColor: theme.primary }]} accessibilityLabel="Save the name">
                <Text style={[styles.btnText, { color: theme.primaryText }]}>Save name</Text>
              </Tap>
            </View>
          </View>
        )}
      </ScrollView>

      {older.at !== 'now' && naming === null && (
        <View style={[styles.bar, { backgroundColor: theme.bg, paddingBottom: insets.bottom + 12, borderColor: theme.border }]}>
          <Tap onPress={() => setNaming(older.name ?? '')} style={[styles.btn, styles.ghost, { borderColor: theme.border }]} accessibilityLabel="Give the earlier version a name">
            <Ionicons name="bookmark-outline" size={17} color={theme.text} />
            <Text style={[styles.btnText, { color: theme.text }]}>{older.name ? 'Rename' : 'Name it'}</Text>
          </Tap>
          <Tap onPress={restoreOlder} style={[styles.btn, styles.flex, { backgroundColor: theme.primary }]} accessibilityLabel="Restore the earlier version">
            <Ionicons name="arrow-undo-outline" size={17} color={theme.primaryText} />
            <Text style={[styles.btnText, { color: theme.primaryText }]}>Restore before</Text>
          </Tap>
        </View>
      )}

      <ActionSheet
        visible={picking !== null}
        title={picking === 'older' ? 'Compare from' : 'Compare with'}
        onClose={() => setPicking(null)}
        actions={pickerFor.map((s) => ({
          label: s.at === 'now' ? 'Now, the current text' : s.name ? `${s.name} · ${formatStamp(s.at)}` : formatStamp(s.at),
          icon: s.name ? 'bookmark' : s.at === 'now' ? 'create-outline' : 'time-outline',
          onPress: () => (picking === 'older' ? setOlderKey(String(s.at)) : setNewerKey(String(s.at))),
        }))}
      />
    </>
  );
}

const changeCount = (n: number) => (n ? `${n} ${n === 1 ? 'change' : 'changes'}` : 'No changes');

function Picker({ theme, caption, side, onPress }: { theme: ReturnType<typeof useTheme>; caption: string; side: Side; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${caption}: ${side.label}. Choose another version`}
      style={({ pressed }) => [styles.picker, pressed && { opacity: 0.6 }]}
    >
      <Text style={[styles.pickerCaption, { color: theme.textMuted }]}>{caption}</Text>
      <View style={styles.pickerRow}>
        <Text style={[styles.pickerText, { color: theme.text }]} numberOfLines={1}>
          {side.at === 'now' ? 'Now' : side.label}
        </Text>
        <Ionicons name="chevron-down" size={14} color={theme.textMuted} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 14 },
  title: { fontFamily: fonts.head, fontSize: font.title, lineHeight: 28, fontWeight: '800', letterSpacing: -0.3 },
  pickers: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  picker: { flex: 1, paddingVertical: 6, gap: 2, minHeight: 48, justifyContent: 'center' },
  pickerCaption: { fontSize: font.caption, fontWeight: '600' },
  pickerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pickerText: { flexShrink: 1, fontSize: font.body, fontWeight: '800' },
  card: { borderRadius: 22, padding: 18, gap: 10 },
  titleLine: { fontSize: font.footnote, fontWeight: '600' },
  body: { fontSize: font.body, lineHeight: 26 },
  added: { fontWeight: '700' },
  removed: { textDecorationLine: 'line-through' },
  summary: { gap: 8 },
  summaryRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 },
  summaryText: { fontSize: font.body, fontWeight: '800' },
  counts: { fontSize: font.footnote, fontWeight: '600' },
  change: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingLeft: 16, paddingRight: 10, paddingVertical: 8, borderRadius: 18 },
  changeText: { flex: 1, fontSize: font.footnote, fontWeight: '600', lineHeight: 20 },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  naming: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 10 },
  label: { fontSize: font.body, fontWeight: '700' },
  input: { fontSize: font.body, fontWeight: '600', minHeight: 50, borderRadius: 16, borderWidth: 1.5, paddingHorizontal: 14 },
  row: { flexDirection: 'row', gap: 10 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  btn: { flexDirection: 'row', gap: 8, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  ghost: { borderWidth: 2 },
  flex: { flex: 1 },
  btnText: { fontSize: font.body, fontWeight: '700' },
});
