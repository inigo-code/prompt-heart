import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import type { Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/AppText';
import { Tap } from '@/components/Tap';
import { PatronBadge, PREMIUM_COPY_EN, usePremiumState } from '@/lib/premium';
import { premiumUi } from '@/lib/premiumSetup';
import { paperChoices } from '@/lib/paper';
import { font, fonts, useTheme } from '@/lib/theme';
import { useProfile } from '@/profile/ProfileProvider';
import { useSettings } from '@/settings/SettingsProvider';

const SEAL = require('../../assets/3d/premium.webp');

export type WelcomeKind = 'monthly' | 'yearly' | 'lifetime' | 'supporter' | 'patron' | 'grand_patron' | 'chai';
const KINDS: WelcomeKind[] = ['monthly', 'yearly', 'lifetime', 'supporter', 'patron', 'grand_patron', 'chai'];

/** Where Premium starts: the extras that live on screens of their own. */
const START: { icon: keyof typeof Ionicons.glyphMap; title: string; note: string; href: Href }[] = [
  { icon: 'albums-outline', title: 'Prompt packs', note: 'Power packs for Claude, ChatGPT, Gemini and more', href: '/library' },
  { icon: 'color-palette-outline', title: 'Papers and app icons', note: 'Chalk, Riso and Midnight, and the note on new grounds', href: '/papers' },
  { icon: 'book-outline', title: 'Your prompt book', note: 'Every prompt in a PDF worth keeping', href: '/book' },
  { icon: 'sparkles-outline', title: 'A smart category', note: 'One that fills itself from a rule', href: '/smart' },
];

// The papers that fall: about two seconds of a gentle throw, gravity and a flutter. It plays once.
const PIECES = 28;
const FALL_MS = 2100;
const GRAVITY = 760; // points per second², roughly a leaf of paper with a little air under it

type Piece = { vx: number; vy: number; spin: number; flip: number; w: number; h: number; color: string; delay: number };

function makePieces(colors: string[]): Piece[] {
  return Array.from({ length: PIECES }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return {
      vx: side * (50 + Math.random() * 190),
      vy: -(170 + Math.random() * 260),
      spin: (Math.random() - 0.5) * 720,
      flip: 180 + Math.random() * 540,
      w: 8 + Math.random() * 6,
      h: 12 + Math.random() * 8,
      color: colors[i % colors.length],
      delay: Math.random() * 0.08,
    };
  });
}

function Leaf({ piece, time }: { piece: Piece; time: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const t = Math.max(0, time.get() - piece.delay) * (FALL_MS / 1000);
    const life = time.get();
    return {
      opacity: life <= 0 ? 0 : life > 0.78 ? Math.max(0, 1 - (life - 0.78) / 0.22) : 1,
      transform: [
        { translateX: piece.vx * t },
        { translateY: piece.vy * t + 0.5 * GRAVITY * t * t },
        { perspective: 400 },
        { rotateZ: `${piece.spin * t}deg` },
        { rotateX: `${piece.flip * t}deg` },
      ],
    };
  });
  return <Animated.View pointerEvents="none" style={[styles.leaf, { width: piece.w, height: piece.h, backgroundColor: piece.color }, style]} />;
}

/**
 * Premium's welcome, and the thank-you after a badge or a chai: the gold seal drops in and lands, a ring of light
 * spreads once, and the papers fall. Then what's new to you, and where to start. Opened by the Premium and Support
 * screens when a purchase goes through; nothing else opens it.
 */
export default function WelcomeScreen() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const kind: WelcomeKind = KINDS.includes(params.kind as WelcomeKind) ? (params.kind as WelcomeKind) : 'yearly';
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { settings } = useSettings();
  const profile = useProfile();
  const premium = usePremiumState();
  const { width } = useWindowDimensions();
  const ui = premiumUi(theme);
  const copy = PREMIUM_COPY_EN;
  const [pieces] = useState(() => makePieces([...paperChoices().map((p) => p.color), theme.premium, theme.premium]));

  const drop = useSharedValue(reduced ? 1 : 0);
  const ring = useSharedValue(0);
  const time = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    // The seal falls in on a spring with a little give, and lands; the ring and the papers start as it lands.
    drop.set(withSpring(1, { duration: 650, dampingRatio: 0.62 }));
    ring.set(withDelay(230, withTiming(1, { duration: 760, easing: Easing.bezier(0.23, 1, 0.32, 1) })));
    time.set(withDelay(200, withTiming(1, { duration: FALL_MS, easing: Easing.linear })));
    const landed = setTimeout(() => {
      if (settings.haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }, 230);
    return () => clearTimeout(landed);
    // Once, when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sealStyle = useAnimatedStyle(() => {
    const d = drop.get();
    return {
      opacity: Math.min(1, d * 3),
      transform: [{ translateY: (1 - d) * -320 }, { rotate: `${-4 - (1 - d) * 16}deg` }, { scale: 0.9 + 0.1 * Math.min(1, d) }],
    };
  });
  const ringStyle = useAnimatedStyle(() => {
    const r = ring.get();
    return { opacity: r === 0 ? 0 : 0.8 * (1 - r) * (1 - r), transform: [{ scale: 0.6 + r * 0.9 }] };
  });

  const name = profile.name.trim().split(/\s+/)[0] ?? '';
  const sealSize = Math.min(210, width * 0.52);
  const isPremium = kind === 'monthly' || kind === 'yearly' || kind === 'lifetime' || kind === 'grand_patron';
  const level = kind === 'supporter' || kind === 'patron' || kind === 'grand_patron' ? kind : null;

  const title =
    kind === 'lifetime'
      ? 'Yours for good'
      : kind === 'monthly' || kind === 'yearly'
        ? 'Premium is yours'
        : kind === 'chai'
          ? 'Thank you for the chai'
          : `Thank you, ${copy.levels[kind].name}`;
  const thanks = name ? `Thank you, ${name}. ` : 'Thank you. ';
  const line =
    kind === 'monthly' || kind === 'yearly'
      ? `${thanks}Every extra is open now, and everything that was free stays free.`
      : kind === 'lifetime'
        ? `${thanks}Every extra is open now and stays yours, with nothing to renew.`
        : kind === 'grand_patron'
          ? 'Your gold badge now shows on your profile, and every Premium extra is yours for good.'
          : kind === 'chai'
            ? `${premium.chais > 1 ? `That’s ${copy.chais(premium.chais)} so far. ` : ''}Every one keeps Prompt Heart free of ads and going.`
            : 'Your badge now shows on your profile. Thank you for keeping Prompt Heart going.';
  const small = kind === 'monthly' || kind === 'yearly' ? 'Manage or cancel any time in Settings › Premium.' : null;

  const enter = (i: number) => FadeInDown.delay(reduced ? 0 : 420 + i * 70).duration(380).reduceMotion(ReduceMotion.System);
  const go = (href: Href) => router.replace(href);

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 110 }]} showsVerticalScrollIndicator={false}>
        <View style={[styles.stage, { height: sealSize + 20 }]}>
          <Animated.View pointerEvents="none" style={[styles.ring, { width: sealSize * 1.1, height: sealSize * 1.1, borderRadius: sealSize, borderColor: theme.premium }, ringStyle]} />
          <View pointerEvents="none" style={styles.burst}>
            {!reduced && pieces.map((p, i) => <Leaf key={i} piece={p} time={time} />)}
          </View>
          <Animated.View style={sealStyle}>
            <Image source={SEAL} fadeDuration={0} accessible={false} style={{ width: sealSize, height: sealSize }} />
          </Animated.View>
        </View>

        <Animated.View entering={enter(0)}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
            {title}
          </Text>
        </Animated.View>
        <Animated.View entering={enter(1)} style={styles.center}>
          <Text style={[styles.line, { color: theme.textMuted }]}>{line}</Text>
          {level ? <PatronBadge ui={ui} level={level} style={styles.badge} /> : null}
          {small ? <Text style={[styles.small, { color: theme.textMuted }]}>{small}</Text> : null}
        </Animated.View>

        {isPremium ? (
          <Animated.View entering={enter(2)} style={styles.startWrap}>
            <Text style={[styles.startHead, { color: theme.text }]}>Start here</Text>
            <View style={[styles.group, { backgroundColor: theme.card }]}>
              {START.map((s, i) => (
                <Pressable
                  key={s.title}
                  onPress={() => go(s.href)}
                  accessibilityRole="button"
                  accessibilityLabel={s.title}
                  accessibilityHint={s.note}
                  style={({ pressed }) => [styles.row, i > 0 && { borderTopColor: theme.border, borderTopWidth: StyleSheet.hairlineWidth }, pressed && { backgroundColor: theme.border }]}
                >
                  <View style={[styles.rowIcon, { backgroundColor: theme.premiumSoft }]}>
                    <Ionicons name={s.icon} size={20} color={theme.dark ? theme.premium : theme.premiumInk} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>{s.title}</Text>
                    <Text style={[styles.rowNote, { color: theme.textMuted }]}>{s.note}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
                </Pressable>
              ))}
            </View>
          </Animated.View>
        ) : null}
      </ScrollView>

      <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} style={[styles.close, { top: insets.top + 10 }]}>
        <Ionicons name="close" size={24} color={theme.textMuted} />
      </Pressable>

      <View style={[styles.bar, { paddingBottom: insets.bottom + 14, backgroundColor: theme.bg }]}>
        <Tap onPress={() => router.back()} accessibilityLabel={isPremium ? 'Start using Premium' : 'Done'} style={[styles.done, { backgroundColor: theme.premium }]}>
          <Text style={[styles.doneText, { color: theme.premiumInk }]}>{isPremium ? 'Start using Premium' : 'Done'}</Text>
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 20, alignItems: 'stretch' },
  stage: { alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  ring: { position: 'absolute', borderWidth: 3 },
  burst: { position: 'absolute', left: '50%', top: '42%', width: 0, height: 0 },
  leaf: { position: 'absolute', borderRadius: 2.5 },
  title: { fontFamily: fonts.head, fontSize: font.largeTitle, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8, textAlign: 'center' },
  center: { alignItems: 'center' },
  line: { fontSize: font.body, lineHeight: 23, textAlign: 'center', marginTop: 10, maxWidth: 340 },
  badge: { alignSelf: 'center', marginTop: 16 },
  small: { fontSize: font.footnote, lineHeight: 19, textAlign: 'center', marginTop: 12 },
  startWrap: { marginTop: 30, gap: 10 },
  startHead: { fontFamily: fonts.head, fontSize: font.title, fontWeight: '800' },
  group: { borderRadius: 22, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingHorizontal: 16, paddingVertical: 10 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  rowTitle: { fontSize: font.body, fontWeight: '700' },
  rowNote: { fontSize: font.footnote, lineHeight: 18 },
  close: { position: 'absolute', right: 16, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 12 },
  done: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  doneText: { fontSize: font.body, fontWeight: '800' },
});
