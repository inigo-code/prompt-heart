import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentProps, ComponentRef, ReactNode } from 'react';
import { ActivityIndicator, Keyboard, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/AppText';
import { KeyboardSafe } from '@/components/KeyboardSafe';
import { ActionSheet } from '@/components/ActionSheet';
import { AppBadge } from '@/components/AppBadge';
import { Chip } from '@/components/Chip';
import { BlankMakerSheet } from '@/components/BlankMakerSheet';
import { FormatBar } from '@/components/FormatBar';
import { openPremium, useExtraAccess } from '@/components/PremiumGate';
import { ImageThumb } from '@/components/ImageThumb';
import { ImageViewer } from '@/components/ImageViewer';
import { ChainLabel, ChainSteps } from '@/components/ChainSteps';
import { PromptText } from '@/components/PromptText';
import { ShareLinkSheet } from '@/components/ShareLinkSheet';
import { chainSteps } from '@/lib/chain';
import { openStep, restartChain, stepCopied, useChainRun } from '@/lib/chainRun';
import { useToast } from '@/components/Toast';
import { shownError } from '@/lib/errors';
import { applyFormat, formatStamp } from '@/lib/format';
import type { FormatKind, Selection } from '@/lib/format';
import { deleteLocalImage, imagesSupported, pickImages } from '@/lib/images';
import { blankLabel, estimateTokens, extractVariables } from '@/lib/templates';
import { font, fonts, paperFor, paperTheme, shadow, useTheme, visibleOn } from '@/lib/theme';
import { createUndo, textChange } from '@/lib/undo';
import type { UndoKind } from '@/lib/undo';
import { useEnabledAiApps, useLaunchApp, useVisibleFolders } from '@/lib/useAiApps';
import { plainFolders } from '@/lib/smart';
import { canShare, useCopyPrompt, useSharePrompt } from '@/lib/useCopyPrompt';
import { useSettings } from '@/settings/SettingsProvider';
import { useHistory } from '@/store/HistoryProvider';
import { normalizeTag, usePromptStore } from '@/store/PromptStore';
import type { PromptDraft } from '@/store/types';

type TextDraft = Omit<PromptDraft, 'images'>;
type Typed = Pick<TextDraft, 'title' | 'body'>;

// Wait for saved data before setting up the editor, so a cold start straight into a prompt
// (deep link or restored route) doesn't begin from an empty draft and overwrite the text.
export default function PromptEditorScreen() {
  const { ready } = usePromptStore();
  const theme = useTheme();
  if (!ready) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.bg }]}>
        <ActivityIndicator color={theme.textMuted} />
      </View>
    );
  }
  return <PromptEditor />;
}

function PromptEditor() {
  const params = useLocalSearchParams<{ id: string; folderId?: string; copy?: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { settings } = useSettings();
  const store = usePromptStore();
  const copy = useCopyPrompt();
  const share = useSharePrompt();
  const history = useHistory();
  // One version is saved per editing session (each time editing starts, or the screen comes back into view),
  // right before the first change to the text.
  const snapped = useRef(false);
  // A prompt made in this editor has no earlier text to keep, so its first letters aren't saved as a version.
  const createdHere = useRef(false);
  const aiApps = useEnabledAiApps();
  const folders = useVisibleFolders();

  // A new prompt only gets an id once there's content, so backing out leaves nothing behind.
  const [id, setId] = useState<string | null>(params.id === 'new' ? null : params.id);
  const existing = id ? store.getPrompt(id) : undefined;

  const [edited, setDraft] = useState<TextDraft>(() => ({
    title: existing?.title ?? '',
    body: existing?.body ?? '',
    folderId: existing?.folderId ?? params.folderId ?? null,
    tags: existing?.tags ?? [],
    pinned: existing?.pinned ?? false,
  }));
  const [tagInput, setTagInput] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  // An image waiting for "Remove it?": the file is deleted from the phone and the account, with no undo.
  const [removingImage, setRemovingImage] = useState<string | null>(null);
  const [attaching, setAttaching] = useState(false);
  // Moved to Trash from here: the screen is on its way out, so it doesn't turn into "no longer exists" first.
  const [trashedHere, setTrashedHere] = useState(false);
  // Saved prompts open read-only so a stray tap can't change them; Edit switches to the editor.
  const [editing, setEditing] = useState(params.id === 'new');
  // Reading shows the saved prompt, so text synced from another device appears here, and Edit starts from it.
  const draft: TextDraft =
    !editing && existing
      ? { title: existing.title, body: existing.body, folderId: existing.folderId, tags: existing.tags, pinned: existing.pinned }
      : edited;
  const [undo] = useState(() =>
    createUndo<Typed>({ title: draft.title, body: draft.body }, { same: (a, b) => a.title === b.title && a.body === b.body }),
  );
  const [undoable, setUndoable] = useState({ canUndo: false, canRedo: false });
  // The field typed in last, and whether the current undo step already has a word in it.
  const burst = useRef<{ field: keyof Typed | null; word: boolean }>({ field: null, word: false });
  const syncUndo = () => setUndoable({ canUndo: undo.canUndo(), canRedo: undo.canRedo() });
  const bodyRef = useRef<ComponentRef<typeof TextInput>>(null);
  // Where formatting applies: the body's last selection (the end of the text until it's focused).
  const selectionRef = useRef<Selection>({ start: draft.body.length, end: draft.body.length });
  const [selection, setSelection] = useState<Selection | undefined>();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // While typing at the end of a long prompt, keep the last line in view above the keyboard.
  const followCaret = () => {
    if (editing && bodyRef.current?.isFocused() && selectionRef.current.end >= draft.body.length) scrollRef.current?.scrollToEnd({ animated: false });
  };

  // Images are edited straight in the store (they aren't typed), so read them from there.
  const prompt = id ? store.getPrompt(id) : undefined;
  const images = prompt?.images ?? [];
  const launchApp = useLaunchApp(draft.folderId);
  const folder = folders.find((f) => f.id === draft.folderId);

  // Opened from the home-screen widget to fill in a prompt's blanks: start the copy straight away, once.
  const copyOnOpen = useRef(params.copy === '1');
  useEffect(() => {
    if (!copyOnOpen.current || !prompt) return;
    copyOnOpen.current = false;
    copy(prompt);
  }, [prompt, copy]);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const change = (patch: Partial<TextDraft>) => {
    if (id && !snapped.current && (patch.title !== undefined || patch.body !== undefined)) {
      history.snapshot(id);
      snapped.current = true;
    }
    const next = { ...draft, ...patch };
    setDraft(next);
    if (id) store.updatePrompt(id, patch);
    else if (next.title.trim() || next.body.trim()) {
      createdHere.current = true;
      snapped.current = true;
      setId(store.createPrompt(next).id);
    }
  };

  // Undo steps: a word of typing (with the spaces after it), a paste, or one format button press.
  // Moving to the other field always starts a new step.
  const type = (patch: Partial<Typed>, kind: UndoKind = 'typing') => {
    const field: keyof Typed = patch.body !== undefined ? 'body' : 'title';
    const before = draft[field];
    const { start, inserted, removed } = textChange(before, patch[field] ?? before);
    // Pastes and typing over a selection are a step of their own.
    const step: UndoKind = kind === 'typing' && (inserted.length > 1 || (inserted && removed)) ? 'action' : kind;
    const letter = inserted.length === 1 && /\S/.test(inserted);
    const newWord = letter && burst.current.word && /\s/.test(before[start - 1] ?? '');
    if (field !== burst.current.field || (step === 'typing' && newWord)) undo.breakBurst();
    change(patch);
    const fresh = undo.record({ title: patch.title ?? draft.title, body: patch.body ?? draft.body }, Date.now(), step);
    burst.current = { field, word: (fresh ? false : burst.current.word) || letter };
    syncUndo();
  };

  const stepBack = (to: Typed | null) => {
    if (!to) return;
    const patch: Partial<Typed> = {};
    if (to.title !== draft.title) patch.title = to.title;
    if (to.body !== draft.body) patch.body = to.body;
    change(patch);
    burst.current = { field: null, word: false };
    syncUndo();
    // Put the caret where the text changed rather than at the end.
    if (patch.body !== undefined) {
      const { start, inserted } = textChange(draft.body, patch.body);
      const at = { start: start + inserted.length, end: start + inserted.length };
      selectionRef.current = at;
      setSelection(at);
    }
  };

  // Premium's smart blanks: the maker puts its blank where the cursor was, over any selected words.
  const access = useExtraAccess();
  const [maker, setMaker] = useState<{ selected: string } | null>(null);
  const smartBlank = () => {
    if (access !== 'open') return openPremium();
    const { start, end } = selectionRef.current;
    Keyboard.dismiss();
    setMaker({ selected: draft.body.slice(start, end) });
  };
  const insertBlank = (text: string) => {
    const { start, end } = selectionRef.current;
    type({ body: draft.body.slice(0, start) + text + draft.body.slice(end) }, 'action');
    bodyRef.current?.focus();
  };

  const format = (kind: FormatKind) => {
    const next = applyFormat(draft.body, selectionRef.current, kind);
    type({ body: next.text }, 'action');
    selectionRef.current = next.selection;
    setSelection(next.selection);
    bodyRef.current?.focus();
  };

  // A chain shows as its steps, except on phones that don't offer Premium, where it reads as the one prompt it also is.
  const steps = prompt && access !== 'hidden' ? chainSteps(prompt) : null;
  const run = useChainRun(steps && id ? id : undefined);
  const copyStep = () => {
    if (!prompt || !steps || !id) return;
    const allDone = steps.every((_, i) => run.copiedAt[i] != null);
    if (allDone && run.current === steps.length - 1) {
      restartChain(id);
      return;
    }
    const i = run.current;
    // Same prompt id, so the steps share their typed answers; the sheet names the step.
    copy({ ...prompt, title: `Step ${i + 1} of ${steps.length}: ${steps[i].title}`, body: steps[i].body }, { onCopied: () => stepCopied(id, i, steps.length) });
  };

  const [linking, setLinking] = useState(false);

  const startEditing = () => {
    // A chain is edited step by step on its own screen.
    if (steps && access === 'open' && id) {
      router.push({ pathname: '/chain/[id]', params: { id } });
      return;
    }
    // Text that arrived from sync while reading is what gets edited, so old undo steps no longer apply.
    if (draft.title !== edited.title || draft.body !== edited.body) {
      undo.reset({ title: draft.title, body: draft.body });
      setUndoable({ canUndo: false, canRedo: false });
      selectionRef.current = { start: draft.body.length, end: draft.body.length };
    }
    setDraft(draft);
    setEditing(true);
    // Each time editing starts is a new session: the text as it stands is kept before the first change.
    snapped.current = false;
  };

  const finishEditing = () => {
    // The tag field goes away with the editor, before its blur could add what's in it.
    if (tagInput.trim()) addTag();
    Keyboard.dismiss();
    if (!id) leave();
    else setEditing(false);
  };

  // A prompt cleared out completely is removed for good rather than sent to Trash.
  const latest = useRef({ id, draft, images, tagInput });
  useEffect(() => {
    latest.current = { id, draft, images, tagInput };
  });
  useEffect(
    () => () => {
      const { id: lastId, draft: d, images: imgs, tagInput: halfTag } = latest.current;
      // Only a prompt that's still here: one that never existed (an old link) or is already gone has nothing to remove.
      const live = lastId !== null && store.sync.getSnapshot().prompts.some((p) => p.id === lastId && p.deletedAt === null);
      if (live && !d.title.trim() && !d.body.trim() && imgs.length === 0) store.purgePrompt(lastId);
      // Leaving with a tag still in its box keeps it, like tapping out of the box does.
      else if (live && normalizeTag(halfTag) && !d.tags.includes(normalizeTag(halfTag))) store.updatePrompt(lastId, { tags: [...d.tags, normalizeTag(halfTag)] });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const getSnapshot = store.sync.getSnapshot;
  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      const p = getSnapshot().prompts.find((x) => x.id === id);
      // Only when the saved text differs (a version was restored): this also runs when a new
      // prompt gets its id on the first letter, and resetting then would lose that undo step.
      const d = latest.current.draft;
      if (p && (d.title !== p.title || d.body !== p.body)) {
        setDraft({ ...d, title: p.title, body: p.body });
        undo.reset({ title: p.title, body: p.body });
        setUndoable({ canUndo: false, canRedo: false });
      }
      // Getting the new prompt's id runs this too; that isn't a new editing session.
      if (createdHere.current) createdHere.current = false;
      else snapped.current = false;
    }, [id, getSnapshot, undo]),
  );

  const addTags = (raw: string[]) => {
    const fresh = raw.map(normalizeTag).filter((t, i, all) => t && !draft.tags.includes(t) && all.indexOf(t) === i);
    if (fresh.length) change({ tags: [...draft.tags, ...fresh] });
  };

  // Commas and spaces finish a tag; this also handles pasting "a, b c" in one go.
  const onTagText = (v: string) => {
    const parts = v.split(/[,\s]+/);
    const rest = parts.pop() ?? '';
    addTags(parts);
    setTagInput(rest);
  };

  const addTag = () => {
    addTags([tagInput]);
    setTagInput('');
  };

  const attach = async () => {
    setAttaching(true);
    try {
      const ids = await pickImages();
      if (ids.length === 0) return;
      if (id) store.attachImages(id, ids);
      else {
        createdHere.current = true;
        snapped.current = true;
        setId(store.createPrompt({ ...draft, images: ids }).id);
      }
    } catch (e) {
      toast(shownError(e, "Couldn't add that image. Try another one."));
    } finally {
      setAttaching(false);
    }
  };

  const removeImage = (imageId: string) => {
    if (id && store.removeImage(id, imageId)) deleteLocalImage(imageId);
  };

  const words = draft.body.trim() ? draft.body.trim().split(/\s+/).length : 0;
  const variables = extractVariables(draft.body);

  // A saved prompt that isn't here (deleted, or an old link from the widget): typing into it would go nowhere.
  if (params.id !== 'new' && !existing && !trashedHere) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.bg }]}>
        <Text style={{ color: theme.textMuted }}>This prompt no longer exists.</Text>
      </View>
    );
  }

  // Read view: the whole screen takes the folder's paper, ink on colour (DESIGN.md). Editing keeps the plain ground.
  const paper = !editing && folder ? paperFor(folder.color) : null;
  const ui = paper ? paperTheme(theme, paper) : theme;

  return (
    <KeyboardSafe style={{ backgroundColor: ui.bg }} onKeyboardShown={followCaret}>
      {paper && <StatusBar style="dark" />}
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: ui.bg },
          headerTintColor: ui.text,
          contentStyle: { backgroundColor: ui.bg },
          headerRight: () => (
            <View style={styles.headerActions}>
              <Pressable style={styles.headerBtn} accessibilityLabel={draft.pinned ? 'Unpin' : 'Pin'} onPress={() => change({ pinned: !draft.pinned })}>
                <Ionicons name={draft.pinned ? 'pin' : 'pin-outline'} size={22} color={draft.pinned ? ui.accentInk : ui.text} />
              </Pressable>
              <Pressable style={styles.headerBtn} accessibilityLabel="More" disabled={!id} onPress={() => setMenuOpen(true)}>
                <Ionicons name="ellipsis-horizontal" size={22} color={id ? ui.text : ui.textMuted} />
              </Pressable>
              <Pressable
                hitSlop={8}
                onPress={editing ? finishEditing : startEditing}
                accessibilityRole="button"
                accessibilityLabel={editing ? 'Done editing' : 'Edit prompt'}
                style={({ pressed }) => [styles.editBtn, { backgroundColor: editing ? ui.accent : ui.chip, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
              >
                {!editing && <Ionicons name="create-outline" size={16} color={ui.text} />}
                <Text style={[styles.editText, { color: editing ? ui.accentText : ui.text }]}>{editing ? 'Done' : 'Edit'}</Text>
              </Pressable>
            </View>
          ),
        }}
      />

      {editing && (
        <FormatBar
          theme={ui}
          canUndo={undoable.canUndo}
          canRedo={undoable.canRedo}
          onUndo={() => stepBack(undo.undo())}
          onRedo={() => stepBack(undo.redo())}
          onFormat={format}
          onSmartBlank={access === 'hidden' ? undefined : smartBlank}
          smartLocked={access === 'locked'}
        />
      )}

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.content, { paddingBottom: prompt && !editing ? 24 : insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={followCaret}
      >
        {editing ? (
          <TextInput
            value={draft.title}
            onChangeText={(title) => type({ title: title.replace(/\n/g, ' ') })}
            placeholder="Title"
            placeholderTextColor={ui.textMuted}
            multiline
            scrollEnabled={false}
            submitBehavior="blurAndSubmit"
            style={[styles.title, { color: ui.text }]}
            autoFocus={params.id === 'new'}
          />
        ) : (
          <>
          {steps && <ChainLabel count={steps.length} theme={ui} />}
          <Text selectable accessibilityRole="header" style={[styles.title, { color: draft.title ? ui.text : ui.textMuted }]}>
            {draft.title || 'Untitled'}
          </Text>
          </>
        )}

        {editing && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={[styles.row, styles.bleedContent]}>
            <Chip label="No category" theme={ui} active={draft.folderId === null} onPress={() => change({ folderId: null })} />
            {/* Smart categories fill themselves, so a prompt is never filed in one. */}
            {plainFolders(folders).map((f) => (
              <Chip
                key={f.id}
                label={f.name}
                theme={ui}
                active={draft.folderId === f.id}
                onPress={() => change({ folderId: f.id })}
              />
            ))}
            <Chip label="+ New category" variant="action" theme={ui} onPress={() => router.push({ pathname: '/categories', params: { new: '1' } })} />
          </ScrollView>
        )}

        {launchApp && (
          <Pressable
            onPress={() => prompt && copy(prompt, { openIn: launchApp })}
            disabled={!prompt}
            accessibilityRole="button"
            accessibilityLabel={`Copy and open in ${launchApp.label}`}
            style={({ pressed }) => [
              styles.launch,
              { backgroundColor: ui.card, borderColor: ui.border, opacity: !prompt ? 0.5 : pressed ? 0.75 : 1 },
            ]}
          >
            <AppBadge app={launchApp} size={28} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.launchTitle, { color: ui.text }]}>Copy & open in {launchApp.label}</Text>
              <Text style={[styles.launchSub, { color: ui.textMuted }]}>
                {launchApp.prefills ? 'Opens with this prompt already typed in.' : 'Opens the app; just paste.'}
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={18} color={ui.text} />
          </Pressable>
        )}

        {(editing || draft.tags.length > 0 || folder) && (
          <View style={[styles.row, styles.wrap]}>
            {!editing && folder && (
              <View style={[styles.tag, styles.category, { backgroundColor: ui.card, borderColor: ui.border }]}>
                <View style={[styles.categoryDot, { backgroundColor: visibleOn(folder.color, ui.card) }]} />
                <Text style={[styles.folderName, { color: ui.text }]}>{folder.name}</Text>
              </View>
            )}
            {draft.tags.map((t) => (
              <Pressable
                key={t}
                disabled={!editing}
                onPress={() => change({ tags: draft.tags.filter((x) => x !== t) })}
                accessibilityLabel={editing ? `Remove tag ${t}` : `Tag ${t}`}
                hitSlop={{ top: 10, bottom: 10 }}
                style={[styles.tag, { backgroundColor: ui.chip }]}
              >
                <Text style={{ color: ui.textMuted, fontSize: font.footnote, fontWeight: '600' }}>#{t}</Text>
                {editing && <Ionicons name="close" size={13} color={ui.textMuted} />}
              </Pressable>
            ))}
            {editing && (
              <TextInput
                value={tagInput}
                onChangeText={onTagText}
                onSubmitEditing={addTag}
                onBlur={addTag}
                placeholder="+ tag"
                placeholderTextColor={ui.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                submitBehavior="submit"
                style={[styles.tagInput, { color: ui.text }]}
              />
            )}
          </View>
        )}

        {(images.length > 0 || (editing && imagesSupported)) && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={[styles.row, styles.bleedContent]}>
            {images.map((img) => (
              <Pressable key={img} onPress={() => setViewing(img)} accessibilityLabel="View image">
                <ImageThumb id={img} theme={ui} size={76} radius={12} />
              </Pressable>
            ))}
            {editing && imagesSupported && (
              <Pressable
                onPress={attach}
                disabled={attaching}
                accessibilityLabel="Attach image"
                style={[styles.addImage, { borderColor: ui.border, backgroundColor: ui.chip }]}
              >
                {attaching ? (
                  <ActivityIndicator color={ui.textMuted} />
                ) : (
                  <>
                    <Ionicons name="image-outline" size={20} color={ui.textMuted} />
                    <Text style={[styles.addImageText, { color: ui.textMuted }]}>{images.length ? 'Add' : 'Attach image'}</Text>
                  </>
                )}
              </Pressable>
            )}
          </ScrollView>
        )}

        {editing ? (
          <TextInput
            ref={bodyRef}
            value={draft.body}
            onChangeText={(body) => type({ body })}
            selection={selection}
            onSelectionChange={(e) => {
              selectionRef.current = e.nativeEvent.selection;
              if (selection) setSelection(undefined);
            }}
            placeholder={'Write your prompt…\n\nUse {{placeholders}} for parts you fill in later, or {{tone|friendly}} to give one a default.'}
            placeholderTextColor={ui.textMuted}
            style={[styles.body, { color: ui.text }]}
            multiline
            textAlignVertical="top"
            scrollEnabled={false}
          />
        ) : steps && id ? (
          <ChainSteps steps={steps} run={run} theme={ui} onOpen={(i) => openStep(id, i)} />
        ) : draft.body ? (
          <View style={paper ? styles.onPaper : [styles.sheet, { backgroundColor: ui.card, borderColor: ui.border, boxShadow: shadow.subtle }]}>
            <PromptText body={draft.body} theme={ui} />
          </View>
        ) : (
          <Text style={[styles.emptyBody, { color: ui.textMuted }]}>No text yet. Tap Edit to write this prompt.</Text>
        )}

        {prompt && !editing ? (
          // The facts about a prompt sit together in one grouped card, like an info panel, instead of loose lines.
          <View style={[styles.details, { backgroundColor: ui.card, borderColor: ui.border }]}>
            {variables.length > 0 && (
              <DetailRow theme={ui} icon="code-slash" label="Blanks">
                <View style={[styles.row, styles.wrap, styles.detailPills]}>
                  {variables.map((v) => (
                    <View key={v} style={[styles.blank, { backgroundColor: ui.accentSoft }]}>
                      <Text style={[styles.blankText, { color: ui.accentInk }]}>{blankLabel(v)}</Text>
                    </View>
                  ))}
                </View>
              </DetailRow>
            )}
            <DetailRow
              theme={ui}
              icon="reader-outline"
              label="Length"
              value={`${words} words · ${draft.body.length} chars`}
            />
            {settings.showTokens && !!draft.body && (
              <DetailRow theme={ui} icon="cube-outline" label="Tokens" value={`About ${estimateTokens(draft.body)}`} />
            )}
            {prompt.copyCount > 0 && (
              <DetailRow theme={ui} icon="copy-outline" label="Copied" value={prompt.copyCount === 1 ? 'Once' : `${prompt.copyCount} times`} />
            )}
            <DetailRow theme={ui} icon="time-outline" label="Created" value={formatStamp(prompt.createdAt)} last={prompt.updatedAt === prompt.createdAt} />
            {prompt.updatedAt !== prompt.createdAt && (
              <DetailRow theme={ui} icon="create-outline" label="Edited" value={formatStamp(prompt.updatedAt)} last />
            )}
          </View>
        ) : (
          <>
          {variables.length > 0 && (
            <View style={[styles.row, styles.wrap]}>
              <Ionicons name="code-slash" size={14} color={ui.textMuted} />
              <Text style={{ color: ui.textMuted, fontSize: font.footnote }}>Filled in when you copy:</Text>
              {variables.map((v) => (
                <View key={v} style={[styles.tag, { backgroundColor: ui.chip }]}>
                  <Text style={{ color: ui.text, fontSize: font.footnote }}>{blankLabel(v)}</Text>
                </View>
              ))}
            </View>
          )}

          {prompt && (
            <Text style={[styles.footer, { color: ui.textMuted }]}>
              Created {formatStamp(prompt.createdAt)}
              {prompt.updatedAt !== prompt.createdAt ? ` · Edited ${formatStamp(prompt.updatedAt)}` : ''}
            </Text>
          )}
          <Text style={[styles.footer, { color: ui.textMuted }]}>
            {words} words · {draft.body.length} chars
            {settings.showTokens && draft.body ? ` · ~${estimateTokens(draft.body)} tokens` : ''}
            {prompt && prompt.copyCount > 0 ? ` · copied ${prompt.copyCount}×` : ''}
          </Text>
          </>
        )}
      </ScrollView>

      {/* Copying is what a prompt is for, so it waits under the thumb rather than as a small icon up top. */}
      {prompt && !editing && (
        <View style={[styles.dock, { paddingBottom: insets.bottom + 12, backgroundColor: ui.bg, borderTopColor: paper ? 'transparent' : ui.border }]}>
          {steps ? (
            (() => {
              const restart = run.current === steps.length - 1 && run.copiedAt[run.current] != null;
              const label = restart ? 'Start again' : `Copy step ${run.current + 1}`;
              return (
                <Pressable
                  onPress={copyStep}
                  accessibilityRole="button"
                  accessibilityLabel={restart ? 'Start the chain again' : `Copy step ${run.current + 1} of ${steps.length}`}
                  style={({ pressed }) => [styles.copyBtn, { backgroundColor: ui.primary, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
                >
                  <Ionicons name={restart ? 'refresh' : 'copy-outline'} size={21} color={ui.primaryText} />
                  <Text style={[styles.copyText, { color: ui.primaryText }]}>{label}</Text>
                </Pressable>
              );
            })()
          ) : (
          <Pressable
            onPress={() => copy(prompt)}
            accessibilityRole="button"
            accessibilityLabel={variables.length > 0 ? 'Fill the blanks and copy' : 'Copy prompt'}
            style={({ pressed }) => [styles.copyBtn, { backgroundColor: ui.primary, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
          >
            <Ionicons name={variables.length > 0 ? 'color-wand-outline' : 'copy-outline'} size={21} color={ui.primaryText} />
            <Text style={[styles.copyText, { color: ui.primaryText }]}>{variables.length > 0 ? 'Fill the blanks' : 'Copy prompt'}</Text>
          </Pressable>
          )}
        </View>
      )}

      <ImageViewer imageId={viewing} onClose={() => setViewing(null)} onRemove={editing ? setRemovingImage : undefined} />

      <ActionSheet
        visible={removingImage !== null}
        title="Remove this image from the prompt? This can't be undone."
        onClose={() => setRemovingImage(null)}
        actions={[
          {
            label: 'Remove image',
            icon: 'trash-outline',
            destructive: true,
            onPress: () => {
              if (removingImage) removeImage(removingImage);
            },
          },
        ]}
      />

      <ActionSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        quick={
          prompt && aiApps.length > 0
            ? {
                label: 'Copy & open in',
                items: aiApps.map((a) => ({ key: a.key, label: a.label, leading: <AppBadge app={a} size={26} />, onPress: () => copy(prompt, { openIn: a }) })),
              }
            : undefined
        }
        actions={[
          ...(canShare && prompt ? [{ label: 'Share', icon: 'share-social-outline' as const, onPress: () => share(prompt) }] : []),
          ...(prompt && access !== 'hidden'
            ? [
                { label: access === 'locked' ? 'Share as a link (Premium)' : 'Share as a link', icon: 'link-outline' as const, onPress: () => (access === 'open' ? setLinking(true) : openPremium()) },
                {
                  label: access === 'locked' ? 'Make a card (Premium)' : 'Make a card',
                  icon: 'image-outline' as const,
                  onPress: () => (access === 'open' ? router.push({ pathname: '/card/[id]', params: { id: prompt.id } }) : openPremium()),
                },
              ]
            : []),
          {
            icon: 'time-outline',
            label: `Version history${id && history.versionsFor(id).length ? ` (${history.versionsFor(id).length})` : ''}`,
            onPress: () => id && router.push({ pathname: '/history/[id]', params: { id } }),
          },
          ...(access === 'hidden' || !prompt || !id
            ? []
            : steps
              ? access === 'open'
                ? [
                    { label: 'Change the steps', icon: 'git-commit-outline' as const, onPress: () => router.push({ pathname: '/chain/[id]', params: { id } }) },
                    {
                      label: 'Turn back into one prompt',
                      icon: 'reader-outline' as const,
                      onPress: () => {
                        history.snapshot(id);
                        store.updatePrompt(id, { steps: null });
                        restartChain(id);
                        toast('It’s one prompt again, with every step in it');
                      },
                    },
                  ]
                : []
              : [
                  {
                    label: access === 'locked' ? 'Make it a chain (Premium)' : 'Make it a chain',
                    icon: 'git-commit-outline' as const,
                    onPress: () => (access === 'open' ? router.push({ pathname: '/chain/[id]', params: { id, make: '1' } }) : openPremium()),
                  },
                ]),
          {
            label: 'Duplicate',
            icon: 'duplicate-outline',
            onPress: () => {
              const dup = id && store.duplicatePrompt(id);
              if (dup) router.replace({ pathname: '/prompt/[id]', params: { id: dup.id } });
            },
          },
          {
            label: 'Move to Trash',
            icon: 'trash-outline',
            destructive: true,
            onPress: () => {
              if (!id) return;
              const trashed = id;
              setTrashedHere(true);
              store.deletePrompt(trashed);
              toast('Moved to Trash', { label: 'Undo', onPress: () => store.restorePrompt(trashed) });
              leave();
            },
          },
        ]}
      />
      {linking && prompt && (
        <ShareLinkSheet
          theme={theme}
          kind="prompt"
          sourceId={prompt.id}
          title={prompt.title}
          prompts={[prompt]}
          color={store.folders.find((f) => f.id === prompt.folderId)?.color}
          onClose={() => setLinking(false)}
        />
      )}
      {maker && <BlankMakerSheet theme={theme} selected={maker.selected} onAdd={insertBlank} onClose={() => setMaker(null)} />}
    </KeyboardSafe>
  );
}

function DetailRow({
  theme,
  icon,
  label,
  value,
  last = false,
  children,
}: {
  theme: ReturnType<typeof useTheme>;
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  value?: string;
  last?: boolean;
  children?: ReactNode;
}) {
  return (
    <View style={[styles.detailRow, !last && { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
      <View style={styles.detailHead}>
        <Ionicons name={icon} size={17} color={theme.textMuted} />
        <Text style={[styles.detailLabel, { color: theme.textMuted }]}>{label}</Text>
        {value !== undefined && (
          <Text style={[styles.detailValue, { color: theme.text }]} numberOfLines={2}>
            {value}
          </Text>
        )}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dock: { paddingHorizontal: 16, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  copyBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 58, borderRadius: 29 },
  copyText: { fontSize: font.headline, fontWeight: '700' },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingHorizontal: 14, borderRadius: 18, marginLeft: 4 },
  editText: { fontSize: font.body, fontWeight: '700' },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 12 },
  title: { fontFamily: fonts.head, fontSize: font.display, lineHeight: 39, fontWeight: '800', paddingVertical: 6, letterSpacing: -0.8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wrap: { flexWrap: 'wrap' },
  // Sideways rows (categories, images) scroll to the screen's edges instead of being cut off at the margin.
  bleed: { marginHorizontal: -20 },
  bleedContent: { paddingHorizontal: 20 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 11, height: 30, borderRadius: 15 },
  tagInput: { minWidth: 80, fontSize: font.body, height: 28, paddingVertical: 0 },
  launch: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth },
  launchTitle: { fontSize: font.body, fontWeight: '700' },
  launchSub: { fontSize: font.caption, marginTop: 1 },
  addImage: {
    width: 76,
    height: 76,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  addImageText: { fontSize: font.caption, fontWeight: '600', textAlign: 'center' },
  body: { fontSize: font.headline, lineHeight: 24, minHeight: 280, paddingVertical: 8 },
  emptyBody: { fontSize: font.body, paddingVertical: 8, minHeight: 120 },
  folderName: { fontSize: font.footnote, fontWeight: '600' },
  category: { borderWidth: StyleSheet.hairlineWidth, gap: 7 },
  categoryDot: { width: 8, height: 8, borderRadius: 4 },
  sheet: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 18, paddingVertical: 10, marginTop: 4 },
  // On paper the text sits straight on the colour, like a card's.
  onPaper: { marginTop: 2 },
  details: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, marginTop: 8 },
  detailRow: { paddingVertical: 13, gap: 10 },
  detailHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  detailLabel: { fontSize: font.body, fontWeight: '500' },
  detailValue: { flex: 1, fontSize: font.body, fontWeight: '600', textAlign: 'right' },
  detailPills: { paddingLeft: 27 },
  blank: { paddingHorizontal: 10, height: 28, borderRadius: 14, justifyContent: 'center' },
  blankText: { fontSize: font.footnote, fontWeight: '700' },
  footer: { fontSize: font.caption, textAlign: 'right' },
});
