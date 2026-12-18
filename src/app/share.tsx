import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, router } from 'expo-router';
import { useShareIntentContext } from 'expo-share-intent';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/AppText';
import { KeyboardSafe } from '@/components/KeyboardSafe';
import { Chip } from '@/components/Chip';
import { useToast } from '@/components/Toast';
import { APP_NAME } from '@/lib/app';
import { shownError } from '@/lib/errors';
import { deleteLocalImage, saveImage } from '@/lib/images';
import { font, fonts, useTheme } from '@/lib/theme';
import { useVisibleFolders } from '@/lib/useAiApps';
import { plainFolders } from '@/lib/smart';
import { usePromptStore } from '@/store/PromptStore';

/** A short title from shared text: page title, else the first line. */
function suggestTitle(text: string, pageTitle?: string) {
  if (pageTitle) return pageTitle.slice(0, 80);
  const first = text.split('\n').find((l) => l.trim())?.trim() ?? '';
  return first.length > 60 ? `${first.slice(0, 57)}…` : first;
}

// Opened when text, a link or images are shared to the app from another app (see +native-intent.ts).
export default function ShareScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { createPrompt, ready } = usePromptStore();
  const folders = useVisibleFolders();
  const { hasShareIntent, shareIntent, resetShareIntent, error } = useShareIntentContext();

  const sharedText = [shareIntent.text, shareIntent.webUrl && !shareIntent.text?.includes(shareIntent.webUrl) ? shareIntent.webUrl : null]
    .filter(Boolean)
    .join('\n\n');
  const sharedImages = (shareIntent.files ?? []).filter((f) => f.mimeType?.startsWith('image/'));

  const [title, setTitle] = useState(() => suggestTitle(sharedText, shareIntent.meta?.title));
  const [body, setBody] = useState(sharedText);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // If the app was already open, the shared content can arrive after this screen first renders.
  const [filledFrom, setFilledFrom] = useState(sharedText);
  if (sharedText && sharedText !== filledFrom) {
    setFilledFrom(sharedText);
    setBody(sharedText);
    setTitle(suggestTitle(sharedText, shareIntent.meta?.title));
  }

  // Leaving with the back button also counts as handled; otherwise the layout would reopen this screen.
  const resetRef = useRef(resetShareIntent);
  useEffect(() => {
    resetRef.current = resetShareIntent;
  });
  useEffect(() => () => resetRef.current(), []);

  const done = () => {
    resetShareIntent();
    router.replace('/');
  };

  const save = async () => {
    setSaving(true);
    const images: string[] = [];
    try {
      for (const f of sharedImages) images.push(await saveImage(f.path));
      const prompt = createPrompt({ title: title.trim(), body, folderId, images });
      resetShareIntent();
      toast('Saved to ' + APP_NAME);
      router.replace({ pathname: '/prompt/[id]', params: { id: prompt.id } });
    } catch (e) {
      // Trying again saves them all afresh.
      images.forEach(deleteLocalImage);
      toast(shownError(e, "Couldn't save it. Try again."));
      setSaving(false);
    }
  };

  if (!hasShareIntent && !sharedText && sharedImages.length === 0) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <Stack.Screen options={{ title: 'Save to ' + APP_NAME }} />
        <Ionicons name="share-outline" size={36} color={theme.textMuted} />
        <Text style={[styles.muted, { color: theme.textMuted }]}>
          {error ? "Couldn't read what was shared. Try sharing it again." : `Nothing was shared. Use Share → ${APP_NAME} in another app.`}
        </Text>
        <Pressable
          onPress={() => router.replace('/')}
          accessibilityRole="button"
          style={({ pressed }) => [styles.homeBtn, { backgroundColor: theme.chip, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
        >
          <Text style={[styles.btnText, { color: theme.text }]}>Go to prompts</Text>
        </Pressable>
      </View>
    );
  }

  const empty = !body.trim() && !title.trim() && sharedImages.length === 0;
  // Opened cold from another app's Share: saving before your prompts are read would be lost when they load.
  const blocked = empty || !ready;

  return (
    <KeyboardSafe style={{ backgroundColor: theme.bg }}>
      <Stack.Screen options={{ title: 'Save to ' + APP_NAME }} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <TextInput
          value={title}
          onChangeText={(t) => setTitle(t.replace(/\n/g, ' '))}
          placeholder="Title"
          placeholderTextColor={theme.textMuted}
          multiline
          scrollEnabled={false}
          submitBehavior="blurAndSubmit"
          style={[styles.title, { color: theme.text }]}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          <Chip label="No category" theme={theme} active={folderId === null} onPress={() => setFolderId(null)} />
          {plainFolders(folders).map((f) => (
            <Chip key={f.id} label={f.name} theme={theme} active={folderId === f.id} onPress={() => setFolderId(f.id)} />
          ))}
        </ScrollView>

        {sharedImages.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            {sharedImages.map((f) => (
              <Image key={f.path} source={{ uri: f.path }} style={[styles.thumb, { backgroundColor: theme.chip }]} />
            ))}
          </ScrollView>
        )}

        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder="Prompt text"
          placeholderTextColor={theme.textMuted}
          style={[styles.body, { color: theme.text, backgroundColor: theme.card, borderColor: theme.border }]}
          multiline
          textAlignVertical="top"
        />

        <View style={styles.actions}>
          <Pressable
            onPress={done}
            accessibilityRole="button"
            style={({ pressed }) => [styles.secondary, { backgroundColor: theme.chip, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
          >
            <Text style={[styles.btnText, { color: theme.text }]}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={save}
            disabled={saving || blocked}
            accessibilityRole="button"
            accessibilityLabel="Save prompt"
            accessibilityState={{ disabled: saving || blocked, busy: saving }}
            style={({ pressed }) => [styles.primary, { backgroundColor: theme.primary, opacity: blocked ? 0.5 : pressed ? 0.8 : 1 }]}
          >
            {saving ? <ActivityIndicator color={theme.primaryText} /> : <Text style={[styles.btnText, { color: theme.primaryText }]}>Save prompt</Text>}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardSafe>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  muted: { fontSize: font.body, textAlign: 'center' },
  content: { padding: 20, gap: 16 },
  title: { fontFamily: fonts.head, fontSize: font.title2, fontWeight: '800', letterSpacing: -0.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  thumb: { width: 96, height: 96, borderRadius: 12 },
  body: { minHeight: 200, fontSize: font.body, lineHeight: 22, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 16 },
  actions: { flexDirection: 'row', gap: 10 },
  homeBtn: { height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  secondary: { flex: 1, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  primary: { flex: 2, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: font.body, fontWeight: '700' },
});
