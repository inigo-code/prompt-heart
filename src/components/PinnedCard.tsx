import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Text } from '@/components/AppText';
import { Tap } from '@/components/Tap';
import { previewText } from '@/lib/format';
import { extractVariables } from '@/lib/templates';
import { font, visibleOn } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import type { Folder, Prompt } from '@/store/types';

type Props = {
  prompt: Prompt;
  folder?: Folder;
  theme: Theme;
  onOpen: (prompt: Prompt) => void;
  onCopy: (prompt: Prompt) => void;
  onLongPress: (prompt: Prompt) => void;
  /** The only pinned prompt: the card spans the screen instead of leaving a gap beside it. */
  wide?: boolean;
};

export const PINNED_CARD_WIDTH = 240;

/**
 * A pinned prompt on the home shelf: a bigger, warmer card than the list's, so the few prompts used every day
 * sit apart from the rest, the way pinned notes do in the big notes apps.
 */
export const PinnedCard = memo(function PinnedCard({ prompt, folder, theme, onOpen, onCopy, onLongPress, wide = false }: Props) {
  const vars = extractVariables(prompt.body).length;
  const [copied, setCopied] = useState(false);
  const tick = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (tick.current) clearTimeout(tick.current);
  }, []);
  const copy = () => {
    onCopy(prompt);
    if (vars > 0) return;
    setCopied(true);
    if (tick.current) clearTimeout(tick.current);
    tick.current = setTimeout(() => setCopied(false), 1200);
  };

  return (
    <Pressable
      onPress={() => onOpen(prompt)}
      onLongPress={() => onLongPress(prompt)}
      delayLongPress={300}
      style={({ pressed }) => [
        styles.card,
        wide && styles.wide,
        { backgroundColor: theme.accentSoft, borderColor: theme.border, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}
    >
      {folder && (
        <View style={styles.top}>
          <View style={[styles.dot, { backgroundColor: visibleOn(folder.color, theme.accentSoft) }]} />
          <Text style={[styles.kicker, { color: theme.accentInk }]} numberOfLines={1}>
            {folder.name}
          </Text>
        </View>
      )}
      <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
        {prompt.title || 'Untitled'}
      </Text>
      {!!prompt.body && (
        <Text style={[styles.body, { color: theme.textMuted }]} numberOfLines={2}>
          {previewText(prompt.body)}
        </Text>
      )}
      <View style={styles.foot}>
        <Text style={[styles.meta, { color: theme.textMuted }]} numberOfLines={1}>
          {vars > 0 ? `${vars} ${vars === 1 ? 'blank' : 'blanks'}` : prompt.copyCount > 0 ? `Copied ${prompt.copyCount === 1 ? 'once' : `${prompt.copyCount} times`}` : ''}
        </Text>
        <Tap
          scale={0.9}
          onPress={copy}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`Copy ${prompt.title || 'prompt'}`}
          style={[styles.copyBtn, { backgroundColor: copied ? theme.accent : theme.card }]}
        >
          {copied ? (
            <Animated.View entering={ZoomIn.duration(140)}>
              <Ionicons name="checkmark" size={20} color={theme.accentText} />
            </Animated.View>
          ) : (
            <Ionicons name="copy-outline" size={18} color={theme.text} />
          )}
        </Tap>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    width: PINNED_CARD_WIDTH,
    minHeight: 168,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingTop: 14,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 6,
  },
  wide: { width: 'auto', minHeight: 0 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kicker: { flexShrink: 1, fontSize: font.caption, fontWeight: '700' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  title: { fontSize: font.headline, lineHeight: 23, fontWeight: '800', letterSpacing: -0.3 },
  body: { fontSize: font.footnote, lineHeight: 20 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 'auto', paddingTop: 4 },
  meta: { flex: 1, fontSize: font.caption, fontWeight: '600' },
  copyBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
