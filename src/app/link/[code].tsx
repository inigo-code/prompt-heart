import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionSheet } from '@/components/ActionSheet';
import { Text } from '@/components/AppText';
import { PromptText } from '@/components/PromptText';
import { Tap } from '@/components/Tap';
import { useToast } from '@/components/Toast';
import { joinSteps } from '@/lib/chain';
import { codeFrom, fetchPage } from '@/lib/shareLinks';
import type { SharedPage } from '@/lib/shareLinks';
import { font, fonts, useTheme } from '@/lib/theme';
import { FOLDER_COLORS, usePromptStore } from '@/store/PromptStore';
import { supabase } from '@/sync/supabase';

const REASONS = ['Spam or advertising', 'Hateful or harassing', 'Sexual content', 'Dangerous or illegal', 'Someone else’s work', 'Something else'];

type State = { phase: 'loading' } | { phase: 'gone' } | { phase: 'error' } | { phase: 'ready'; page: SharedPage };

/**
 * A shared page opened in the app (promptnotes://link/<code>, from the page's "Save to Prompt Heart"). Saving it is
 * free for everyone; only making links is Premium.
 */
export default function SharedLinkScreen() {
  const params = useLocalSearchParams<{ code: string }>();
  const code = codeFrom(params.code ?? '');
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { folders, createFolder, createPrompt } = usePromptStore();
  const [state, setState] = useState<State>(code && supabase ? { phase: 'loading' } : { phase: 'gone' });
  const [open, setOpen] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    if (!code || !supabase) return;
    let live = true;
    fetchPage(supabase, code).then(
      (page) => live && setState(page ? { phase: 'ready', page } : { phase: 'gone' }),
      () => live && setState({ phase: 'error' }),
    );
    return () => {
      live = false;
    };
  }, [code]);

  const saveAll = (page: SharedPage) => {
    let folderId: string | null = null;
    if (page.kind === 'folder') {
      const same = folders.find((f) => !f.rules && f.name.trim().toLowerCase() === page.title.trim().toLowerCase());
      folderId = same?.id ?? createFolder(page.title, FOLDER_COLORS[folders.length % FOLDER_COLORS.length]).id;
    }
    for (const p of [...page.prompts].reverse()) {
      const steps = p.steps?.map((s) => ({ title: s.title, body: s.body }));
      createPrompt({ title: p.title, body: steps ? joinSteps(steps) : p.body, tags: p.tags, folderId, ...(steps ? { steps } : {}) });
    }
    setSaved(true);
    toast(page.prompts.length === 1 ? 'Saved to your prompts' : `Saved ${page.prompts.length} prompts${page.kind === 'folder' ? ` in ${page.title}` : ''}`);
  };

  const copy = async (text: string) => {
    try {
      await Clipboard.setStringAsync(text);
      toast('Copied to clipboard');
    } catch {
      toast("Couldn't copy that. Try again.");
    }
  };

  const report = async (reason: string) => {
    if (!code || !supabase) return;
    const { error } = await supabase.rpc('report_link', { p_code: code, p_reason: reason });
    toast(error ? "Couldn't send that. Try again later." : 'Thanks. The page will be checked.');
  };

  if (state.phase !== 'ready') {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        {state.phase === 'loading' ? (
          <ActivityIndicator color={theme.textMuted} />
        ) : (
          <>
            <Ionicons name={state.phase === 'error' ? 'cloud-offline-outline' : 'link-outline'} size={40} color={theme.textMuted} />
            <Text style={[styles.centerText, { color: theme.text }]}>
              {state.phase === 'error' ? 'Couldn’t reach the page. Check the connection and try again.' : 'This page isn’t shared any more.'}
            </Text>
          </>
        )}
      </View>
    );
  }

  const { page } = state;
  return (
    <>
      <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 110 }]}>
        <Text style={[styles.kicker, { color: theme.textMuted }]}>
          {page.prompts.length === 1 ? '1 prompt' : `${page.prompts.length} prompts`}
          {page.author ? ` by ${page.author}` : ''}
        </Text>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          {page.title}
        </Text>

        {page.prompts.map((p, i) => {
          const expanded = open === i || page.prompts.length === 1;
          return (
            <View key={i} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Pressable onPress={() => setOpen(expanded ? null : i)} accessibilityRole="button" accessibilityState={{ expanded }} style={styles.cardHead}>
                <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={expanded ? undefined : 2}>
                  {p.title}
                </Text>
                {page.prompts.length > 1 && <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={theme.textMuted} />}
              </Pressable>
              {p.steps && <Text style={[styles.meta, { color: theme.textMuted }]}>A chain of {p.steps.length} steps</Text>}
              {expanded && <PromptText body={p.body} theme={theme} compact />}
              {expanded && (
                <Pressable
                  onPress={() => copy(p.body)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.copy, { borderColor: `${theme.textMuted}66` }, pressed && { backgroundColor: theme.chip }]}
                >
                  <Ionicons name="copy-outline" size={16} color={theme.text} />
                  <Text style={[styles.copyText, { color: theme.text }]}>Copy</Text>
                </Pressable>
              )}
            </View>
          );
        })}

        <Pressable onPress={() => setReporting(true)} accessibilityRole="button" hitSlop={8} style={styles.reportLink}>
          <Text style={[styles.report, { color: theme.textMuted }]}>Report this page</Text>
        </Pressable>
      </ScrollView>

      <View style={[styles.bar, { backgroundColor: theme.bg, paddingBottom: insets.bottom + 12 }]}>
        <Tap
          onPress={() => (saved ? router.replace('/') : saveAll(page))}
          accessibilityLabel={saved ? 'See your prompts' : 'Save to my prompts'}
          style={[styles.save, { backgroundColor: theme.primary }]}
        >
          <Ionicons name={saved ? 'checkmark' : 'download-outline'} size={20} color={theme.primaryText} />
          <Text style={[styles.saveText, { color: theme.primaryText }]}>{saved ? 'Saved. See your prompts' : page.prompts.length === 1 ? 'Save to my prompts' : `Save all ${page.prompts.length}`}</Text>
        </Tap>
      </View>

      <ActionSheet
        visible={reporting}
        title="What’s wrong with this page?"
        onClose={() => setReporting(false)}
        actions={REASONS.map((r) => ({ label: r, icon: 'flag-outline' as const, onPress: () => report(r) }))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 32 },
  centerText: { fontSize: font.body, textAlign: 'center', lineHeight: 22 },
  content: { padding: 16, gap: 12 },
  kicker: { fontSize: font.footnote, fontWeight: '700' },
  title: { fontFamily: fonts.head, fontSize: font.largeTitle, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8, marginBottom: 4 },
  card: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 8 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { flex: 1, fontSize: font.headline, fontWeight: '800' },
  meta: { fontSize: font.footnote },
  copy: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 40, borderRadius: 20, borderWidth: 1, paddingHorizontal: 14 },
  copyText: { fontSize: font.footnote, fontWeight: '700' },
  reportLink: { alignSelf: 'center', paddingVertical: 10 },
  report: { fontSize: font.footnote, fontWeight: '600', textDecorationLine: 'underline' },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12 },
  save: { flexDirection: 'row', gap: 8, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontSize: font.body, fontWeight: '800' },
});
