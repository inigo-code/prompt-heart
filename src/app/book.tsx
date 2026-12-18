import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/AppText';
import { openPremium, useExtraAccess } from '@/components/PremiumGate';
import { AppSwitch } from '@/components/SettingsUI';
import { Tap } from '@/components/Tap';
import { useToast } from '@/components/Toast';
import { shownError } from '@/lib/errors';
import { shareBook } from '@/lib/makeFiles';
import { bookHtml, bookSections, objectFor } from '@/lib/promptBook';
import { PREMIUM_COPY_EN, PatronBadge, patronColor, usePatron } from '@/lib/premium';
import { premiumUi } from '@/lib/premiumSetup';
import { buildTheme, font, fonts, useTheme } from '@/lib/theme';
import { useProfile } from '@/profile/ProfileProvider';
import { usePromptStore } from '@/store/PromptStore';
import { useSettings } from '@/settings/SettingsProvider';

/**
 * Premium: your prompts as a PDF book (the board's G). A cover, a contents page and a section for each category on
 * its paper. Pick the title and which categories go in; it's made on the phone and goes to the share sheet.
 */
export default function BookScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const access = useExtraAccess();
  const profile = useProfile();
  const { prompts, folders } = usePromptStore();
  const [title, setTitle] = useState('My prompts');
  const [left, setLeft] = useState<Set<string | null>>(() => new Set());
  const [showName, setShowName] = useState(true);
  const [showBadge, setShowBadge] = useState(false);
  const patron = usePatron().visible;
  const { settings } = useSettings();
  const [busy, setBusy] = useState(false);
  const name = profile.name.trim();
  const signed = showName && !!name;
  const level = showBadge ? patron : null;

  const keyed = bookSections(prompts, folders);
  const chosen = keyed.filter((s) => !left.has(s.key));
  const count = chosen.reduce((n, s) => n + s.prompts.length, 0);

  const toggle = (key: string | null) =>
    setLeft((cur) => {
      const next = new Set(cur);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const make = async () => {
    if (access !== 'open') return openPremium();
    setBusy(true);
    try {
      const sections = bookSections(prompts, folders, new Set(chosen.map((s) => s.key)));
      const objects = sections.map((s) => objectFor(s.name)).filter((o): o is string => !!o);
      // The cover is ink, so the badge takes its night colours whatever the app's look.
      const ui = premiumUi(buildTheme(true, settings.accent));
      const badge = level
        ? {
            name: PREMIUM_COPY_EN.levels[level].name,
            color: patronColor(ui, level),
            ink: level === 'grand_patron' ? ui.colors.premiumInk : patronColor(ui, level),
            filled: level === 'grand_patron',
          }
        : null;
      await shareBook(
        (fontCss, images) => bookHtml({ title: title.trim() || 'My prompts', author: signed ? name : null, badge, sections, fontCss, images }),
        title.trim() || 'My prompts',
        objects,
      );
    } catch (e) {
      toast(shownError(e, "Couldn't make the book. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 110 }]} keyboardShouldPersistTaps="handled">
        <View style={[styles.cover, { backgroundColor: theme.card }]}>
          <View style={styles.fan} accessible={false}>
            {(chosen.length ? chosen : keyed).slice(0, 5).map((s, i, list) => (
              <View key={i} style={[styles.leaf, { backgroundColor: s.paper, transform: [{ rotate: `${(i - (list.length - 1) / 2) * 7}deg` }] }]} />
            ))}
          </View>
          <TextInput
            value={title}
            onChangeText={setTitle}
            maxLength={60}
            placeholder="My prompts"
            placeholderTextColor={theme.textMuted}
            accessibilityLabel="Book title"
            style={[styles.title, { color: theme.text }]}
          />
          {level ? (
            <View style={styles.signed}>
              {signed ? <Text style={[styles.meta, styles.shrink, { color: theme.text }]}>{name}</Text> : null}
              <PatronBadge ui={premiumUi(theme)} level={level} />
            </View>
          ) : null}
          <Text style={[styles.meta, { color: theme.textMuted }]}>
            {signed && !level ? `${name} · ` : ''}
            {count === 1 ? '1 prompt' : `${count} prompts`} · a contents page and a section for each category
          </Text>
        </View>

        <Text accessibilityRole="header" style={[styles.section, { color: theme.text }]}>
          In the book
        </Text>
        <View style={[styles.group, { backgroundColor: theme.card }]}>
          {keyed.map((s, i) => {
            const on = !left.has(s.key);
            return (
              <Pressable
                key={s.key ?? 'none'}
                onPress={() => toggle(s.key)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={[styles.item, i > 0 && { borderTopColor: theme.border, borderTopWidth: StyleSheet.hairlineWidth }]}
              >
                <View style={[styles.swatch, { backgroundColor: s.paper }]} />
                <Text style={[styles.itemName, { color: theme.text }]} numberOfLines={1}>
                  {s.name}
                </Text>
                <Text style={[styles.itemCount, { color: theme.textMuted }]}>{s.prompts.length}</Text>
                <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? theme.text : theme.textMuted} />
              </Pressable>
            );
          })}
          {keyed.length === 0 && <Text style={[styles.empty, { color: theme.textMuted }]}>Save a few prompts first, and they’ll make a book.</Text>}
        </View>

        {name ? (
          <View style={[styles.group, styles.nameRow, { backgroundColor: theme.card }]}>
            <View style={styles.flex}>
              <Text style={[styles.itemName, { color: theme.text }]}>Show my name</Text>
              <Text style={[styles.note, { color: theme.textMuted }]}>On the cover, as “{name}”</Text>
            </View>
            <AppSwitch theme={theme} value={showName} onChange={setShowName} label="Show my name" />
          </View>
        ) : null}

        {patron ? (
          <View style={[styles.group, styles.nameRow, name ? styles.follows : null, { backgroundColor: theme.card }]}>
            <View style={styles.flex}>
              <Text style={[styles.itemName, { color: theme.text }]}>Show my badge</Text>
              <Text style={[styles.note, { color: theme.textMuted }]}>{signed ? 'On the cover, beside your name' : 'On the cover'}</Text>
            </View>
            <AppSwitch theme={theme} value={showBadge} onChange={setShowBadge} label="Show my badge" />
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: insets.bottom + 12, backgroundColor: theme.bg }]}>
        <Tap
          onPress={make}
          disabled={busy || (access === 'open' && count === 0)}
          accessibilityLabel="Make the book"
          style={[styles.make, { backgroundColor: theme.primary }, (busy || (access === 'open' && count === 0)) && styles.dim]}
        >
          <Ionicons name="book-outline" size={19} color={theme.primaryText} />
          <Text style={[styles.makeText, { color: theme.primaryText }]}>
            {access !== 'open' ? 'Get the book with Premium' : busy ? 'Making the book…' : count === 0 ? 'Pick a category' : 'Make the book'}
          </Text>
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, gap: 10 },
  cover: { borderRadius: 26, padding: 22, paddingTop: 26, gap: 6 },
  fan: { flexDirection: 'row', height: 74, alignItems: 'flex-end', marginBottom: 14, paddingLeft: 6 },
  leaf: { width: 44, height: 60, borderRadius: 10, marginRight: -14, boxShadow: '0 4px 10px rgba(17,20,24,0.18)' },
  title: { fontFamily: fonts.head, fontSize: font.largeTitle, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8, padding: 0 },
  meta: { fontSize: font.footnote, lineHeight: 19, fontWeight: '600' },
  section: { fontFamily: fonts.head, fontSize: font.title, fontWeight: '800', marginTop: 14 },
  group: { borderRadius: 20, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16 },
  swatch: { width: 22, height: 22, borderRadius: 11 },
  itemName: { flex: 1, fontSize: font.body, fontWeight: '700' },
  itemCount: { fontSize: font.footnote, fontWeight: '600' },
  empty: { padding: 16, fontSize: font.footnote },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, marginTop: 6 },
  // The group's own gap is enough between the two switches.
  follows: { marginTop: 0 },
  signed: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 4 },
  shrink: { flexShrink: 1 },
  flex: { flex: 1 },
  note: { fontSize: font.footnote },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12 },
  make: { flexDirection: 'row', gap: 8, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  makeText: { fontSize: font.body, fontWeight: '800' },
  dim: { opacity: 0.55 },
});
