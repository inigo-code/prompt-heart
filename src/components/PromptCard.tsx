import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Tap } from '@/components/Tap';
import { Text } from '@/components/AppText';
import { AppBadge } from '@/components/AppBadge';
import { ImageThumb } from '@/components/ImageThumb';
import { MarkedPreview } from '@/components/MarkedPreview';
import type { AiApp } from '@/lib/ai';
import { formatStamp } from '@/lib/format';
import { extractVariables } from '@/lib/templates';
import { font, fonts, paperFor, paperTheme } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import type { Folder, Prompt } from '@/store/types';

type Props = {
  prompt: Prompt;
  folder?: Folder;
  theme: Theme;
  variant: 'list' | 'grid';
  previewLines: number;
  /** Set for prompts in an AI app's category: shows a button that copies and opens that app. */
  launchApp?: AiApp;
  onLaunch?: (prompt: Prompt, app: AiApp) => void;
  /** Multi-select mode: taps select instead of opening, and copy/launch buttons are hidden. */
  selecting?: boolean;
  selected?: boolean;
  onOpen: (prompt: Prompt) => void;
  /** Gives back false when the phone wouldn't copy, so the tick doesn't show. */
  onCopy: (prompt: Prompt) => void | Promise<boolean>;
  onLongPress: (prompt: Prompt) => void;
};

export const PromptCard = memo(function PromptCard({
  prompt,
  folder,
  theme,
  variant,
  previewLines,
  launchApp,
  onLaunch,
  selecting = false,
  selected = false,
  onOpen,
  onCopy,
  onLongPress,
}: Props) {
  const grid = variant === 'grid';
  // A prompt in a folder is a card of that folder's paper, ink on colour by day and by night (DESIGN.md).
  const paper = folder ? paperFor(folder.color) : null;
  const t = paper ? paperTheme(theme, paper) : theme;
  const vars = extractVariables(prompt.body).length;
  const extraImages = prompt.images.length - 1;
  // The Card preview setting is 2, 4 or 6: cards show one, two or three lines of the prompt.
  const lines = Math.ceil(previewLines / 2);
  // A grid card is half as wide: it shows the day without the time, and its line may wrap once instead of
  // cutting the date in half ("28 Nov" stays on one line).
  const stamp = grid ? formatStamp(prompt.updatedAt).split(',')[0].replace(/ /g, '\u00A0') : formatStamp(prompt.updatedAt);
  // A plain prompt copies straight away, so its button confirms with a tick; one with blanks opens its sheet.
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

  const actions = selecting ? (
    <View
      accessibilityLabel={selected ? 'Selected' : 'Not selected'}
      style={[styles.check, { borderColor: selected ? t.primary : t.textMuted, backgroundColor: selected ? t.primary : 'transparent' }]}
    >
      {selected && <Ionicons name="checkmark" size={18} color={t.primaryText} />}
    </View>
  ) : (
    <View style={styles.actions}>
      {launchApp && onLaunch && (
        <Tap scale={0.9} onPress={() => onLaunch(prompt, launchApp)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Copy and open in ${launchApp.label}`}>
          <AppBadge app={launchApp} size={36} />
        </Tap>
      )}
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
            <Ionicons name="checkmark" size={20} color={theme.accentText} />
          </Animated.View>
        ) : (
          <Ionicons name="copy" size={18} color={t.primaryText} />
        )}
      </Tap>
    </View>
  );

  return (
    <Pressable
      onPress={() => onOpen(prompt)}
      onLongPress={() => onLongPress(prompt)}
      delayLongPress={300}
      style={({ pressed }) => [
        styles.card,
        grid && styles.gridCard,
        {
          backgroundColor: paper ?? (selected ? theme.accentSoft : theme.card),
          borderColor: selected ? t.text : theme.border,
          // Colour does the separating; only a plain card at night needs a hairline.
          borderWidth: selected ? 2.5 : paper || !theme.dark ? 0 : StyleSheet.hairlineWidth,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
      ]}
    >
      {grid && prompt.images.length > 0 && (
        <View>
          <ImageThumb id={prompt.images[0]} theme={theme} size={1000} radius={10} style={styles.gridImage} />
          {extraImages > 0 && (
            <View style={[styles.moreBadge, { backgroundColor: theme.overlay }]}>
              <Text style={styles.moreText}>+{extraImages}</Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.row}>
        {!grid && prompt.images.length > 0 && (
          <View>
            <ImageThumb id={prompt.images[0]} theme={theme} size={72} radius={12} />
            {extraImages > 0 && (
              <View style={[styles.moreBadge, { backgroundColor: theme.overlay }]}>
                <Text style={styles.moreText}>+{extraImages}</Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.text}>
          <View style={styles.titleRow}>
            {prompt.pinned && <Ionicons name="pin" size={14} color={t.accentInk} style={styles.pin} />}
            <Text style={[styles.title, { color: t.text }]}>
              {prompt.title || 'Untitled'}
            </Text>
          </View>
          {!!prompt.body && (
            <MarkedPreview body={prompt.body} theme={t} lines={lines} style={[styles.body, { color: t.textMuted }]} />
          )}
          <Text style={[styles.metaText, { color: t.textMuted }]} numberOfLines={grid ? 2 : 1}>
            {[folder?.name, vars > 0 ? `${vars} ${vars === 1 ? 'blank' : 'blanks'}` : null, stamp].filter(Boolean).join('  ·  ')}
          </Text>
        </View>

        {!grid && actions}
      </View>
      {grid && <View style={styles.gridActions}>{actions}</View>}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: 22, paddingVertical: 15, paddingLeft: 18, paddingRight: 14, gap: 8, overflow: 'hidden' },
  gridCard: { flex: 1, maxWidth: '48.5%' },
  gridImage: { width: '100%', height: 128 },
  gridActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 'auto' },
  moreBadge: { position: 'absolute', right: 6, bottom: 6, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  moreText: { color: '#fff', fontSize: font.caption, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  text: { flex: 1, gap: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 5 },
  // Centred on the title's first line (lineHeight 24).
  pin: { marginTop: 5 },
  metaText: { fontSize: font.footnote, fontWeight: '500', marginTop: 2 },
  title: { flex: 1, fontFamily: fonts.head, fontSize: font.headline, lineHeight: 24, fontWeight: '800', letterSpacing: -0.2 },
  body: { fontSize: font.body, lineHeight: 22 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  copyBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  check: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
