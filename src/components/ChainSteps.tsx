import Ionicons from '@expo/vector-icons/Ionicons';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/AppText';
import { PromptText } from '@/components/PromptText';
import { stepSummary } from '@/lib/chain';
import type { ChainRun } from '@/lib/chainRun';
import { timeAgo } from '@/lib/format';
import { font, fonts } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import type { ChainStep } from '@/store/types';

const DOT = 40;

/**
 * A chain read as steps down a line (the board's drawing, after ReciMe and Garmin): copied ones ticked, the open one
 * in full with its note, the rest by name. Tapping a step opens it.
 */
export const ChainSteps = memo(function ChainSteps({ steps, run, theme, onOpen }: { steps: ChainStep[]; run: ChainRun; theme: Theme; onOpen: (index: number) => void }) {
  return (
    <View style={styles.list}>
      {steps.map((step, i) => {
        const open = i === run.current;
        const copied = run.copiedAt[i] ?? null;
        const last = i === steps.length - 1;
        return (
          <View key={i} style={styles.item}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  copied !== null || open ? { backgroundColor: theme.text } : { borderWidth: 2, borderColor: `${theme.textMuted}99` },
                ]}
              >
                {copied !== null && !open ? (
                  <Ionicons name="checkmark" size={20} color={theme.bg} />
                ) : (
                  <Text style={[styles.dotText, { color: copied !== null || open ? theme.bg : theme.text }]}>{i + 1}</Text>
                )}
              </View>
              {!last && <View style={[styles.line, { backgroundColor: `${theme.textMuted}55` }]} />}
            </View>
            {open ? (
              <View style={[styles.open, { backgroundColor: theme.card }]} accessibilityLabel={`Step ${i + 1} of ${steps.length}, open: ${step.title}`}>
                <Text style={[styles.title, { color: theme.text }]}>{step.title || `Step ${i + 1}`}</Text>
                {step.body.trim() ? <PromptText body={step.body} theme={theme} compact /> : null}
                {!!step.note?.trim() && (
                  <View style={styles.note}>
                    <Ionicons name="bulb-outline" size={16} color={theme.text} />
                    <Text style={[styles.noteText, { color: theme.text }]}>{step.note.trim()}</Text>
                  </View>
                )}
                {copied !== null && <Text style={[styles.sub, { color: theme.textMuted }]}>Copied {timeAgo(copied)}</Text>}
              </View>
            ) : (
              <Pressable
                onPress={() => onOpen(i)}
                accessibilityRole="button"
                accessibilityLabel={`Step ${i + 1}: ${step.title}. Open it`}
                style={({ pressed }) => [styles.closed, pressed && { opacity: 0.6 }]}
              >
                <Text style={[styles.title, { color: theme.text }]}>{step.title || `Step ${i + 1}`}</Text>
                <Text style={[styles.sub, { color: theme.textMuted }]} numberOfLines={1}>
                  {copied !== null ? `Copied ${timeAgo(copied)}` : stepSummary(step)}
                </Text>
              </Pressable>
            )}
          </View>
        );
      })}
    </View>
  );
});

/** "Chain, 4 steps": the small label over a chain's title. */
export function ChainLabel({ count, theme }: { count: number; theme: Theme }) {
  return (
    <View style={[styles.label, { backgroundColor: theme.card }]}>
      <Ionicons name="git-commit-outline" size={15} color={theme.text} />
      <Text style={[styles.labelText, { color: theme.text }]}>Chain, {count} steps</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: 6 },
  item: { flexDirection: 'row', gap: 14 },
  rail: { width: DOT, alignItems: 'center' },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, alignItems: 'center', justifyContent: 'center' },
  dotText: { fontFamily: fonts.head, fontSize: font.body, fontWeight: '800' },
  line: { width: 2, flex: 1, minHeight: 14, marginVertical: 4, borderRadius: 1 },
  closed: { flex: 1, paddingTop: 6, paddingBottom: 22, gap: 2 },
  open: { flex: 1, borderRadius: 22, padding: 16, gap: 8, marginBottom: 16 },
  title: { fontFamily: fonts.head, fontSize: font.headline, fontWeight: '800', letterSpacing: -0.2 },
  sub: { fontSize: font.footnote },
  note: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 4 },
  noteText: { flex: 1, fontSize: font.footnote, fontWeight: '700' },
  label: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 30, paddingHorizontal: 12, borderRadius: 15 },
  labelText: { fontSize: font.footnote, fontWeight: '700' },
});
