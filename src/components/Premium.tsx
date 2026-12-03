import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { Text } from '@/components/AppText';
import { font } from '@/lib/theme';
import type { Theme } from '@/lib/theme';

/*
 * Premium's look, ready for when Premium arrives (planned, not shown anywhere yet). It uses its own champagne
 * gold from the theme rather than the accent, so a Premium mark looks the same with any accent picked.
 */

/** The small gold tag beside a Premium feature's name. */
export function PremiumBadge({ theme, label = 'Premium', style }: { theme: Theme; label?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.badge, { backgroundColor: theme.premium }, style]}>
      <Ionicons name="star" size={10} color={theme.premiumInk} />
      <Text style={[styles.badgeText, { color: theme.premiumInk }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

/** A card for a Premium feature or offer: a warm gold wash and edge, with the badge at its head. */
export function PremiumCard({ theme, title, children, style }: { theme: Theme; title: string; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.card, { backgroundColor: theme.premiumSoft, borderColor: theme.premium }, style]}>
      <PremiumBadge theme={theme} />
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 8 },
  title: { fontSize: font.headline, fontWeight: '800', letterSpacing: -0.2 },
});
