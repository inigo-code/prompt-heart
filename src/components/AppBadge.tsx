import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/AppText';
import type { AiApp } from '@/lib/ai';

/** A small app-icon tile in the app's brand colour with its short name, e.g. "Cl" for Claude. */
export function AppBadge({ app, size = 28 }: { app: AiApp; size?: number }) {
  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: Math.round(size * 0.28), backgroundColor: app.color }]}>
      {/* A logo: it keeps its size with big text settings, so "GPT" never turns into "G…". */}
      <Text style={[styles.text, { fontSize: size * (app.badge.length > 2 ? 0.32 : 0.4) }]} numberOfLines={1} allowFontScaling={false}>
        {app.badge}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.18)' },
  text: { color: '#fff', fontWeight: '800', letterSpacing: -0.3 },
});
