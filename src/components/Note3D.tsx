import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useOpeningGone } from '@/components/SplashOverlay';
import { useSettings } from '@/settings/SettingsProvider';

const STILL = require('../../assets/3d/note.webp');
// The same note photographed from 17 sides, four degrees apart, five to a row.
const TURNS = require('../../assets/3d/note-turn.webp');
const FIRST = -44;
const STEP = 4;
const COUNT = 17;
const COLUMNS = 5;
const ROWS = 4;
const REST = -12;
const ASPECT = 338 / 360;

const BACK = { duration: 700, dampingRatio: 0.5 };
const tick = () => void Haptics.selectionAsync().catch(() => {});

/**
 * The companion as a solid object (DESIGN.md, "The companion"). It swings round to face you when it appears, turns
 * under a finger, and swings back. The picture holds a margin for the shadow: the note is about 0.73 of `height`.
 */
export function Note3D({ height = 230, style }: { height?: number; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const size = { width: Math.round(height * ASPECT), height };
  if (reduced) {
    return (
      <Animated.View entering={FadeIn.duration(180)} style={style}>
        <Image source={STILL} fadeDuration={0} style={size} accessible={false} accessibilityIgnoresInvertColors />
      </Animated.View>
    );
  }
  return <Turning width={size.width} height={size.height} style={style} />;
}

function Turning({ width, height, style }: { width: number; height: number; style?: StyleProp<ViewStyle> }) {
  const { settings } = useSettings();
  const haptics = settings.haptics && Platform.OS !== 'web';
  const size = { width, height };
  const angle = useSharedValue(FIRST);
  const pitch = useSharedValue(0);
  const from = useSharedValue(REST);
  const shown = useSharedValue(0);
  // It waits for its pictures, so it never turns before there's something to see.
  const [loaded, setLoaded] = useState(false);
  // And for the opening to lift: on a cold start it would otherwise swing round unseen, under the splash.
  const inView = useOpeningGone();

  useEffect(() => {
    if (!loaded || !inView) return;
    shown.set(withTiming(1, { duration: 160 }));
    angle.set(withSpring(REST, { duration: 1000, dampingRatio: 0.5 }));
  }, [loaded, inView, shown, angle]);

  const gesture = useMemo(() => {
    const pan = Gesture.Pan()
      .activeOffsetX([-8, 8])
      .failOffsetY([-14, 14])
      .onStart(() => {
        from.set(angle.get());
      })
      .onUpdate((e) => {
        const to = from.get() + e.translationX * 0.28;
        // It gets heavier past the last view instead of stopping dead.
        const low = FIRST + 4;
        const high = FIRST + (COUNT - 1) * STEP - 4;
        angle.set(to < low ? low + (to - low) * 0.25 : to > high ? high + (to - high) * 0.25 : to);
        pitch.set(Math.max(-10, Math.min(10, -e.translationY * 0.08)));
      })
      .onEnd((e) => {
        angle.set(withSpring(REST, { ...BACK, velocity: e.velocityX * 0.28 }));
        pitch.set(withSpring(0, BACK));
      });
    const tap = Gesture.Tap().onEnd(() => {
      if (haptics) scheduleOnRN(tick);
      angle.set(withSequence(withTiming(14, { duration: 170, easing: Easing.bezier(0.23, 1, 0.32, 1) }), withSpring(REST, BACK)));
    });
    return Gesture.Race(pan, tap);
  }, [angle, pitch, from, haptics]);

  const tilt = useAnimatedStyle(() => {
    const a = angle.get();
    const i = Math.max(0, Math.min(COUNT - 1, Math.round((a - FIRST) / STEP)));
    // Between two pictures the nearer one is turned the last degree or two, so it moves smoothly and not in steps.
    return {
      opacity: shown.get(),
      transform: [{ perspective: 900 }, { rotateX: `${pitch.get()}deg` }, { rotateY: `${a - (FIRST + i * STEP)}deg` }],
    };
  });
  const sheet = useAnimatedStyle(() => {
    const i = Math.max(0, Math.min(COUNT - 1, Math.round((angle.get() - FIRST) / STEP)));
    return { transform: [{ translateX: -(i % COLUMNS) * width }, { translateY: -Math.floor(i / COLUMNS) * height }] };
  });
  // At rest the full-size picture takes over.
  const still = useAnimatedStyle(() => ({ opacity: Math.abs(angle.get() - REST) < 0.4 ? 1 : 0 }));
  const turning = useAnimatedStyle(() => ({ opacity: Math.abs(angle.get() - REST) < 0.4 ? 0 : 1 }));

  return (
    <GestureDetector gesture={gesture}>
      <View style={[size, style]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Animated.View style={[size, tilt]}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.window, turning]}>
            <Animated.Image
              source={TURNS}
              // Android fades in pictures that came with an update, which would hide the first half of the swing.
              fadeDuration={0}
              onLoad={() => setLoaded(true)}
              onError={() => setLoaded(true)}
              resizeMode="stretch"
              accessibilityIgnoresInvertColors
              style={[{ width: width * COLUMNS, height: height * ROWS }, sheet]}
            />
          </Animated.View>
          <Animated.Image source={STILL} fadeDuration={0} accessibilityIgnoresInvertColors style={[styles.still, size, still]} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  window: { overflow: 'hidden' },
  still: { position: 'absolute', left: 0, top: 0 },
});
