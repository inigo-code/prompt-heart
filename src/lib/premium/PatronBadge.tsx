/*
 * Heart Apps Premium: the patron badge. MASTER COPY in Tools\expo\premium\ (see premium.ts).
 *
 * Picked from the board (premium\board, 29): a small word tag beside a name, with the Heart Apps heart in it.
 * - Supporter: outlined in the text colour
 * - Patron: outlined in the app's accent
 * - Grand Patron: filled with Premium's colour, the only filled one (Watch Heart's accent and Premium gold are close,
 *   so fill, not colour alone, tells Patron from Grand Patron)
 * Where a name has no room for a word (a crowded list), pass variant="heart" for the heart alone in the same colour.
 * It never reads as a button: small, no press state, and it has a spoken label.
 */
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import type { PatronLevel } from './premium';
import { PREMIUM_COPY_EN } from './premiumUi';
import type { PremiumCopy, PremiumUi } from './premiumUi';

export function patronColor(ui: PremiumUi, level: PatronLevel): string {
  if (level === 'grand_patron') return ui.colors.premium;
  if (level === 'patron') return ui.colors.accent;
  return ui.colors.text;
}

function patronInk(ui: PremiumUi, level: PatronLevel): string {
  return level === 'grand_patron' ? ui.colors.premiumInk : patronColor(ui, level);
}

/**
 * Draw it beside a name. Pass the level of the person whose name it is: for the phone's owner that's
 * `usePatron().visible` (null when they switched it off); for a friend it's what their profile row says.
 */
export function PatronBadge({
  ui,
  level,
  variant = 'tag',
  size = 14,
  copy = PREMIUM_COPY_EN,
  style,
}: {
  ui: PremiumUi;
  level: PatronLevel | null;
  variant?: 'tag' | 'heart';
  /** The heart's size for variant="heart". */
  size?: number;
  copy?: PremiumCopy;
  style?: StyleProp<ViewStyle>;
}) {
  if (!level) return null;
  const name = copy.levels[level].name;
  if (variant === 'heart') {
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={name} style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
        {ui.icon('heart', patronColor(ui, level), size)}
      </View>
    );
  }
  const filled = level === 'grand_patron';
  const ink = patronInk(ui, level);
  const { Text } = ui;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={name}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          gap: 4,
          minHeight: 22,
          paddingVertical: 2,
          paddingHorizontal: 7,
          borderRadius: 5,
          borderWidth: 1,
          borderColor: patronColor(ui, level),
          backgroundColor: filled ? patronColor(ui, level) : 'transparent',
        },
        style,
      ]}>
      {ui.icon('heart', ink, 12)}
      <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ color: ink, fontFamily: ui.fonts.bodyStrong, fontSize: 12, lineHeight: 16 }}>
        {name}
      </Text>
    </View>
  );
}
