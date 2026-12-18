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
import { cardSplit, clipBody, clipParts } from '@/lib/card';
import { shownError } from '@/lib/errors';
import { previewParts } from '@/lib/format';
import type { PreviewPart } from '@/lib/format';
import { shareCard } from '@/lib/makeFiles';
import { paper as paperOf, paperChoices, paperFor } from '@/lib/paper';
import type { PaperKey } from '@/lib/paper';
import { font, fonts, paperTheme, useTheme } from '@/lib/theme';
import { useProfile } from '@/profile/ProfileProvider';
import { usePromptStore } from '@/store/PromptStore';

const NOTE = require('../../../assets/3d/note-small.webp');
const PAPER_NAMES: Record<PaperKey, string> = { butter: 'Butter', coral: 'Coral', rose: 'Rose', lilac: 'Lilac', sky: 'Sky', aqua: 'Aqua', lime: 'Lime', stone: 'Stone' };
const LAYOUTS = ['Headline', 'Whole prompt', 'Title'] as const;

/**
 * Premium: a prompt as a picture worth posting (the board's G). The card sits tilted on the page as if it could be
 * picked up; the picture is the card and the ground around it. Three layouts, any paper, your name if you want it.
 */
export default function CardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const profile = useProfile();
  const { prompts, folders } = usePromptStore();
  const prompt = prompts.find((p) => p.id === id);
  const folder = folders.find((f) => f.id === prompt?.folderId);
  const [paper, setPaper] = useState<string>(() => (folder ? paperFor(folder.color) : paperOf('lilac')));
  const [layout, setLayout] = useState(0);
  const [showName, setShowName] = useState(true);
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
  const name = profile.name.trim();
  const parts = previewParts(prompt.body);
  const { head, rest } = cardSplit(parts);
  const title = prompt.title.trim() || 'Untitled';
  const headLength = head.reduce((n, p) => n + p.text.length, 0);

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

  const words = (list: PreviewPart[], size: 'head' | 'body') =>
    list.map((p, i) =>
      p.blank ? (
        <Text key={i} style={size === 'head' ? [styles.headBlank, { backgroundColor: ink.mark }] : [styles.bodyBlank, p.blank === 'filled' && { backgroundColor: ink.mark }]}>
          {p.text}
        </Text>
      ) : (
        p.text
      ),
    );

  const foot = (
    <View style={styles.foot}>
      <View style={styles.flex}>
        {layout === 0 && (
          <Text style={[styles.footTitle, { color: ink.text }]} numberOfLines={2}>
            {title}
          </Text>
        )}
        <Text style={[styles.footName, { color: ink.textMuted }]}>{showName && name ? name : 'Prompt Heart'}</Text>
      </View>
      <Image source={NOTE} style={styles.note} accessible={false} />
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}>
        <Pressable onPress={() => setLayout((layout + 1) % LAYOUTS.length)} accessibilityRole="button" accessibilityLabel={`Card, ${LAYOUTS[layout]} layout`} accessibilityHint="Shows the next layout">
          <View ref={shot} collapsable={false} style={[styles.ground, { backgroundColor: theme.bg }]}>
            <View style={[styles.card, { backgroundColor: paper }]}>
              {layout === 0 &&
                (head.length ? (
                  <>
                    <Text style={[styles.head, headLength > 80 && styles.headLong, { color: ink.text }]}>{words(head, 'head')}</Text>
                    {rest.length > 0 && <Text style={[styles.body, { color: ink.text }]}>{words(clipParts(rest, 220), 'body')}</Text>}
                  </>
                ) : (
                  <>
                    <Text style={[styles.head, { color: ink.text }]}>{title}</Text>
                    <Text style={[styles.body, { color: ink.text }]}>{words(clipParts(parts, 240), 'body')}</Text>
                  </>
                ))}
              {layout === 1 && (
                <>
                  <Text style={[styles.wholeTitle, { color: ink.text }]}>{title}</Text>
                  <View style={styles.whole}>
                    <PromptText body={clipBody(prompt.body, 640)} theme={ink} compact />
                  </View>
                </>
              )}
              {layout === 2 && (
                <>
                  <Text style={[styles.kicker, { color: ink.textMuted }]}>{folder && !folder.deletedAt ? folder.name : 'A prompt'}</Text>
                  <Text style={[styles.titleOnly, { color: ink.text }]}>{title}</Text>
                </>
              )}
              {foot}
            </View>
          </View>
        </Pressable>

        <View style={styles.dots} accessibilityRole="tablist">
          {LAYOUTS.map((l, i) => (
            <Pressable key={l} onPress={() => setLayout(i)} accessibilityRole="tab" accessibilityLabel={l} accessibilityState={{ selected: layout === i }} hitSlop={12}>
              <View style={[styles.pageDot, { backgroundColor: layout === i ? theme.text : theme.border }, layout === i && styles.pageDotOn]} />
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
              <Text style={[styles.rowNote, { color: theme.textMuted }]}>As “{name}”</Text>
            </View>
            <AppSwitch theme={theme} value={showName} onChange={setShowName} label="Show my name" />
          </View>
        ) : null}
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
  content: { paddingTop: 4 },
  ground: { paddingHorizontal: 22, paddingVertical: 26 },
  card: {
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 18,
    transform: [{ rotate: '-1.6deg' }],
    boxShadow: '0 18px 30px -18px rgba(17,20,24,0.45)',
  },
  head: { fontFamily: fonts.head, fontSize: 28, lineHeight: 32, fontWeight: '800', letterSpacing: -0.7 },
  headLong: { fontSize: 23, lineHeight: 27, letterSpacing: -0.5 },
  headBlank: { borderRadius: 6 },
  body: { fontSize: font.body, lineHeight: 24, marginTop: 14 },
  bodyBlank: { fontWeight: '700', textDecorationLine: 'underline' },
  wholeTitle: { fontFamily: fonts.head, fontSize: font.title, lineHeight: 26, fontWeight: '800', letterSpacing: -0.3 },
  whole: { marginTop: 8 },
  kicker: { fontSize: font.footnote, fontWeight: '700', marginTop: 30 },
  titleOnly: { fontFamily: fonts.head, fontSize: 38, lineHeight: 41, fontWeight: '800', letterSpacing: -1.2, marginTop: 6, marginBottom: 30 },
  foot: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 30 },
  flex: { flex: 1 },
  footTitle: { fontSize: 13, lineHeight: 17, fontWeight: '700' },
  footName: { fontSize: 13, lineHeight: 17, fontWeight: '500' },
  note: { width: 44, height: 48, marginBottom: -6 },
  dots: { flexDirection: 'row', gap: 7, justifyContent: 'center', marginTop: 4, marginBottom: 22 },
  pageDot: { width: 8, height: 8, borderRadius: 4 },
  pageDotOn: { width: 24 },
  papers: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 18 },
  ring: { width: 48, height: 48, borderRadius: 24, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 34, height: 34, borderRadius: 17 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 },
  rowLabel: { fontSize: font.body, fontWeight: '700' },
  rowNote: { fontSize: font.footnote },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 18, paddingTop: 12 },
  ghost: { height: 54, borderRadius: 27, borderWidth: 2, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 8 },
  primary: { flex: 1, height: 54, borderRadius: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnText: { fontSize: font.body, fontWeight: '700' },
  busy: { opacity: 0.6 },
});
