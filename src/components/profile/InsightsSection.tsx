import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/AppText';
import { AppBadge } from '@/components/AppBadge';
import { Row, Section } from '@/components/SettingsUI';
import { aiApp } from '@/lib/ai';
import { paper } from '@/lib/paper';
import { font, fonts, paperTheme } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import { useInsights } from '@/profile/useInsights';

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** The profile's "how you use your prompts": plain numbers, the prompts you copy most, and where they go. */
export function InsightsSection({ theme }: { theme: Theme }) {
  const data = useInsights();
  const maxCategory = data.topCategories[0]?.count ?? 1;
  const maxOpens = data.opens[0]?.count ?? 1;

  return (
    <>
      {/* Big numbers on blocks (DESIGN.md). The copies are yours, so they're mint; the rest sit on paper. */}
      <View style={styles.tiles} accessibilityRole="summary">
        <View style={[styles.tile, styles.wide, { backgroundColor: theme.accent }]} accessible accessibilityLabel={`${plural(data.copies, 'copy', 'copies')}, ${plural(data.prompts, 'prompt')}, ${data.templates.toLocaleString()} with blanks to fill`}>
          <Text style={[styles.num, { color: theme.accentText }]}>{data.copies.toLocaleString()}</Text>
          <View style={styles.tileFoot}>
            <Text style={[styles.tileLabel, { color: theme.accentText }]}>{data.copies === 1 ? 'copy' : 'copies'}</Text>
            <Text style={[styles.tileSide, { color: theme.accentText }]}>{`${plural(data.prompts, 'prompt')}, ${data.templates.toLocaleString()} with blanks`}</Text>
          </View>
        </View>
        <Tile theme={theme} paper={paper('butter')} value={data.activeDays} label={data.activeDays === 1 ? 'active day in the last year' : 'active days in the last year'} />
        {data.longestStreak >= 2 ? (
          <Tile theme={theme} paper={paper('coral')} value={data.longestStreak} label="most days in a row" />
        ) : (
          <Tile theme={theme} paper={paper('coral')} value={data.templates} label={data.templates === 1 ? 'prompt with blanks' : 'prompts with blanks'} />
        )}
      </View>

      <Section theme={theme} title="Copied most">
        {data.topFour.length ? (
          data.topFour.map((p, i) => (
            <Row
              key={p.id}
              theme={theme}
              label={p.title || 'Untitled'}
              value={`${p.copies.toLocaleString()}×`}
              onPress={() => router.push({ pathname: '/prompt/[id]', params: { id: p.id } })}
              last={i === data.topFour.length - 1}
            />
          ))
        ) : (
          <Row theme={theme} label="Copy a prompt and it shows up here" last />
        )}
      </Section>

      {data.topCategories.length > 0 && (
        <Section theme={theme} title="Top categories">
          <View style={styles.bars}>
            {data.topCategories.map((c) => (
              <Bar key={c.name} theme={theme} label={c.name} value={c.count} max={maxCategory} />
            ))}
          </View>
        </Section>
      )}

      {data.opens.length > 0 && (
        <Section theme={theme} title="Where your prompts go">
          <View style={styles.bars}>
            {data.opens.map((o) => {
              const app = aiApp(o.key);
              return (
                <Bar
                  key={o.key}
                  theme={theme}
                  label={app?.label ?? o.key}
                  value={o.count}
                  max={maxOpens}
                  leading={app ? <AppBadge app={app} size={22} /> : undefined}
                />
              );
            })}
          </View>
        </Section>
      )}
    </>
  );
}

function Tile({ theme, paper, value, label }: { theme: Theme; paper: string; value: number; label: string }) {
  const t = paperTheme(theme, paper);
  return (
    <View style={[styles.tile, styles.half, { backgroundColor: paper }]} accessible accessibilityLabel={`${value.toLocaleString()} ${label}`}>
      <Text style={[styles.num, styles.numSmall, { color: t.text }]}>{value.toLocaleString()}</Text>
      <Text style={[styles.tileLabel, { color: t.text }]}>{label}</Text>
    </View>
  );
}

function Bar({ theme, label, value, max, leading }: { theme: Theme; label: string; value: number; max: number; leading?: ReactNode }) {
  return (
    <View style={styles.bar} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={styles.barHead}>
        {leading}
        <Text style={[styles.barLabel, { color: theme.text }]} numberOfLines={2}>
          {label}
        </Text>
        <Text style={[styles.barValue, { color: theme.textMuted }]}>{value.toLocaleString()}</Text>
      </View>
      <View style={[styles.track, { backgroundColor: theme.chip }]}>
        <View style={[styles.fill, { width: `${Math.max(3, Math.round((value / max) * 100))}%`, backgroundColor: theme.accentInk }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { padding: 16, gap: 16 },
  bar: { gap: 8 },
  barHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barLabel: { flex: 1, fontSize: font.body, fontWeight: '600' },
  barValue: { fontSize: font.body, fontVariant: ['tabular-nums'] },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { borderRadius: 26, padding: 18, gap: 4 },
  wide: { width: '100%' },
  half: { flexGrow: 1, flexBasis: '45%' },
  num: { fontFamily: fonts.head, fontSize: 60, lineHeight: 62, fontWeight: '800', letterSpacing: -2 },
  numSmall: { fontSize: 42, lineHeight: 46, letterSpacing: -1.2 },
  tileFoot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 10 },
  tileLabel: { fontSize: font.body - 1, fontWeight: '700' },
  tileSide: { fontSize: font.footnote, fontWeight: '600', opacity: 0.75 },
});
