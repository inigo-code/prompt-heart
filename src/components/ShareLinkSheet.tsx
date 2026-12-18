import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/AppText';
import { AppSwitch } from '@/components/SettingsUI';
import { Sheet } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { useToast } from '@/components/Toast';
import { deleteLink, findLink, linkLabel, linkUrl, makeLink, updateLink } from '@/lib/shareLinks';
import type { LinkKind, MyLink } from '@/lib/shareLinks';
import { font, fonts, paperFor, paperTheme } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import { useProfile } from '@/profile/ProfileProvider';
import type { Prompt } from '@/store/types';
import { supabase } from '@/sync/supabase';
import { useSync } from '@/sync/SyncProvider';

type Props = {
  theme: Theme;
  kind: LinkKind;
  sourceId: string;
  /** The prompt's title, or the category's name. */
  title: string;
  /** What the page shows: the prompt, or the category's prompts, as they are now. */
  prompts: Prompt[];
  /** The category's colour, for the preview's paper. */
  color?: string;
  onClose: () => void;
};

type State = { phase: 'loading' } | { phase: 'none' } | { phase: 'ready'; link: MyLink } | { phase: 'error' };

/**
 * Premium: a prompt or a category as a read-only page (the board's drawing, after Canva and Linktree): what people
 * will see, the link with Copy, "Show my name", and a switch that takes the page down.
 */
export function ShareLinkSheet({ theme, kind, sourceId, title, prompts, color, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { user } = useSync();
  const profile = useProfile();
  const [open, setOpen] = useState(true);
  const [state, setState] = useState<State>({ phase: 'loading' });
  const [showName, setShowName] = useState(true);
  const [busy, setBusy] = useState(false);
  const signIn = useRef(false);
  // Only a name they set on their profile, never the greeting's stand-in from the email address.
  const name = profile.name.trim() || null;
  const client = user ? supabase : null;

  useEffect(() => {
    if (!client) return;
    let live = true;
    findLink(client, kind, sourceId).then(
      (link) => {
        if (!live) return;
        setState(link ? { phase: 'ready', link } : { phase: 'none' });
        if (link) setShowName(!!link.author);
      },
      () => live && setState({ phase: 'error' }),
    );
    return () => {
      live = false;
    };
  }, [client, kind, sourceId]);

  const run = async (work: () => Promise<MyLink | null>, done?: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const link = await work();
      setState(link ? { phase: 'ready', link } : { phase: 'none' });
      if (done) toast(done);
    } catch {
      toast("Couldn't reach the server. Check the connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const author = showName ? name : null;
  const make = () => client && void run(() => makeLink(client, kind, sourceId, title, prompts, author));
  const refresh = (link: MyLink) => client && void run(() => updateLink(client, link.code, { title, prompts }), 'The page shows the prompts as they are now');
  const setOn = (link: MyLink, isOn: boolean) => {
    if (client) void run(() => updateLink(client, link.code, { isOn }), isOn ? 'The page is back up' : 'The page is down. The link shows nothing now.');
  };
  const setName = (link: MyLink | null, shown: boolean) => {
    setShowName(shown);
    if (link && client) void run(() => updateLink(client, link.code, { author: shown ? name : null }));
  };
  const remove = (link: MyLink) => client && void run(async () => (await deleteLink(client, link.code), null), 'Deleted the link');
  const copyLink = async (link: MyLink) => {
    try {
      await Clipboard.setStringAsync(linkUrl(link.code));
      toast('Copied the link');
    } catch {
      toast("Couldn't copy that. Try again.");
    }
  };
  const share = (link: MyLink) => Share.share({ message: `${title}\n${linkUrl(link.code)}` }, { dialogTitle: 'Share link' }).catch(() => {});

  const paper = color ? paperFor(color) : null;
  const t = paper ? paperTheme(theme, paper) : theme;
  const count = prompts.length;
  const link = state.phase === 'ready' ? state.link : null;

  return (
    <Sheet
      visible={open}
      onClose={() => setOpen(false)}
      onClosed={() => {
        onClose();
        if (signIn.current) router.push('/account');
      }}
      style={[styles.sheet, { backgroundColor: theme.card, paddingBottom: insets.bottom + 16 }]}
      handle={<View style={[styles.grabber, { backgroundColor: theme.border }]} />}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
            Share as a link
          </Text>
          <Text style={[styles.lead, { color: theme.textMuted }]}>Anyone with the link can read and save it</Text>
        </View>

        {/* What people will see. */}
        <View style={[styles.preview, { backgroundColor: paper ?? theme.bg }]}>
          {kind === 'folder' && (
            <View style={[styles.chip, { backgroundColor: t.chip }]}>
              <Text style={[styles.chipText, { color: t.text }]}>{title}</Text>
            </View>
          )}
          <Text style={[styles.previewTitle, { color: t.text }]} numberOfLines={2}>
            {kind === 'folder' ? `My ${title.toLowerCase()} prompts` : title || 'Untitled'}
          </Text>
          <Text style={[styles.previewMeta, { color: t.textMuted }]}>
            {count === 1 ? '1 prompt' : `${count} prompts`}
            {showName && name ? ` by ${name}` : ''}
          </Text>
        </View>

        {!client ? (
          <>
            <Text style={[styles.body, { color: theme.text }]}>
              Links live on your account, so you can switch one off from any phone. Sign in to make one.
            </Text>
            <Tap
              onPress={() => {
                signIn.current = true;
                setOpen(false);
              }}
              accessibilityLabel="Sign in"
              style={[styles.primary, { backgroundColor: theme.primary }]}
            >
              <Text style={[styles.primaryText, { color: theme.primaryText }]}>Sign in</Text>
            </Tap>
          </>
        ) : state.phase === 'loading' ? (
          <ActivityIndicator color={theme.textMuted} style={styles.loading} />
        ) : state.phase === 'error' ? (
          <Text style={[styles.body, { color: theme.textMuted }]}>Couldn&apos;t reach the server. Check the connection and open this again.</Text>
        ) : (
          <>
            {link && (
              <View style={[styles.linkRow, { backgroundColor: theme.bg, borderColor: theme.border }]}>
                <Ionicons name="link" size={18} color={theme.textMuted} />
                <Text style={[styles.linkText, { color: link.isOn ? theme.text : theme.textMuted }]} numberOfLines={1} selectable>
                  {linkLabel(link.code)}
                </Text>
                <Pressable onPress={() => copyLink(link)} accessibilityRole="button" accessibilityLabel="Copy the link" style={({ pressed }) => [styles.copy, { backgroundColor: theme.chip }, pressed && { transform: [{ scale: 0.95 }] }]}>
                  <Text style={[styles.copyText, { color: theme.text }]}>Copy</Text>
                </Pressable>
              </View>
            )}
            {link?.hidden && (
              <Text style={[styles.body, { color: theme.danger }]}>
                People reported this page, so it&apos;s down until it&apos;s checked. If that&apos;s a mistake, use Report a problem in Settings.
              </Text>
            )}

            <Row theme={theme} label="Show my name" note={name ? `As “${name}”` : 'Add a name on your profile first'}>
              <AppSwitch theme={theme} label="Show my name" value={showName && !!name} disabled={!name || busy} onChange={(v) => setName(link, v)} />
            </Row>
            {link && (
              <Row theme={theme} label={link.isOn ? 'Link is on' : 'Link is off'} note={link.isOn ? 'Switch off to take the page down' : 'The page shows nothing while it’s off'}>
                <AppSwitch theme={theme} label="Link is on" value={link.isOn} disabled={busy} onChange={(v) => setOn(link, v)} />
              </Row>
            )}

            {link ? (
              <>
                <Tap onPress={() => share(link)} disabled={!link.isOn} accessibilityLabel="Share the link" style={[styles.primary, { backgroundColor: link.isOn ? theme.primary : theme.chip }]}>
                  <Ionicons name="share-social-outline" size={19} color={link.isOn ? theme.primaryText : theme.textMuted} />
                  <Text style={[styles.primaryText, { color: link.isOn ? theme.primaryText : theme.textMuted }]}>Share link</Text>
                </Tap>
                <View style={styles.quietRow}>
                  <Pressable onPress={() => refresh(link)} disabled={busy} accessibilityRole="button" hitSlop={8}>
                    <Text style={[styles.quiet, { color: theme.text }]}>Update the page</Text>
                  </Pressable>
                  <Pressable onPress={() => remove(link)} disabled={busy} accessibilityRole="button" hitSlop={8}>
                    <Text style={[styles.quiet, { color: theme.danger }]}>Delete the link</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <Tap onPress={make} disabled={busy} accessibilityLabel="Make the link" style={[styles.primary, { backgroundColor: theme.primary }]}>
                {busy ? <ActivityIndicator color={theme.primaryText} /> : <Ionicons name="link" size={19} color={theme.primaryText} />}
                <Text style={[styles.primaryText, { color: theme.primaryText }]}>Make the link</Text>
              </Tap>
            )}
            <Text style={[styles.fine, { color: theme.textMuted }]}>
              The page shows the words only, as they are when you share or update it. Pictures and notes to yourself stay on your phone.
            </Text>
          </>
        )}
      </ScrollView>
    </Sheet>
  );
}

function Row({ theme, label, note, children }: { theme: Theme; label: string; note: string; children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, { color: theme.text }]}>{label}</Text>
        <Text style={[styles.rowNote, { color: theme.textMuted }]}>{note}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { maxHeight: '90%', flexShrink: 1, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 20, paddingTop: 10 },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, marginBottom: 6 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: 16, paddingBottom: 8 },
  title: { fontFamily: fonts.head, fontSize: font.title2 + 2, lineHeight: 32, fontWeight: '800', letterSpacing: -0.6 },
  lead: { fontSize: font.body, marginTop: 2 },
  preview: { borderRadius: 22, padding: 18, gap: 6 },
  chip: { alignSelf: 'flex-start', height: 28, borderRadius: 14, paddingHorizontal: 12, justifyContent: 'center', marginBottom: 6 },
  chipText: { fontSize: font.footnote, fontWeight: '700' },
  previewTitle: { fontFamily: fonts.head, fontSize: font.title, lineHeight: 28, fontWeight: '800', letterSpacing: -0.3 },
  previewMeta: { fontSize: font.footnote, fontWeight: '600' },
  body: { fontSize: font.body, lineHeight: 22 },
  loading: { paddingVertical: 24 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, paddingLeft: 14, paddingRight: 6, height: 54 },
  linkText: { flex: 1, fontSize: font.footnote, fontWeight: '700' },
  copy: { height: 40, borderRadius: 20, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  copyText: { fontSize: font.footnote, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { fontSize: font.body, fontWeight: '700' },
  rowNote: { fontSize: font.footnote },
  primary: { flexDirection: 'row', gap: 8, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontSize: font.body, fontWeight: '800' },
  quietRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 },
  quiet: { fontSize: font.footnote, fontWeight: '700', paddingVertical: 6 },
  fine: { fontSize: font.caption, lineHeight: 18 },
});
