import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import type { EntryAnimationsValues, LayoutAnimation } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/AppText';
import { PinnedCard } from '@/components/PinnedCard';
import { font, fonts, paperFor } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import type { Folder, Prompt } from '@/store/types';

type Props = {
  prompts: Prompt[];
  folderFor: (id: string | null) => Folder | undefined;
  theme: Theme;
  haptics: boolean;
  onOpen: (prompt: Prompt) => void;
  onCopy: (prompt: Prompt) => void;
  onLongPress: (prompt: Prompt) => void;
};

// The cards behind the top one, tilted like the cards in the app icon.
const BEHIND = [
  { transform: [{ translateX: 8 }, { translateY: 4 }, { rotate: '4deg' }] },
  { transform: [{ translateX: -6 }, { translateY: 9 }, { rotate: '-6deg' }] },
];

const FLING_DISTANCE = 80;
const FLING_SPEED = 700;

/** The next card rises from where it sat behind: slightly smaller and tilted, settling with a spring. */
const settle = (): LayoutAnimation => {
  'worklet';
  return {
    initialValues: { transform: [{ scale: 0.95 }, { rotate: '4deg' }] },
    animations: {
      transform: [{ scale: withSpring(1, { duration: 380, dampingRatio: 0.7 }) }, { rotate: withSpring('0deg', { duration: 380, dampingRatio: 0.7 }) }],
    },
  };
};
// Keeps the type checker happy about the worklet's argument, which this animation doesn't need.
const settleIn = settle as unknown as (values: EntryAnimationsValues) => LayoutAnimation;

/**
 * Pinned prompts as a tilted stack (DESIGN.md, "The shuffle"). Swipe the top card sideways, or tap Shuffle, and it
 * goes to the back with a small toss; the next one settles into place. Tap the card to open it.
 */
export function PinnedStack({ prompts, folderFor, theme, haptics, onOpen, onCopy, onLongPress }: Props) {
  const reduced = useReducedMotion();
  const [order, setOrder] = useState<string[]>([]);
  // The order you've shuffled to, with newly pinned prompts on top and unpinned ones gone.
  const ordered = useMemo(() => {
    const byId = new Map(prompts.map((p) => [p.id, p]));
    const kept = order.filter((id) => byId.has(id));
    const fresh = prompts.filter((p) => !kept.includes(p.id)).map((p) => p.id);
    return [...fresh, ...kept].map((id) => byId.get(id) as Prompt);
  }, [order, prompts]);
  const top = ordered[0];
  const many = ordered.length > 1;

  const tx = useSharedValue(0);
  // The new top card starts in place, not where the last one was flung to.
  useLayoutEffect(() => {
    tx.set(0);
  }, [top?.id, tx]);

  const shuffle = useCallback(() => {
    if (ordered.length < 2) return;
    setOrder([...ordered.slice(1).map((p) => p.id), ordered[0].id]);
    if (haptics) Haptics.selectionAsync().catch(() => {});
  }, [ordered, haptics]);

  const pan = Gesture.Pan()
    .enabled(many)
    .activeOffsetX([-14, 14])
    .failOffsetY([-12, 12])
    .onUpdate((e) => {
      tx.set(e.translationX);
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > FLING_DISTANCE || Math.abs(e.velocityX) > FLING_SPEED) {
        const dir = Math.sign(e.translationX || e.velocityX);
        tx.set(
          withTiming(dir * 420, { duration: 170 }, (finished) => {
            if (finished) scheduleOnRN(shuffle);
          }),
        );
      } else {
        tx.set(withSpring(0, { duration: 350, dampingRatio: 0.75, velocity: e.velocityX }));
      }
    });

  const topStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.get() }, { rotate: `${reduced ? 0 : tx.get() / 22}deg` }],
  }));

  if (!top) return null;

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        {/* The count says how many cards sit under the top one, since the stack shows only the top card in full. */}
        <Text
          accessibilityRole="header"
          accessibilityLabel={many ? `Pinned, ${ordered.length} prompts` : 'Pinned'}
          style={[styles.label, { color: theme.text }]}
        >
          Pinned{many && <Text style={{ color: theme.textMuted }}>{`  ${ordered.length}`}</Text>}
        </Text>
        {many && (
          <Pressable
            onPress={shuffle}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Show the next pinned prompt"
            style={({ pressed }) => [styles.shuffle, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Ionicons name="shuffle" size={16} color={theme.textMuted} />
            <Text style={[styles.shuffleText, { color: theme.textMuted }]}>Shuffle</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.stack}>
        {ordered
          .slice(1, 3)
          .map((p, i) => {
            const folder = folderFor(p.folderId);
            return (
              <View
                key={p.id}
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  styles.behind,
                  reduced ? null : BEHIND[i],
                  { backgroundColor: folder ? paperFor(folder.color) : theme.card, borderColor: theme.border, borderWidth: folder ? 0 : StyleSheet.hairlineWidth },
                ]}
              />
            );
          })
          .reverse()}
        <GestureDetector gesture={pan}>
          <Animated.View style={topStyle}>
            <Animated.View key={top.id} entering={reduced ? FadeIn.duration(150) : settleIn}>
              <PinnedCard
                prompt={top}
                folder={folderFor(top.folderId)}
                theme={theme}
                onOpen={onOpen}
                onCopy={onCopy}
                onLongPress={onLongPress}
                style={styles.topShadow}
              />
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10, paddingHorizontal: 20, paddingBottom: 14 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: fonts.head, fontSize: font.title, fontWeight: '800', letterSpacing: -0.4 },
  shuffle: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32 },
  shuffleText: { fontSize: font.footnote, fontWeight: '600' },
  stack: { marginHorizontal: 4 },
  behind: { borderRadius: 26 },
  topShadow: { boxShadow: '0 10px 22px -12px rgba(17,20,24,0.5)' },
});
