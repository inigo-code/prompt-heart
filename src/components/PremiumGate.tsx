import { router } from 'expo-router';
import { Pressable } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { PremiumBadge } from '@/components/Premium';
import { APP_NAME } from '@/lib/app';
import { usePremiumState } from '@/lib/premium';
import { premiumPreview } from '@/lib/premiumPreview';
import { useTheme } from '@/lib/theme';

/*
 * How a Premium extra shows (Premium plan, rule 4: a small mark and a preview; tapping opens the Premium screen).
 *   open    Premium is on: the extra works.
 *   locked  The Play build, not Premium: the extra shows with the mark, as a preview, and opens the Premium screen.
 *   hidden  Any other build (GitHub, F-Droid, web, Expo Go): nothing can be bought there, so nothing is shown.
 * Only app screens use this. The extras' own logic stays in plain files.
 */
export type ExtraAccess = 'open' | 'locked' | 'hidden';


export function useExtraAccess(): ExtraAccess {
  const s = usePremiumState();
  const dev = premiumPreview();
  if (dev) return dev;
  if (s.premium) return 'open';
  return s.available ? 'locked' : 'hidden';
}

export function openPremium() {
  router.push('/premium');
}

/** The champagne Premium tag, as a button to the Premium screen. */
export function PremiumMark({ style }: { style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <Pressable onPress={openPremium} accessibilityRole="button" accessibilityLabel={`Premium. Opens ${APP_NAME} Premium`} hitSlop={12} style={style}>
      <PremiumBadge theme={theme} />
    </Pressable>
  );
}
