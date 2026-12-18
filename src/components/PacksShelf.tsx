import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppBadge } from '@/components/AppBadge';
import { Text } from '@/components/AppText';
import { Object3D } from '@/components/Object3D';
import { PremiumBadge } from '@/components/Premium';
import type { ExtraAccess } from '@/components/PremiumGate';
import { monthName, packsInOrder, powerPacks } from '@/library/packs';
import type { Pack } from '@/library/packs';
import { aiApp } from '@/lib/ai';
import { paper } from '@/lib/paper';
import { font, fonts, paperTheme } from '@/lib/theme';
import type { Theme } from '@/lib/theme';

/**
 * Premium: the packs at the top of the library. First the power packs, a row with one for each AI; then the job packs,
 * one big cover for the newest and small tiles for the rest (the board's drawing, after SiriusXM and Numo). Each cover is its own paper, ink on colour, like a category's cards.
 */
export const PacksShelf = memo(function PacksShelf({ theme, access }: { theme: Theme; access: ExtraAccess }) {
  const [first, ...rest] = packsInOrder();
  if (!first || access === 'hidden') return null;
  const open = (p: Pack) => router.push({ pathname: '/pack/[id]', params: { id: p.id } });
  const ink = paperTheme(theme, paper(first.paper));
  return (
    <View style={styles.shelf}>
      <View style={styles.headRow}>
        <Text accessibilityRole="header" style={[styles.section, { color: theme.text }]}>
          Power packs
        </Text>
        {access === 'locked' && <PremiumBadge theme={theme} />}
      </View>
      <Text style={[styles.sub, { color: theme.textMuted }]}>Each made for one AI, around what it does best</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.powerRow} contentContainerStyle={styles.powerContent}>
        {powerPacks().map((p) => {
          const t = paperTheme(theme, paper(p.paper));
          const app = aiApp(p.app);
          return (
            <Pressable
              key={p.id}
              onPress={() => open(p)}
              accessibilityRole="button"
              accessibilityLabel={`${p.title}. ${p.prompts.length} prompts`}
              style={({ pressed }) => [styles.power, { backgroundColor: paper(p.paper) }, pressed && styles.pressed]}
            >
              {app && <AppBadge app={app} size={30} />}
              <Object3D name={p.object} size={96} style={styles.powerObject} />
              <View style={styles.powerText}>
                <Text style={[styles.tileTitle, { color: t.text }]} numberOfLines={2}>
                  {app?.label ?? 'Any AI'}
                </Text>
                <Text style={[styles.count, styles.powerCount, { color: t.textMuted }]}>{p.prompts.length} prompts</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <Text accessibilityRole="header" style={[styles.section, styles.second, { color: theme.text }]}>
        Prompt packs
      </Text>
      <Pressable
        onPress={() => open(first)}
        accessibilityRole="button"
        accessibilityLabel={`${first.title}, new in ${monthName(first.month)}. ${first.prompts.length} prompts`}
        style={({ pressed }) => [styles.feature, { backgroundColor: paper(first.paper) }, pressed && styles.pressed]}
      >
        <View style={styles.featureText}>
          <Text style={[styles.kicker, { color: ink.textMuted }]}>New in {monthName(first.month)}</Text>
          <Text style={[styles.featureTitle, { color: ink.text }]}>{first.title}</Text>
          <Text style={[styles.blurb, { color: ink.text }]}>{first.blurb}</Text>
          <Text style={[styles.count, { color: ink.textMuted }]}>{first.prompts.length} prompts</Text>
        </View>
        <Object3D name={first.object} size={120} style={styles.featureObject} />
      </Pressable>
      <View style={styles.grid}>
        {rest.map((p) => {
          const t = paperTheme(theme, paper(p.paper));
          return (
            <Pressable
              key={p.id}
              onPress={() => open(p)}
              accessibilityRole="button"
              accessibilityLabel={`${p.title}. ${p.prompts.length} prompts`}
              style={({ pressed }) => [styles.tile, { backgroundColor: paper(p.paper) }, pressed && styles.pressed]}
            >
              <Object3D name={p.object} size={58} style={styles.tileObject} />
              <Text style={[styles.tileTitle, { color: t.text }]} numberOfLines={2}>
                {p.title}
              </Text>
              <Text style={[styles.count, { color: t.textMuted }]}>{p.prompts.length} prompts</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  shelf: { gap: 10, marginTop: 6 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  section: { fontFamily: fonts.head, fontSize: font.title, fontWeight: '800', letterSpacing: -0.3 },
  sub: { fontSize: font.footnote, lineHeight: 19, marginTop: -6 },
  second: { marginTop: 10 },
  // Runs to the screen's edges, past the list's own 20.
  powerRow: { marginHorizontal: -20 },
  powerContent: { paddingHorizontal: 20, gap: 10 },
  power: { width: 138, minHeight: 172, borderRadius: 22, padding: 14, overflow: 'hidden' },
  powerObject: { position: 'absolute', top: 26, right: -6 },
  powerText: { flex: 1, justifyContent: 'flex-end', marginTop: 64 },
  powerCount: { marginTop: 0 },
  feature: { flexDirection: 'row', alignItems: 'center', borderRadius: 26, padding: 20, paddingRight: 8, minHeight: 168, overflow: 'hidden' },
  featureText: { flex: 1, gap: 4 },
  kicker: { fontSize: font.footnote, fontWeight: '700' },
  featureTitle: { fontFamily: fonts.head, fontSize: font.largeTitle, lineHeight: 34, fontWeight: '800', letterSpacing: -0.8 },
  blurb: { fontSize: font.footnote, lineHeight: 19, fontWeight: '600' },
  count: { fontSize: font.caption, fontWeight: '700', marginTop: 4 },
  featureObject: { marginLeft: -8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexBasis: '47%', flexGrow: 1, borderRadius: 22, padding: 14, minHeight: 132, gap: 2 },
  tileObject: { alignSelf: 'flex-end', marginTop: -6, marginRight: -6, marginBottom: 2 },
  tileTitle: { fontFamily: fonts.head, fontSize: font.headline, lineHeight: 22, fontWeight: '800' },
  pressed: { transform: [{ scale: 0.98 }] },
});
