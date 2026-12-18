import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/AppText';
import { PromptText } from '@/components/PromptText';
import { AppSwitch } from '@/components/SettingsUI';
import { Tap } from '@/components/Tap';
import { useToast } from '@/components/Toast';
import { shownError } from '@/lib/errors';
import { shareCard } from '@/lib/makeFiles';
import { paper as paperOf, paperChoices, paperFor } from '@/lib/paper';
import type { PaperKey } from '@/lib/paper';
import { PatronBadge, usePatron } from '@/lib/premium';
import { premiumUi } from '@/lib/premiumSetup';
import { buildTheme, font, fonts, paperTheme, useTheme } from '@/lib/theme';
import { useProfile } from '@/profile/ProfileProvider';
import { usePromptStore } from '@/store/PromptStore';
import { useSettings } from '@/settings/SettingsProvider';

const NOTE = require('../../../assets/3d/note-small.webp');
const ICON = require('../../../assets/brand/app-icon.png');
const PAPER_NAMES: Record<PaperKey, string> = { butter: 'Butter', coral: 'Coral', rose: 'Rose', lilac: 'Lilac', sky: 'Sky', aqua: 'Aqua', lime: 'Lime', stone: 'Stone' };
/** Where people can get the app: the site's address, short enough to read off a picture and type. */
const SITE = 'heartapps.github.io/prompt-heart';

// The ground around the card. Fixed colours, so a card looks the same whether the app is light or dark.
const GROUNDS = {
  paper: { label: 'Paper', bg: '#EFEDE6', text: '#111418', muted: 'rgba(17,20,24,0.62)', line: 'rgba(17,20,24,0.12)' },
  ink: { label: 'Ink', bg: '#16191D', text: '#F7F5EF', muted: 'rgba(247,245,239,0.66)', line: 'rgba(247,245,239,0.14)' },
} as const;
type Ground = keyof typeof GROUNDS;
/** The prompt's text size on the card, by how long the prompt is. */
const TEXT = { big: 18, mid: 16, small: 14 } as const;

/**
 * Premium: a prompt as a picture worth posting. The whole prompt is always on it, never a headline or a cut-down
 * version: the title, every word, every step of a chain, its blanks as marks and its tags. The card sits tilted on
 * a paper or ink ground as if it could be picked up, and the app's name and address sit under it, so whoever sees
 * the picture knows where it came from. Long prompts set smaller instead of being cut.
 */
export default function CardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const profile = useProfile();
  const { prompts, folders } = usePromptStore();
  const prompt = prompts.find((p) => p.id === id);
  const folder = folders.find((f) => f.id === prompt?.folderId && !f.deletedAt);
  const [paper, setPaper] = useState<string>(() => (folder ? paperFor(folder.color) : paperOf('lilac')));
  const [ground, setGround] = useState<Ground>('paper');
  const [showName, setShowName] = useState(true);
  // The patron badge goes on a picture only when asked, as it leaves the phone with it.
  const [showBadge, setShowBadge] = useState(false);
  const patron = usePatron().visible;
  const { settings } = useSettings();
  const [busy, setBusy] = useState(false);
  const shot = useRef<ComponentRef<typeof View>>(null);

  if (!prompt) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.bg }]}>
        <Text style={{ color: theme.textMuted }}>This prompt isn’t here any more.</Text>
      </View>
    );
  }

  const ink = paperTheme(theme, paper);
  const g = GROUNDS[ground];
  const name = profile.name.trim();
  const signed = showName && !!name;
  const badge = showBadge ? patron : null;
  const title = prompt.title.trim() || 'Untitled';
  const steps = prompt.steps?.length ? prompt.steps : null;
  const length = steps ? steps.reduce((n, s) => n + s.title.length + s.body.length, 0) : prompt.body.length;
  // Long prompts set smaller and tighter, so a long one is still one picture people can read.
  const size: 'big' | 'mid' | 'small' = length > 1100 ? 'small' : length > 420 ? 'mid' : 'big';

  const share = async () => {
    setBusy(true);
    try {
      await shareCard(shot, title);
    } catch (e) {
      toast(shownError(e, "Couldn't make the card. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}>
        <View ref={shot} collapsable={false} style={[styles.ground, { backgroundColor: g.bg }]} accessibilityLabel={`Card for ${title}`}>
          <View style={[styles.card, { backgroundColor: paper }]}>
            <View style={styles.cardTop}>
              <View style={[styles.kicker, { backgroundColor: 'rgba(17,20,24,0.08)' }]}>
                <Text style={[styles.kickerText, { color: ink.text }]} numberOfLines={1}>
                  {steps ? `A chain of ${steps.length} steps` : folder ? folder.name : 'A prompt'}
                </Text>
              </View>
              <Image source={NOTE} fadeDuration={0} style={styles.note} accessible={false} />
            </View>

            <Text style={[styles.title, size !== 'big' && styles.titleSmall, { color: ink.text }]}>{title}</Text>

            <View style={styles.body}>
              {steps ? (
                steps.map((s, i) => (
                  <View key={i} style={[styles.step, i > 0 && { borderTopColor: 'rgba(17,20,24,0.12)', borderTopWidth: StyleSheet.hairlineWidth }]}>
                    <View style={styles.stepHead}>
                      <View style={styles.stepNum}>
                        <Text style={styles.stepNumText}>{i + 1}</Text>
                      </View>
                      <Text style={[styles.stepTitle, { color: ink.text }]}>{s.title || `Step ${i + 1}`}</Text>
                    </View>
                    <PromptText body={s.body} theme={ink} compact textSize={TEXT[size]} />
                  </View>
                ))
              ) : (
                <PromptText body={prompt.body} theme={ink} compact textSize={TEXT[size]} />
              )}
            </View>

            {prompt.tags.length > 0 && (
              <Text style={[styles.tags, { color: ink.textMuted }]}>{prompt.tags.map((t) => `#${t}`).join('   ')}</Text>
            )}
            {signed || badge ? (
              <View style={styles.byRow}>
                {signed ? (
                  <Text style={[styles.by, { color: ink.textMuted }]}>
                    Shared by <Text style={[styles.byName, { color: ink.text }]}>{name}</Text>
                  </Text>
                ) : null}
                {/* Drawn as by day whatever the app's look, and on its own white (a white edge for the gold one), so it
                    reads on every paper, butter included. */}
                <PatronBadge ui={premiumUi(buildTheme(false, settings.accent))} level={badge} style={badge === 'grand_patron' ? styles.goldBadge : styles.badge} />
              </View>
            ) : null}
          </View>

          <View style={[styles.brand, { borderTopColor: g.line }]}>
            <Image source={ICON} style={styles.icon} accessible={false} />
            <View style={styles.flex}>
              <Text style={[styles.brandName, { color: g.text }]} numberOfLines={1}>
                Prompt Heart
              </Text>
              <Text style={[styles.brandSite, { color: g.muted }]} numberOfLines={1}>
                {SITE}
              </Text>
            </View>
            <View style={[styles.brandPill, { borderColor: g.line }]}>
              <Text style={[styles.brandGet, { color: g.text }]}>Free app</Text>
            </View>
          </View>
        </View>

        <View style={styles.controls}>
          <View style={[styles.segment, { backgroundColor: theme.card }]} accessibilityRole="radiogroup" accessibilityLabel="Ground">
            {(Object.keys(GROUNDS) as Ground[]).map((k) => (
              <Pressable
                key={k}
                onPress={() => setGround(k)}
                accessibilityRole="radio"
                accessibilityState={{ checked: ground === k }}
                style={[styles.segBtn, ground === k && { backgroundColor: theme.text }]}
              >
                <View style={[styles.segDot, { backgroundColor: GROUNDS[k].bg, borderColor: ground === k ? theme.bg : theme.border }]} />
                <Text style={[styles.segText, { color: ground === k ? theme.bg : theme.text }]}>{GROUNDS[k].label}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.papers} accessibilityRole="radiogroup" accessibilityLabel="Paper">
            {paperChoices().map(({ key, color }) => (
              <Pressable key={key} onPress={() => setPaper(color)} accessibilityRole="radio" accessibilityLabel={PAPER_NAMES[key]} accessibilityState={{ checked: paper === color }} hitSlop={4}>
                <View style={[styles.ring, { borderColor: paper === color ? theme.text : 'transparent' }]}>
                  <View style={[styles.swatch, { backgroundColor: color }]} />
                </View>
              </Pressable>
            ))}
          </View>

          {name ? (
            <View style={[styles.row, { backgroundColor: theme.card }]}>
              <View style={styles.flex}>
                <Text style={[styles.rowLabel, { color: theme.text }]}>Show my name</Text>
                <Text style={[styles.rowNote, { color: theme.textMuted }]}>“Shared by {name}”</Text>
              </View>
              <AppSwitch theme={theme} value={showName} onChange={setShowName} label="Show my name" />
            </View>
          ) : null}

          {patron ? (
            <View style={[styles.row, { backgroundColor: theme.card }]}>
              <View style={styles.flex}>
                <Text style={[styles.rowLabel, { color: theme.text }]}>Show my badge</Text>
                <Text style={[styles.rowNote, { color: theme.textMuted }]}>{signed ? 'Beside your name' : 'At the foot of the card'}</Text>
              </View>
              <AppSwitch theme={theme} value={showBadge} onChange={setShowBadge} label="Show my badge" />
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.dock, { paddingBottom: insets.bottom + 14, backgroundColor: theme.bg }]}>
        <Tap onPress={() => router.push('/book')} accessibilityLabel="Make a prompt book" style={[styles.ghost, { borderColor: theme.border }]}>
          <Ionicons name="book-outline" size={19} color={theme.text} />
          <Text style={[styles.btnText, { color: theme.text }]}>Book</Text>
        </Tap>
        <Tap onPress={share} disabled={busy} accessibilityLabel="Share card" style={[styles.primary, { backgroundColor: theme.primary }, busy && styles.busy]}>
          <Ionicons name="share-outline" size={19} color={theme.primaryText} />
          <Text style={[styles.btnText, { color: theme.primaryText }]}>{busy ? 'Making the card…' : 'Share card'}</Text>
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingTop: 0 },
  ground: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 18 },
  card: {
    borderRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 20,
    transform: [{ rotate: '-1.2deg' }],
    boxShadow: '0 22px 34px -20px rgba(0,0,0,0.5)',
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  kicker: { borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5, flexShrink: 1, marginTop: 6 },
  kickerText: { fontSize: 12.5, lineHeight: 16, fontWeight: '700' },
  note: { width: 40, height: 44, marginTop: -4, marginRight: -4, transform: [{ rotate: '8deg' }] },
  title: { fontFamily: fonts.head, fontSize: 27, lineHeight: 31, fontWeight: '800', letterSpacing: -0.7, marginTop: 10 },
  titleSmall: { fontSize: 22, lineHeight: 26, letterSpacing: -0.4 },
  body: { marginTop: 12 },
  step: { paddingVertical: 10, gap: 6 },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  stepNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#111418', alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: '#F7F5EF', fontSize: 12.5, fontWeight: '800' },
  stepTitle: { flex: 1, fontSize: font.body, fontWeight: '800' },
  tags: { fontSize: 13, lineHeight: 18, fontWeight: '600', marginTop: 14 },
  byRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 6, marginTop: 12 },
  by: { fontSize: 13, lineHeight: 18, flexShrink: 1 },
  badge: { backgroundColor: '#FFFFFF' },
  goldBadge: { borderColor: '#FFFFFF', borderWidth: 1.5 },
  byName: { fontWeight: '800' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 24, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth },
  icon: { width: 38, height: 38, borderRadius: 10 },
  flex: { flex: 1 },
  brandName: { fontFamily: fonts.head, fontSize: 16, lineHeight: 19, fontWeight: '800', letterSpacing: -0.2 },
  brandSite: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  brandPill: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  brandGet: { fontSize: 12, lineHeight: 15, fontWeight: '800' },
  controls: { paddingTop: 16, gap: 16 },
  segment: { flexDirection: 'row', alignSelf: 'center', borderRadius: 999, padding: 4, gap: 4 },
  segBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 16, borderRadius: 999 },
  segDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5 },
  segText: { fontSize: font.footnote, fontWeight: '700' },
  papers: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  ring: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 30, height: 30, borderRadius: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 },
  rowLabel: { fontSize: font.body, fontWeight: '700' },
  rowNote: { fontSize: font.footnote },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 18, paddingTop: 12 },
  ghost: { height: 54, borderRadius: 27, borderWidth: 2, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 8 },
  primary: { flex: 1, height: 54, borderRadius: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnText: { fontSize: font.body, fontWeight: '700' },
  busy: { opacity: 0.6 },
});
