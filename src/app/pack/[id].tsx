import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBadge } from '@/components/AppBadge';
import { Text } from '@/components/AppText';
import { Object3D } from '@/components/Object3D';
import { PremiumBadge } from '@/components/Premium';
import { openPremium, useExtraAccess } from '@/components/PremiumGate';
import { PromptText } from '@/components/PromptText';
import { Tap } from '@/components/Tap';
import { useToast } from '@/components/Toast';
import { LIBRARY_ID_PREFIX } from '@/library/prompts';
import { PACKS, monthName } from '@/library/packs';
import type { Pack, PackPrompt } from '@/library/packs';
import { aiApp, aiFolderId } from '@/lib/ai';
import { previewText } from '@/lib/format';
import { PAPER, paper as paperOf } from '@/lib/paper';
import { font, fonts, paperTheme, useTheme } from '@/lib/theme';
import { useCopyPrompt } from '@/lib/useCopyPrompt';
import { useSettings } from '@/settings/SettingsProvider';
import { usePromptStore } from '@/store/PromptStore';
import type { Prompt } from '@/store/types';

/** A pack prompt shaped like a prompt for the copy flow; it isn't stored. Library-style id, so typed answers are kept. */
const asPrompt = (pack: Pack, p: PackPrompt): Prompt => ({
  id: `${LIBRARY_ID_PREFIX}pack-${pack.id}-${p.id}`,
  title: p.title,
  body: p.body,
  folderId: null,
  tags: [],
  pinned: false,
  images: [],
  copyCount: 0,
  createdAt: 0,
  updatedAt: 0,
  lastCopiedAt: null,
  modifiedAt: 0,
  deletedAt: null,
});

/** A prompt's words without the <document>-style tags Claude's prompts use, for the line under its title. */
const withoutTags = (body: string) => body.replace(/<\/?[a-z]+[^<>]*>\s*/g, '');

/**
 * Premium: one pack, its cover in its own paper, then its prompts. Without Premium the titles and first lines show,
 * so it's clear what's inside; copying and saving open Premium. A power pack's prompts open in its AI and are saved in
 * that AI's category.
 */
export default function PackScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pack = PACKS.find((p) => p.id === id);
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const copy = useCopyPrompt();
  const access = useExtraAccess();
  const { settings } = useSettings();
  const { prompts, folders, createPrompt, createFolder } = usePromptStore();
  const [expanded, setExpanded] = useState<string | null>(null);
  const savedBodies = useMemo(() => new Set(prompts.map((p) => p.body.trim())), [prompts]);
  const open = access === 'open';

  if (!pack) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.bg }]}>
        <Text style={{ color: theme.textMuted }}>This pack isn’t here any more.</Text>
      </View>
    );
  }

  const app = aiApp(pack.app);
  // The AI's own category, when it's switched on in Settings and there.
  const appFolder = app && settings.aiApps[app.key] ? folders.find((f) => f.id === aiFolderId(app.key)) : undefined;
  const cover = paperOf(pack.paper);
  const ink = paperTheme(theme, cover);
  const unsaved = pack.prompts.filter((p) => !savedBodies.has(p.body.trim()));

  const save = (p: PackPrompt) => {
    const created = createPrompt({ title: p.title, body: p.body, tags: [pack.tag], ...(appFolder && { folderId: appFolder.id }) });
    toast(appFolder ? `Saved in ${appFolder.name}` : 'Saved to your prompts', { label: 'Edit', onPress: () => router.push({ pathname: '/prompt/[id]', params: { id: created.id } }) });
  };
  // Saving the whole pack files it in its AI's category, or one of its own name (an existing one with that name is used).
  const saveAll = () => {
    if (!open) return openPremium();
    if (!unsaved.length) return router.replace('/');
    const same = appFolder ?? folders.find((f) => !f.rules && f.name.trim().toLowerCase() === pack.title.toLowerCase());
    const folderId = same?.id ?? createFolder(pack.title, PAPER[pack.paper]).id;
    for (const p of [...unsaved].reverse()) createPrompt({ title: p.title, body: p.body, tags: [pack.tag], folderId });
    toast(`Saved ${unsaved.length} prompts in ${same?.name ?? pack.title}`);
  };

  return (
    <>
      <Stack.Screen options={{ title: '' }} />
      <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 110 }]}>
        <View style={[styles.cover, { backgroundColor: cover }]}>
          {app && (
            <View style={styles.coverBadge}>
              <AppBadge app={app} size={40} />
            </View>
          )}
          <Object3D name={pack.object} size={150} style={styles.coverObject} />
          <Text style={[styles.kicker, { color: ink.textMuted }]}>
            {pack.prompts.length} prompts · {monthName(pack.month)}
          </Text>
          <Text accessibilityRole="header" style={[styles.title, { color: ink.text }]}>
            {pack.title}
          </Text>
          <Text style={[styles.blurb, { color: ink.text }]}>{pack.blurb}</Text>
        </View>

        {pack.prompts.map((p) => {
          const isOpen = expanded === p.id;
          const saved = savedBodies.has(p.body.trim());
          return (
            <View key={p.id} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Pressable
                onPress={() => (open ? setExpanded(isOpen ? null : p.id) : openPremium())}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                accessibilityHint={open ? (isOpen ? 'Hides the prompt' : 'Shows the whole prompt') : 'Opens Premium'}
                style={styles.cardHead}
              >
                <View style={styles.flex}>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>{p.title}</Text>
                  {!isOpen && (
                    <Text style={[styles.preview, { color: theme.textMuted }]} numberOfLines={open ? 2 : 1}>
                      {previewText(withoutTags(p.body))}
                    </Text>
                  )}
                </View>
                {open ? <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={theme.textMuted} /> : <PremiumBadge theme={theme} />}
              </Pressable>
              {isOpen && p.tip && (
                <View style={styles.tip}>
                  <Ionicons name="bulb-outline" size={16} color={theme.textMuted} style={styles.tipIcon} />
                  <Text style={[styles.tipText, { color: theme.textMuted }]}>{p.tip}</Text>
                </View>
              )}
              {isOpen && <PromptText body={p.body} theme={theme} compact />}
              {isOpen && app && (
                <View style={styles.row}>
                  <Pressable
                    onPress={() => copy(asPrompt(pack, p), { openIn: app })}
                    accessibilityRole="button"
                    accessibilityLabel={`Copy and open in ${app.label}`}
                    style={({ pressed }) => [styles.btn, { backgroundColor: theme.primary }, pressed && styles.pressed]}
                  >
                    <AppBadge app={app} size={22} />
                    <Text style={[styles.btnText, { color: theme.primaryText }]}>Open in {app.label}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => copy(asPrompt(pack, p))}
                    accessibilityRole="button"
                    accessibilityLabel="Copy"
                    hitSlop={4}
                    style={({ pressed }) => [styles.round, { backgroundColor: theme.chip }, pressed && styles.pressed]}
                  >
                    <Ionicons name="copy-outline" size={18} color={theme.text} />
                  </Pressable>
                  <Pressable
                    onPress={() => !saved && save(p)}
                    disabled={saved}
                    accessibilityRole="button"
                    accessibilityLabel={saved ? 'Saved' : 'Save to my prompts'}
                    hitSlop={4}
                    style={({ pressed }) => [styles.round, { backgroundColor: theme.chip }, pressed && styles.pressed]}
                  >
                    <Ionicons name={saved ? 'checkmark' : 'bookmark-outline'} size={18} color={theme.text} />
                  </Pressable>
                </View>
              )}
              {isOpen && !app && (
                <View style={styles.row}>
                  <Pressable
                    onPress={() => copy(asPrompt(pack, p))}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.btn, { backgroundColor: theme.primary }, pressed && styles.pressed]}
                  >
                    <Ionicons name="copy-outline" size={16} color={theme.primaryText} />
                    <Text style={[styles.btnText, { color: theme.primaryText }]}>Copy</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => !saved && save(p)}
                    disabled={saved}
                    accessibilityRole="button"
                    accessibilityLabel={saved ? 'Saved' : 'Save to my prompts'}
                    style={({ pressed }) => [styles.btn, { backgroundColor: theme.chip }, pressed && styles.pressed]}
                  >
                    <Ionicons name={saved ? 'checkmark' : 'bookmark-outline'} size={16} color={theme.text} />
                    <Text style={[styles.btnText, { color: theme.text }]}>{saved ? 'Saved' : 'Save'}</Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      <View style={[styles.bar, { backgroundColor: theme.bg, paddingBottom: insets.bottom + 12 }]}>
        <Tap onPress={saveAll} accessibilityLabel={open ? 'Save the pack' : 'Open Premium'} style={[styles.save, { backgroundColor: theme.primary }]}>
          <Ionicons name={open ? (unsaved.length ? 'download-outline' : 'checkmark') : 'lock-open-outline'} size={19} color={theme.primaryText} />
          <Text style={[styles.saveText, { color: theme.primaryText }]}>
            {!open ? 'Get the packs with Premium' : unsaved.length === 0 ? 'All saved. See your prompts' : unsaved.length === pack.prompts.length ? `Save all ${unsaved.length}` : `Save the other ${unsaved.length}`}
          </Text>
        </Tap>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 12 },
  cover: { borderRadius: 28, padding: 22, paddingTop: 12, gap: 4, overflow: 'hidden', marginBottom: 6 },
  coverObject: { alignSelf: 'flex-end', marginRight: -10, marginBottom: -18 },
  kicker: { fontSize: font.footnote, fontWeight: '700' },
  title: { fontFamily: fonts.head, fontSize: font.display, lineHeight: 40, fontWeight: '800', letterSpacing: -1 },
  blurb: { fontSize: font.body, fontWeight: '600', lineHeight: 22 },
  card: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 10 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1, gap: 2 },
  cardTitle: { fontSize: font.headline, fontWeight: '800' },
  preview: { fontSize: font.footnote, lineHeight: 19 },
  coverBadge: { position: 'absolute', top: 22, left: 22 },
  tip: { flexDirection: 'row', gap: 8 },
  tipIcon: { marginTop: 1 },
  tipText: { flex: 1, fontSize: font.footnote, lineHeight: 19 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  round: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 42, borderRadius: 21, paddingHorizontal: 16 },
  btnText: { fontSize: font.footnote, fontWeight: '800' },
  pressed: { transform: [{ scale: 0.97 }] },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12 },
  save: { flexDirection: 'row', gap: 8, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontSize: font.body, fontWeight: '800' },
});
