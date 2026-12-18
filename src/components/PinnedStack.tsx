import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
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
  onCopy: (prompt: Prompt) => void | Promise<boolean>;
  onLongPress: (prompt: Prompt) => void;
};

// Where each card sits: the top one flat, the two behind it tilted like the cards in the app icon.
const PLACES = [
  { x: 0, y: 0, turn: 0 },
  { x: 8, y: 4, turn: 4 },
  { x: -6, y: 9, turn: -6 },
];

const FLING_DISTANCE = 80;
const FLING_SPEED = 700;
/** How far the top card has to go for the ones behind it to have fully moved up. */
const RISE = 190;
const AWAY = 440;
const nothing = () => {};

/**
 * Pinned prompts as a tilted stack (DESIGN.md, "The shuffle"). Swipe the top card sideways, or tap Shuffle, and it
 * turns away to the back while the ones behind it move up a place. Tap the card to open it.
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

  // Every card in the stack is as tall as the tallest seen so far, so shuffling never moves the list below.
  const [tall, setTall] = useState(0);
  const measure = useCallback((e: LayoutChangeEvent) => {
    const { height } = e.nativeEvent.layout;
    setTall((t) => (height > t + 0.5 ? height : t));
  }, []);
  const size = tall > 0 ? { minHeight: tall } : undefined;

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

  // The Shuffle button makes the same move as a swipe.
  const send = useCallback(() => {
    if (reduced) {
      shuffle();
      return;
    }
    tx.set(
      withTiming(AWAY, { duration: 260, easing: Easing.bezier(0.45, 0, 0.55, 1) }, (finished) => {
        if (finished) scheduleOnRN(shuffle);
      }),
    );
  }, [reduced, shuffle, tx]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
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
              withTiming(dir * AWAY, { duration: 170 }, (finished) => {
                if (finished) scheduleOnRN(shuffle);
              }),
            );
          } else {
            tx.set(withSpring(0, { duration: 350, dampingRatio: 0.75, velocity: e.velocityX }));
          }
        }),
    [many, shuffle, tx],
  );

  // The card turns in depth as it goes: its leading edge swings away from you.
  const topStyle = useAnimatedStyle(() => {
    const x = tx.get();
    if (reduced) return { transform: [{ translateX: x }] };
    return {
      transform: [{ perspective: 900 }, { translateX: x }, { rotateZ: `${x / 34}deg` }, { rotateY: `${Math.max(-32, Math.min(32, x / 8))}deg` }],
    };
  });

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
            onPress={send}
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
              <Behind key={p.id} place={i + 1} tx={tx} reduced={reduced} paper={folder ? paperFor(folder.color) : theme.card} edge={folder ? undefined : theme.border} onLayout={measure}>
                {/* The next card already has its words, so it's ready to read as it comes up. */}
                {i === 0 && <PinnedCard prompt={p} folder={folder} theme={theme} onOpen={nothing} onCopy={nothing} onLongPress={nothing} style={size} />}
              </Behind>
            );
          })
          .reverse()}
        <GestureDetector gesture={pan}>
          <Animated.View style={topStyle}>
            <Animated.View key={top.id} onLayout={measure} entering={reduced ? FadeIn.duration(150) : undefined}>
              <PinnedCard
                prompt={top}
                folder={folderFor(top.folderId)}
                theme={theme}
                onOpen={onOpen}
                onCopy={onCopy}
                onLongPress={onLongPress}
                style={[styles.topShadow, size]}
              />
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      </View>
    </View>
  );
}

/** A card under the top one. As the top card goes, this one moves to the place in front of it. */
function Behind({ place, tx, reduced, paper, edge, onLayout, children }: {
  place: number;
  tx: SharedValue<number>;
  reduced: boolean;
  paper: string;
  edge?: string;
  /** Reports the height the card's words need. */
  onLayout: (e: LayoutChangeEvent) => void;
  children?: ReactNode;
}) {
  const here = PLACES[place];
  const next = PLACES[place - 1];
  const style = useAnimatedStyle(() => {
    if (reduced) return {};
    const t = Math.min(1, Math.abs(tx.get()) / RISE);
    const at = (a: number, b: number) => a + (b - a) * t;
    return { transform: [{ translateX: at(here.x, next.x) }, { translateY: at(here.y, next.y) }, { rotate: `${at(here.turn, next.turn)}deg` }] };
  });
  // At rest only blank paper shows at the edges, so nothing half-hidden peeks out.
  const words = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.abs(tx.get()) / 40) }));
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      entering={FadeIn.duration(160)}
      style={[StyleSheet.absoluteFill, styles.behind, { backgroundColor: paper, borderColor: edge, borderWidth: edge ? StyleSheet.hairlineWidth : 0 }, style]}
    >
      {children ? <Animated.View onLayout={onLayout} style={words}>{children}</Animated.View> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10, paddingHorizontal: 20, paddingBottom: 14 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: fonts.head, fontSize: font.title, fontWeight: '800', letterSpacing: -0.4 },
  shuffle: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32 },
  shuffleText: { fontSize: font.footnote, fontWeight: '600' },
  stack: { marginHorizontal: 4 },
  behind: { borderRadius: 26, overflow: 'hidden' },
  topShadow: { boxShadow: '0 10px 22px -12px rgba(17,20,24,0.5)' },
});
