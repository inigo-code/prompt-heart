import { createContext, useCallback, useContext, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/AppText';
import { font, fonts, useTheme } from '@/lib/theme';

// The companion: the note from the app icon, as a solid object (DESIGN.md).
const NOTE = require('../../assets/3d/note-small.webp');

/** "Copied" messages become the sticker; the words after "Copied —" ride under it. */
function copiedLine(message: string): string | null {
  if (!message.startsWith('Copied')) return null;
  const rest = message.replace(/^Copied( to clipboard)?\s*(—\s*)?/, '').trim();
  return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : '';
}

type ToastAction = { label: string; onPress: () => void };
/** `duration` (in ms) is for messages that need longer to read, such as a warning; most toasts leave it out. */
type ShowToast = (message: string, action?: ToastAction, duration?: number) => void;

/** For warnings someone should have time to read. */
export const LONG_TOAST_MS = 6000;

const ToastCtx = createContext<ShowToast>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [message, setMessage] = useState('');
  const [action, setAction] = useState<ToastAction | null>(null);
  const [visible, setVisible] = useState(false);
  const [opacity] = useState(() => new Animated.Value(0));
  // The note on the sticker comes in edge-on and swings round to face you.
  const [swing] = useState(() => new Animated.Value(1));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    Animated.timing(opacity, { toValue: 0, duration: 200, easing: Easing.bezier(0.23, 1, 0.32, 1), useNativeDriver: true }).start(({ finished }) => {
      // Cut short by a new message: that one is on screen now, so it stays.
      if (finished) setVisible(false);
    });
  }, [opacity]);

  const show = useCallback<ShowToast>(
    (msg, act, duration) => {
      setMessage(msg);
      setAction(act ?? null);
      setVisible(true);
      if (timer.current) clearTimeout(timer.current);
      // The sticker pops in on a spring; with reduced motion everything only fades.
      if (copiedLine(msg) !== null && !reduced) {
        Animated.spring(opacity, { toValue: 1, speed: 16, bounciness: 9, useNativeDriver: true }).start();
        swing.setValue(0);
        Animated.spring(swing, { toValue: 1, speed: 7, bounciness: 13, useNativeDriver: true }).start();
      } else Animated.timing(opacity, { toValue: 1, duration: 180, easing: Easing.bezier(0.23, 1, 0.32, 1), useNativeDriver: true }).start();
      // Toasts with an action (Undo) stay up longer so there's time to tap it.
      timer.current = setTimeout(hide, duration ?? (act ? 4000 : 1400));
    },
    [opacity, swing, hide, reduced],
  );

  return (
    <ToastCtx.Provider value={show}>
      {children}
      {/* Keeps the note's picture in memory: read only when the sticker pops, it would miss its own swing. */}
      <Image source={NOTE} fadeDuration={0} accessible={false} style={[styles.note, styles.warm]} />
      {visible && copiedLine(message) !== null && !action ? (
        // DESIGN.md, "Copied": the note with a tilted mint sticker.
        <Animated.View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          accessibilityLabel={message}
          style={[
            styles.sticker,
            {
              bottom: insets.bottom + 92,
              opacity: opacity.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
              transform: reduced
                ? []
                : [
                    { scale: opacity.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) },
                    { rotate: opacity.interpolate({ inputRange: [0, 1], outputRange: ['-16deg', '0deg'] }) },
                  ],
            },
          ]}
        >
          <View style={styles.stickerRow}>
            <Animated.Image
              source={NOTE}
              fadeDuration={0}
              accessible={false}
              style={[styles.note, { transform: [{ perspective: 500 }, { rotate: '-8deg' }, { rotateY: swing.interpolate({ inputRange: [0, 1], outputRange: ['-86deg', '0deg'] }) }] }]}
            />
            <View style={[styles.stickerPill, { backgroundColor: theme.accent }]}>
              <Text style={[styles.stickerText, { color: theme.accentText }]}>Copied!</Text>
            </View>
          </View>
          {!!copiedLine(message) && (
            <View style={[styles.stickerSub, { backgroundColor: theme.toast }]}>
              <Text style={[styles.stickerSubText, { color: theme.toastText }]}>{copiedLine(message)}</Text>
            </View>
          )}
        </Animated.View>
      ) : visible ? (
        <Animated.View
          pointerEvents={action ? 'box-none' : 'none'}
          style={[
            styles.toast,
            // It rises a few points as it fades in, and sinks back as it goes.
            { bottom: insets.bottom + 96, backgroundColor: theme.toast, opacity, transform: [{ translateY: opacity.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] },
          ]}
        >
          <Text style={[styles.text, { color: theme.toastText }]}>{message}</Text>
          {action && (
            <Pressable
              hitSlop={10}
              accessibilityRole="button"
              onPress={() => {
                action.onPress();
                hide();
              }}
            >
              <Text style={[styles.action, { color: theme.toastText }]}>{action.label}</Text>
            </Pressable>
          )}
        </Animated.View>
      ) : null}
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 22,
    maxWidth: '90%',
  },
  text: { fontSize: font.body, fontWeight: '600', flexShrink: 1 },
  sticker: { position: 'absolute', alignSelf: 'center', alignItems: 'center', gap: 8, maxWidth: '90%' },
  stickerRow: { flexDirection: 'row', alignItems: 'center' },
  // The picture has a margin for its shadow; these margins take it back.
  note: { width: 85, height: 90, marginVertical: -15, marginLeft: -14, marginRight: -22, zIndex: 1 },
  warm: { position: 'absolute', left: 0, top: 0, opacity: 0, zIndex: -1, pointerEvents: 'none' },
  stickerPill: { paddingLeft: 20, paddingRight: 18, paddingVertical: 7, borderRadius: 14, transform: [{ rotate: '-5deg' }], boxShadow: '0 6px 0 -2px rgba(17,20,24,0.25)' },
  stickerText: { fontFamily: fonts.head, fontSize: font.title2, lineHeight: 32, fontWeight: '800', letterSpacing: -0.4 },
  stickerSub: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18 },
  stickerSubText: { fontSize: font.footnote, fontWeight: '600', textAlign: 'center' },
  action: { fontSize: font.body, fontWeight: '800' },
});
