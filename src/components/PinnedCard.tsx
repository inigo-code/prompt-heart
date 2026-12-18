import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Text } from '@/components/AppText';
import { MarkedPreview } from '@/components/MarkedPreview';
import { Tap } from '@/components/Tap';
import { extractVariables } from '@/lib/templates';
import { font, fonts, paperFor, paperTheme, visibleOn } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import type { Folder, Prompt } from '@/store/types';

type Props = {
  prompt: Prompt;
  folder?: Folder;
  theme: Theme;
  onOpen: (prompt: Prompt) => void;
  /** Gives back false when the phone wouldn't copy, so the tick doesn't show. */
  onCopy: (prompt: Prompt) => void | Promise<boolean>;
  onLongPress: (prompt: Prompt) => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * The top card of the pinned stack on Home: the prompt on its folder's paper, bigger than a list card, with its own
 * copy button.
 */
export const PinnedCard = memo(function PinnedCard({ prompt, folder, theme, onOpen, onCopy, onLongPress, style }: Props) {
  // No folder, no paper: the plain card colour, like the list.
  const paper = folder ? paperFor(folder.color) : theme.card;
  const t = folder ? paperTheme(theme, paper) : theme;
  const vars = extractVariables(prompt.body).length;
  const [copied, setCopied] = useState(false);
  const tick = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (tick.current) clearTimeout(tick.current);
  }, []);
  const copy = async () => {
    const done = await onCopy(prompt);
    if (vars > 0 || done === false) return;
    setCopied(true);
    if (tick.current) clearTimeout(tick.current);
    tick.current = setTimeout(() => setCopied(false), 1200);
  };
  const meta = [
    vars > 0 ? `${vars} ${vars === 1 ? 'blank' : 'blanks'}` : null,
    prompt.copyCount > 0 ? `Copied ${prompt.copyCount === 1 ? 'once' : `${prompt.copyCount} times`}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      onPress={() => onOpen(prompt)}
      onLongPress={() => onLongPress(prompt)}
      delayLongPress={300}
      style={({ pressed }) => [styles.card, { backgroundColor: paper, borderColor: t.border, borderWidth: folder || !theme.dark ? 0 : StyleSheet.hairlineWidth, transform: [{ scale: pressed ? 0.985 : 1 }] }, style]}
    >
      {folder && (
        <View style={[styles.tag, { backgroundColor: t.card }]}>
          <View style={[styles.dot, { backgroundColor: visibleOn(folder.color, paper) }]} />
          <Text style={[styles.tagText, { color: t.text }]} numberOfLines={1}>
            {folder.name}
          </Text>
        </View>
      )}
      <Text style={[styles.title, { color: t.text }]} numberOfLines={2}>
        {prompt.title || 'Untitled'}
      </Text>
      {!!prompt.body && <MarkedPreview body={prompt.body} theme={t} lines={2} style={[styles.body, { color: t.textMuted }]} />}
      <View style={styles.foot}>
        <Text style={[styles.meta, { color: t.textMuted }]} numberOfLines={1}>
          {meta}
        </Text>
        <Tap
          scale={0.9}
          onPress={copy}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`Copy ${prompt.title || 'prompt'}`}
          style={[styles.copyBtn, { backgroundColor: copied ? theme.accent : t.primary }]}
        >
          {copied ? (
            <Animated.View entering={ZoomIn.duration(140)}>
              <Ionicons name="checkmark" size={22} color={theme.accentText} />
            </Animated.View>
          ) : (
            <Ionicons name="copy" size={19} color={t.primaryText} />
          )}
        </Tap>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: 26, paddingTop: 16, paddingHorizontal: 18, paddingBottom: 14, gap: 8, minHeight: 176 },
  tag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, height: 26, paddingHorizontal: 10, borderRadius: 13, maxWidth: '80%' },
  tagText: { flexShrink: 1, fontSize: font.caption, fontWeight: '700' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  title: { fontFamily: fonts.head, fontSize: font.title, lineHeight: 26, fontWeight: '800', letterSpacing: -0.3 },
  body: { fontSize: font.footnote, lineHeight: 21 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 'auto', paddingTop: 2 },
  meta: { flex: 1, fontSize: font.caption, fontWeight: '600' },
  copyBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
