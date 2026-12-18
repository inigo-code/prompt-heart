import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, router, useIsFocused } from 'expo-router';
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { ActivityIndicator, BackHandler, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/AppText';
import { ActionSheet } from '@/components/ActionSheet';
import { AppBadge } from '@/components/AppBadge';
import { Avatar } from '@/components/Avatar';
import { AppMark } from '@/components/BrandTitle';
import { Chip } from '@/components/Chip';
import { Note3D } from '@/components/Note3D';
import { Object3D } from '@/components/Object3D';
import { PinnedStack } from '@/components/PinnedStack';
import { PromptCard } from '@/components/PromptCard';
import { TagSheet } from '@/components/TagSheet';
import { Tap } from '@/components/Tap';
import { TipCard } from '@/components/TipCard';
import { useToast } from '@/components/Toast';
import { aiAppForFolder } from '@/lib/ai';
import type { AiApp } from '@/lib/ai';
import { font, fonts, shadow, useTheme, visibleOn } from '@/lib/theme';
import { openAiApp } from '@/lib/launch';
import { useEnabledAiApps, useVisibleFolders } from '@/lib/useAiApps';
import { fitsRules, plainFolders, withChildren } from '@/lib/smart';
import { canShare, useCopyPrompt, useSharePrompt } from '@/lib/useCopyPrompt';
import { LIBRARY_PROMPTS } from '@/library/prompts';
import { useProfile } from '@/profile/ProfileProvider';
import { useSettings } from '@/settings/SettingsProvider';
import type { SortKey } from '@/settings/SettingsProvider';
import { PausedPromptStore, usePromptStore } from '@/store/PromptStore';
import type { Prompt } from '@/store/types';
import { useSync } from '@/sync/SyncProvider';
import type { SyncStatus } from '@/sync/SyncProvider';

type Filter =
  | { kind: 'all' }
  | { kind: 'pinned' }
  | { kind: 'copied' }
  | { kind: 'folder'; id: string }
  | { kind: 'tag'; tag: string };

const SORTS: Record<SortKey, { label: string; next: SortKey }> = {
  recent: { label: 'Recently edited', next: 'most-used' },
  'most-used': { label: 'Most copied', next: 'title' },
  title: { label: 'A–Z', next: 'recent' },
};

const SYNC_LABEL: Record<SyncStatus, string> = {
  unconfigured: 'sync not set up',
  'signed-out': 'signed out',
  idle: 'sync on',
  syncing: 'syncing',
  waiting: 'changes waiting',
  synced: 'up to date',
  error: 'sync problem',
};

/** The sync button's icon says where sync stands, so the header needs no status dots. */
const SYNC_ICON: Record<SyncStatus, keyof typeof Ionicons.glyphMap> = {
  unconfigured: 'cloud-outline',
  'signed-out': 'cloud-outline',
  idle: 'cloud-outline',
  syncing: 'cloud-outline',
  waiting: 'cloud-upload-outline',
  synced: 'cloud-done-outline',
  error: 'cloud-offline-outline',
};

const ALL: Filter = { kind: 'all' };

/** "Good morning, Maya", by the phone's clock, with the first name when there is one. */
function greeting(name: string): string {
  const h = new Date().getHours();
  const part = h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 18 ? 'Good afternoon' : 'Good evening';
  const first = name.trim().split(/\s+/)[0];
  return first ? `${part}, ${first}` : part;
}
const filterKey = (f: Filter) => (f.kind === 'folder' ? `folder:${f.id}` : f.kind === 'tag' ? `tag:${f.tag}` : f.kind);
const sameFilter = (a: Filter, b: Filter) => JSON.stringify(a) === JSON.stringify(b);

/** Home stays in memory under the editor; while it's covered it holds still instead of redrawing with every letter. */
export default function HomeScreen() {
  const focused = useIsFocused();
  return (
    <PausedPromptStore paused={!focused}>
      <Home />
    </PausedPromptStore>
  );
}

const Home = memo(function Home() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { settings, update } = useSettings();
  const { ready, prompts, allTags, togglePin, duplicatePrompt, deletePrompt, restorePrompt, movePrompts, tagPrompts, setPinned, deletePrompts, restorePrompts } =
    usePromptStore();
  const copy = useCopyPrompt();
  const share = useSharePrompt();
  const { status: syncStatus, syncNow, progress } = useSync();
  const [pulling, setPulling] = useState(false);
  const profile = useProfile();
  const folders = useVisibleFolders();
  const aiApps = useEnabledAiApps();
  const launchAppFor = useCallback(
    (folderId: string | null) => {
      const app = aiAppForFolder(folderId);
      return app && settings.aiApps[app.key] ? app : undefined;
    },
    [settings.aiApps],
  );
  const launch = useCallback((p: Prompt, app: AiApp) => copy(p, { openIn: app }), [copy]);
  // Cards only label categories that are visible (an AI app that's switched off hides its label too).
  const visibleFolder = useCallback((id: string | null) => folders.find((f) => f.id === id), [folders]);

  const [query, setQuery] = useState('');
  // The box shows each letter at once; the list follows a moment later if the phone is busy.
  const search = useDeferredValue(query);
  const [chosenFilter, setFilter] = useState<Filter>(ALL);
  // A category or tag that's been deleted can't stay selected, or the list looks empty with no way to tell why.
  const filterGone =
    (chosenFilter.kind === 'folder' && !folders.some((f) => f.id === chosenFilter.id)) ||
    (chosenFilter.kind === 'tag' && !allTags.includes(chosenFilter.tag));
  const filter = filterGone ? ALL : chosenFilter;
  const [menuFor, setMenuFor] = useState<Prompt | null>(null);
  // Multi-select: null when off, otherwise the selected prompt ids.
  const [selected, setSelected] = useState<string[] | null>(null);
  const [bulkSheet, setBulkSheet] = useState<'move' | 'tag' | null>(null);
  const selecting = selected !== null;
  const count = selected?.length ?? 0;
  const grid = settings.layout === 'grid';

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase().replace(/^#/, '');
    // Typing a category's name finds its prompts (only categories that show on the cards).
    const categoryMatches = new Set(q ? folders.filter((f) => f.name.toLowerCase().includes(q)).map((f) => f.id) : []);
    // A smart category shows the prompts that fit its rules; an ordinary one shows its own and those inside it.
    const picked = filter.kind === 'folder' ? folders.find((f) => f.id === filter.id) : undefined;
    const inFolder = filter.kind === 'folder' && !picked?.rules ? withChildren(folders, filter.id) : null;
    const list = prompts.filter((p) => {
      if (filter.kind === 'pinned' && !p.pinned) return false;
      if (filter.kind === 'copied' && !p.lastCopiedAt) return false;
      if (picked?.rules && !fitsRules(p, picked.rules, undefined, folders)) return false;
      if (inFolder && !(p.folderId && inFolder.has(p.folderId))) return false;
      if (filter.kind === 'tag' && !p.tags.includes(filter.tag)) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        p.tags.some((t) => t.includes(q)) ||
        (p.folderId !== null && categoryMatches.has(p.folderId))
      );
    });
    if (filter.kind === 'copied') return list.sort((a, b) => (b.lastCopiedAt ?? 0) - (a.lastCopiedAt ?? 0));
    return list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (settings.sort === 'most-used') return b.copyCount - a.copyCount || b.updatedAt - a.updatedAt;
      if (settings.sort === 'title') return (a.title || 'Untitled').localeCompare(b.title || 'Untitled');
      return b.updatedAt - a.updatedAt;
    });
  }, [prompts, folders, search, filter, settings.sort]);

  // With no search or filter on, pinned prompts ride on their own shelf above the list, as bigger cards. Selecting
  // puts them back in the list so every prompt can be ticked.
  const shelf = useMemo(
    () => (filter.kind === 'all' && !search.trim() && !selecting ? visible.filter((p) => p.pinned) : []),
    [visible, filter.kind, search, selecting],
  );
  const listed = useMemo(() => (shelf.length ? visible.filter((p) => !p.pinned) : visible), [visible, shelf.length]);

  // Prompts that a search or filter hides drop out of the selection, so Move, Tag, Pin and Delete
  // only ever act on prompts you can see.
  const [shownFor, setShownFor] = useState(visible);
  if (shownFor !== visible) {
    setShownFor(visible);
    if (selected && selected.length > 0) {
      const shown = new Set(visible.map((p) => p.id));
      const kept = selected.filter((id) => shown.has(id));
      if (kept.length !== selected.length) setSelected(kept);
    }
  }

  const openPrompt = useCallback((p: Prompt) => router.push({ pathname: '/prompt/[id]', params: { id: p.id } }), []);

  const canSync = syncStatus !== 'unconfigured' && syncStatus !== 'signed-out';
  const sync = async (fromPull: boolean) => {
    if (!canSync) {
      toast('Sign in to sync your prompts across devices', { label: 'Sign in', onPress: () => router.push('/account') });
      return;
    }
    if (fromPull) setPulling(true);
    try {
      await syncNow();
    } finally {
      if (fromPull) setPulling(false);
    }
  };

  const toggleSelected = useCallback(
    (p: Prompt) => setSelected((cur) => (cur ? (cur.includes(p.id) ? cur.filter((x) => x !== p.id) : [...cur, p.id]) : [p.id])),
    [],
  );
  const exitSelect = useCallback(() => {
    setSelected(null);
    setBulkSheet(null);
  }, []);
  const picked = useMemo(() => new Set(selected ?? []), [selected]);
  const allVisibleSelected = count > 0 && visible.every((p) => picked.has(p.id));

  // Android back button leaves select mode instead of the app.
  useEffect(() => {
    if (!selecting) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      exitSelect();
      return true;
    });
    return () => sub.remove();
  }, [selecting, exitSelect]);

  const plural = (n: number) => `${n} prompt${n === 1 ? '' : 's'}`;
  const bulkDelete = () => {
    const ids = selected ?? [];
    deletePrompts(ids);
    exitSelect();
    toast(`Moved ${plural(ids.length)} to Trash`, { label: 'Undo', onPress: () => restorePrompts(ids) });
  };
  const selectedPrompts = selecting ? prompts.filter((p) => picked.has(p.id)) : [];
  const allPinned = selectedPrompts.length > 0 && selectedPrompts.every((p) => p.pinned);
  const moveTo = (folderId: string | null, name: string) => {
    movePrompts(selected ?? [], folderId);
    toast(`Moved ${plural(count)} to ${name}`);
    exitSelect();
  };

  const remove = (p: Prompt) => {
    deletePrompt(p.id);
    toast('Moved to Trash', { label: 'Undo', onPress: () => restorePrompt(p.id) });
  };

  const chip = (label: string, f: Filter, leading?: ReactNode) => (
    <Chip
      // Keyed by what it filters: two categories can share a name, or be called "All" or "Pinned".
      key={filterKey(f)}
      label={label}
      leading={leading}
      theme={theme}
      active={sameFilter(filter, f)}
      onPress={() => setFilter(f)}
      // Long-press a category to manage categories.
      onLongPress={f.kind === 'folder' ? () => router.push('/categories') : undefined}
    />
  );

  const renderPrompt = useCallback(
    ({ item }: { item: Prompt }) => (
      <PromptCard
        prompt={item}
        folder={visibleFolder(item.folderId)}
        theme={theme}
        variant={settings.layout}
        previewLines={grid ? Math.min(settings.previewLines, 4) : settings.previewLines}
        launchApp={launchAppFor(item.folderId)}
        onLaunch={launch}
        selecting={selecting}
        selected={picked.has(item.id)}
        onOpen={selecting ? toggleSelected : openPrompt}
        onCopy={copy}
        onLongPress={selecting ? toggleSelected : setMenuFor}
      />
    ),
    [visibleFolder, theme, settings.layout, settings.previewLines, grid, launchAppFor, launch, selecting, picked, toggleSelected, openPrompt, copy],
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        {selecting && (
          <View style={styles.selectHeader}>
            <Pressable onPress={exitSelect} hitSlop={8} accessibilityLabel="Done selecting" style={styles.selectClose}>
              <Ionicons name="close" size={24} color={theme.text} />
            </Pressable>
            <Text style={[styles.selectCount, { color: theme.text }]}>{count === 0 ? 'Select prompts' : `${count} selected`}</Text>
            <Pressable
              onPress={() => setSelected(allVisibleSelected ? [] : visible.map((p) => p.id))}
              hitSlop={8}
              accessibilityLabel={allVisibleSelected ? 'Select none' : 'Select all'}
            >
              <Text style={[styles.selectAll, { color: theme.accentInk }]}>{allVisibleSelected ? 'None' : 'Select all'}</Text>
            </Pressable>
          </View>
        )}
        <View style={[styles.titleRow, selecting && styles.hidden]}>
          <View style={styles.greetingRow}>
            <AppMark size={26} />
            <Text style={[styles.greeting, { color: theme.textMuted }]} numberOfLines={2}>
              {greeting(profile.displayName)}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => sync(false)}
              hitSlop={6}
              accessibilityLabel={`Sync now (${SYNC_LABEL[syncStatus]})`}
              style={({ pressed }) => [styles.iconBtn, { backgroundColor: pressed ? theme.chip : 'transparent' }]}
            >
              {syncStatus === 'syncing' ? (
                <ActivityIndicator size="small" color={theme.textMuted} />
              ) : (
                <Ionicons
                  name={SYNC_ICON[syncStatus]}
                  size={23}
                  color={syncStatus === 'error' ? theme.danger : syncStatus === 'waiting' ? theme.accentInk : theme.text}
                />
              )}
            </Pressable>
            <Pressable
              onPress={() => router.push('/profile')}
              hitSlop={6}
              accessibilityLabel="Profile"
              style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.7 : 1 }]}
            >
              <Avatar theme={theme} uri={profile.avatarUri} name={profile.displayName} size={32} />
            </Pressable>
            <IconButton theme={theme} icon="settings-outline" label="Settings" onPress={() => router.push('/settings')} />
          </View>
        </View>

        <Text accessibilityRole="header" style={[styles.bigTitle, { color: theme.text }, selecting && styles.hidden]} numberOfLines={1}>
          Your prompts
        </Text>

        <View style={[styles.search, { backgroundColor: theme.card }]}>
          <Ionicons name="search" size={18} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search prompts or #tags"
            placeholderTextColor={theme.textMuted}
            style={[styles.searchInput, { color: theme.text }]}
            returnKeyType="search"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={18} color={theme.textMuted} />
            </Pressable>
          )}
        </View>
      </View>

      {progress && progress.total > 0 && (
        <View style={[styles.progress, { backgroundColor: theme.card, borderColor: theme.border }]} accessibilityLiveRegion="polite">
          <View style={styles.progressRow}>
            <ActivityIndicator size="small" color={theme.accentInk} />
            <Text style={[styles.progressText, { color: theme.text }]}>
              {progress.label} · {Math.min(progress.done + 1, progress.total)} of {progress.total}
            </Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: theme.chip }]}>
            <View style={[styles.progressFill, { backgroundColor: theme.accentInk, width: `${Math.round((progress.done / progress.total) * 100)}%` }]} />
          </View>
        </View>
      )}

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip
            label="Library"
            variant="feature"
            leading={<Object3D name="library" size={36} style={styles.libraryObject} />}
            theme={theme}
            accessibilityLabel="Browse the prompt library"
            onPress={() => router.push('/library')}
          />
          {chip('All', { kind: 'all' })}
          {chip('Pinned', { kind: 'pinned' })}
          {chip('Recently copied', { kind: 'copied' })}
          {folders.map((f) => {
            const app = aiAppForFolder(f.id);
            const active = sameFilter(filter, { kind: 'folder', id: f.id });
            return chip(
              f.name,
              { kind: 'folder', id: f.id },
              app ? (
                <AppBadge app={app} size={24} />
              ) : f.rules ? (
                // A smart category wears a different mark from an ordinary one (the board's Apple Notes reference).
                <MaterialCommunityIcons name="folder-star-outline" size={17} color={visibleOn(f.color, active ? theme.chipActive : theme.card)} />
              ) : (
                <View style={[styles.chipDot, { backgroundColor: visibleOn(f.color, active ? theme.chipActive : theme.card) }]} />
              ),
            );
          })}
          {allTags.map((t) => chip(`#${t}`, { kind: 'tag', tag: t }))}
          <Chip
            label="+ New category"
            variant="action"
            theme={theme}
            accessibilityLabel="Create a new category"
            onPress={() => router.push({ pathname: '/categories', params: { new: '1' } })}
          />
        </ScrollView>
      </View>

      <FlatList
        key={settings.layout}
        data={listed}
        numColumns={grid ? 2 : 1}
        keyExtractor={(p) => p.id}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
        columnWrapperStyle={grid ? styles.gridRow : undefined}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 110 }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={() => sync(true)}
            tintColor={theme.accentInk}
            colors={[theme.accentInk]}
            progressBackgroundColor={theme.card}
          />
        }
        // The Open bar and the list's own buttons ride at the top of the list and scroll away with it, so the
        // prompts start higher; the name, search and filters stay put.
        ListHeaderComponent={
          <View style={styles.listTop}>
            {settings.showAiBar && aiApps.length > 0 && (
              <View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.aiBar}>
                <Text style={[styles.aiBarLabel, { color: theme.text }]}>Open in</Text>
                {aiApps.map((app) => (
                  <Chip
                    key={app.key}
                    theme={theme}
                    label={app.label}
                    leading={<AppBadge app={app} size={26} />}
                    accessibilityLabel={`Open ${app.label}`}
                    onPress={() => openAiApp(app).catch(() => toast(`Couldn't open ${app.label}`))}
                  />
                ))}
                </ScrollView>
              </View>
            )}

            {/* One style for every button in the row, with even gaps, so the sort label never runs into Select. */}
            <View style={styles.toolbar}>
              <ToolButton
                theme={theme}
                icon="swap-vertical"
                label={filter.kind === 'copied' ? 'Last copied' : SORTS[settings.sort].label}
                accessibilityLabel="Change sort order"
                disabled={filter.kind === 'copied'}
                shrink
                onPress={() => update({ sort: SORTS[settings.sort].next })}
              />
              <View style={styles.toolbarRight}>
                <ToolButton
                  theme={theme}
                  icon={selecting ? 'checkmark-done' : 'checkbox-outline'}
                  label={selecting ? 'Done' : 'Select'}
                  accessibilityLabel={selecting ? 'Done selecting' : 'Select prompts'}
                  active={selecting}
                  onPress={() => (selecting ? exitSelect() : setSelected([]))}
                />
                <ToolButton
                  theme={theme}
                  icon="folder-open-outline"
                  label="Categories"
                  accessibilityLabel="Manage categories"
                  onPress={() => router.push('/categories')}
                />
                <ToolButton
                  theme={theme}
                  icon={grid ? 'list-outline' : 'grid-outline'}
                  accessibilityLabel={grid ? 'Show as list' : 'Show as grid'}
                  onPress={() => update({ layout: grid ? 'list' : 'grid' })}
                />
              </View>
            </View>

            {/* Tips wait while a search or filter is on, so "Nothing matches" isn't pushed down under one. */}
            <View style={styles.listTip}>
              {query || filter.kind !== 'all' ? undefined : aiApps.length > 0 && !settings.dismissedTips.includes('ai-launch') ? (
                <TipCard
                  theme={theme}
                  title="Open prompts in your AI apps"
                  onDismiss={() => update({ dismissedTips: [...settings.dismissedTips, 'ai-launch'] })}
                  action={{ label: 'Choose apps', onPress: () => router.push('/settings') }}
                >
                  Tap an app in the Open bar to jump straight to it.
                </TipCard>
              ) : !settings.dismissedTips.includes('library') ? (
                <TipCard
                  theme={theme}
                  title="Need ideas? Try the prompt library"
                  onDismiss={() => update({ dismissedTips: [...settings.dismissedTips, 'library'] })}
                  action={{ label: 'Browse prompts', onPress: () => router.push('/library') }}
                >
                  {LIBRARY_PROMPTS.length} ready-made prompts to copy or save.
                </TipCard>
              ) : undefined}
            </View>

            {shelf.length > 0 && (
              <PinnedStack
                prompts={shelf}
                folderFor={visibleFolder}
                theme={theme}
                haptics={settings.haptics}
                onOpen={openPrompt}
                onCopy={copy}
                onLongPress={setMenuFor}
              />
            )}
            {shelf.length > 0 && listed.length > 0 && (
              <Text accessibilityRole="header" style={[styles.sectionLabel, { color: theme.text }]}>All prompts</Text>
            )}
          </View>
        }
        renderItem={renderPrompt}
        ListEmptyComponent={
          ready && visible.length === 0 ? (
            <View style={styles.empty}>
              {!query && filter.kind === 'all' ? <Note3D height={230} style={styles.emptyNote} /> : <Object3D name="research" size={150} style={styles.emptyObject} />}
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {query || filter.kind !== 'all' ? 'Nothing matches' : 'Your first prompt goes here'}
              </Text>
              <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                {query || filter.kind !== 'all'
                  ? 'Try a different search or filter.'
                  : 'Write one that worked, or share text to Prompt Heart from any app. Then copy it in one tap whenever you need it.'}
              </Text>
              {(query || filter.kind !== 'all') && (
                <Pressable
                  onPress={() => {
                    setQuery('');
                    setFilter(ALL);
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.emptyBtn, styles.emptyGhost, { borderColor: theme.border, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
                >
                  <Text style={[styles.emptyBtnText, { color: theme.text }]}>
                    {query && filter.kind !== 'all' ? 'Clear search and filter' : query ? 'Clear search' : 'Show all prompts'}
                  </Text>
                </Pressable>
              )}
              {!query && filter.kind === 'all' && (
                <>
                  <Pressable
                    onPress={() => router.push({ pathname: '/prompt/[id]', params: { id: 'new' } })}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.emptyBtn, { backgroundColor: theme.primary, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
                  >
                    <Ionicons name="add" size={22} color={theme.primaryText} />
                    <Text style={[styles.emptyBtnText, { color: theme.primaryText }]}>Write a prompt</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => router.push('/library')}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.emptyBtn, styles.emptyGhost, { borderColor: theme.border, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
                  >
                    <Text style={[styles.emptyBtnText, { color: theme.text }]}>Browse the library</Text>
                  </Pressable>
                </>
              )}
            </View>
          ) : undefined
        }
      />

      {/* The empty Home has its own "Write a prompt" button, so the + steps aside there. */}
      {!selecting && !(ready && visible.length === 0 && !query && filter.kind === 'all') && (
      <Tap
        scale={0.92}
        accessibilityLabel="New prompt"
        onPress={() => {
          const folderId = filter.kind === 'folder' ? filter.id : undefined;
          router.push({ pathname: '/prompt/[id]', params: { id: 'new', ...(folderId ? { folderId } : {}) } });
        }}
        style={[styles.fab, { backgroundColor: theme.primary, bottom: insets.bottom + 24 }]}
      >
        <Ionicons name="add" size={32} color={theme.primaryText} />
      </Tap>
      )}

      {selecting && (
        <View style={[styles.bulkBar, { backgroundColor: theme.elevated, borderColor: theme.border, bottom: insets.bottom + 16 }]}>
          <BulkButton theme={theme} icon="folder-outline" label="Move" disabled={count === 0} onPress={() => setBulkSheet('move')} />
          <BulkButton theme={theme} icon="pricetag-outline" label="Tag" disabled={count === 0} onPress={() => setBulkSheet('tag')} />
          <BulkButton
            theme={theme}
            icon={allPinned ? 'pin' : 'pin-outline'}
            label={allPinned ? 'Unpin' : 'Pin'}
            disabled={count === 0}
            onPress={() => {
              setPinned(selected ?? [], !allPinned);
              toast(`${allPinned ? 'Unpinned' : 'Pinned'} ${plural(count)}`);
            }}
          />
          <BulkButton theme={theme} icon="trash-outline" label="Delete" danger disabled={count === 0} onPress={bulkDelete} />
        </View>
      )}

      <ActionSheet
        visible={bulkSheet === 'move'}
        title={`Move ${plural(count)} to…`}
        onClose={() => setBulkSheet(null)}
        actions={[
          { label: 'No category', icon: 'remove-circle-outline', onPress: () => moveTo(null, 'No category') },
          ...plainFolders(folders).map((f) => {
            const app = aiAppForFolder(f.id);
            return {
              label: f.name,
              icon: 'folder-outline' as const,
              leading: app ? <AppBadge app={app} size={26} /> : undefined,
              onPress: () => moveTo(f.id, f.name),
            };
          }),
        ]}
      />

      <TagSheet
        visible={bulkSheet === 'tag'}
        title={`Tag ${plural(count)}`}
        existingTags={allTags}
        onClose={() => setBulkSheet(null)}
        onAdd={(t) => {
          tagPrompts(selected ?? [], t);
          toast(`Tagged ${plural(count)} with #${t}`);
          exitSelect();
        }}
      />

      <ActionSheet
        visible={menuFor !== null}
        title={menuFor?.title || 'Untitled'}
        onClose={() => setMenuFor(null)}
        quick={
          menuFor && aiApps.length > 0
            ? {
                label: 'Copy & open in',
                items: aiApps.map((a) => ({ key: a.key, label: a.label, leading: <AppBadge app={a} size={26} />, onPress: () => copy(menuFor, { openIn: a }) })),
              }
            : undefined
        }
        actions={
          menuFor
            ? [
                { label: 'Copy', icon: 'copy-outline', onPress: () => copy(menuFor) },
                ...(canShare ? [{ label: 'Share', icon: 'share-social-outline' as const, onPress: () => share(menuFor) }] : []),
                { label: menuFor.pinned ? 'Unpin' : 'Pin to top', icon: menuFor.pinned ? 'pin' : 'pin-outline', onPress: () => togglePin(menuFor.id) },
                { label: 'Select multiple…', icon: 'checkbox-outline', onPress: () => setSelected([menuFor.id]) },
                { label: 'Duplicate', icon: 'duplicate-outline', onPress: () => duplicatePrompt(menuFor.id) },
                { label: 'Move to Trash', icon: 'trash-outline', destructive: true, onPress: () => remove(menuFor) },
              ]
            : []
        }
      />
    </View>
  );
});

function BulkButton({ theme, icon, label, onPress, disabled, danger }: {
  theme: ReturnType<typeof useTheme>;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  const color = danger ? theme.danger : theme.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${label} selected prompts`}
      style={({ pressed }) => [styles.bulkBtn, { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}
    >
      <Ionicons name={icon} size={22} color={color} />
      <Text style={[styles.bulkText, { color }]}>{label}</Text>
    </Pressable>
  );
}

function ToolButton({ theme, icon, label, accessibilityLabel, active, disabled, shrink, onPress }: {
  theme: ReturnType<typeof useTheme>;
  icon: keyof typeof Ionicons.glyphMap;
  label?: string;
  accessibilityLabel: string;
  active?: boolean;
  disabled?: boolean;
  /** Lets a long label give way (with an ellipsis) on narrow phones or with large text. */
  shrink?: boolean;
  onPress: () => void;
}) {
  const color = active ? theme.accentInk : theme.textMuted;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.toolBtn, shrink && styles.toolBtnShrink, { opacity: pressed ? 0.6 : 1 }]}
    >
      <Ionicons name={icon} size={16} color={color} />
      {label && (
        <Text style={[styles.toolbarText, { color }]} numberOfLines={shrink ? 2 : 1}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

function IconButton({ theme, icon, label, tint, onPress }: {
  theme: ReturnType<typeof useTheme>;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  tint?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconBtn, { backgroundColor: pressed ? theme.chip : 'transparent' }]}
    >
      <Ionicons name={icon} size={22} color={tint ?? theme.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { paddingHorizontal: 20, gap: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  greetingRow: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  greeting: { flex: 1, minWidth: 0, fontSize: font.body - 1, fontWeight: '500' },
  bigTitle: { fontFamily: fonts.head, fontSize: font.display, lineHeight: 38, fontWeight: '800', letterSpacing: -0.9, marginTop: -10 },
  // Taller than the chip's text, with its margins taken back so the chip keeps the height of the others.
  libraryObject: { marginVertical: -6, marginLeft: -5, marginRight: -3 },
  chipDot: { width: 10, height: 10, borderRadius: 5, marginLeft: 7 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 0, marginRight: -6 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, height: 48, borderRadius: 24 },
  searchInput: { flex: 1, fontSize: font.body, height: '100%' },
  aiBar: { gap: 8, paddingHorizontal: 20, paddingTop: 10, alignItems: 'center' },
  chips: { gap: 8, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 20, paddingVertical: 6 },
  hidden: { display: 'none' },
  progress: { marginHorizontal: 16, marginTop: 10, padding: 12, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, gap: 8 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  progressText: { fontSize: font.footnote, fontWeight: '700' },
  progressTrack: { height: 4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: 4, borderRadius: 2 },
  selectHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 56 },
  selectClose: { width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' },
  selectCount: { flex: 1, fontFamily: fonts.head, fontSize: font.title, fontWeight: '800' },
  selectAll: { fontSize: font.body, fontWeight: '700' },
  bulkBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    boxShadow: shadow.floating,
  },
  bulkBtn: { alignItems: 'center', gap: 2, paddingHorizontal: 12, paddingVertical: 4 },
  bulkText: { fontSize: font.caption, fontWeight: '700' },
  toolbarRight: { flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 0 },
  toolBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32 },
  toolBtnShrink: { flexShrink: 1, minWidth: 0 },
  aiBarLabel: { fontSize: font.body - 1, fontWeight: '700', marginRight: 4 },
  toolbarText: { fontSize: font.footnote, fontWeight: '600', flexShrink: 1 },
  list: { paddingHorizontal: 20, gap: 10, paddingTop: 4 },
  // The list's padding is for the cards; the bars in its header run edge to edge like the filters above them.
  listTop: { marginHorizontal: -20, gap: 4 },
  listTip: { paddingHorizontal: 20 },
  sectionLabel: { fontFamily: fonts.head, fontSize: font.title, fontWeight: '800', letterSpacing: -0.4, paddingHorizontal: 20, paddingBottom: 4 },
  gridRow: { gap: 12 },
  empty: { alignItems: 'center', gap: 8, paddingTop: 40, paddingHorizontal: 12 },
  // Both pictures hold a margin for the shadow, taken back here.
  emptyNote: { marginTop: -31, marginBottom: -17 },
  emptyObject: { marginTop: -30, marginBottom: -14 },
  emptyTitle: { fontFamily: fonts.head, fontSize: font.largeTitle - 2, lineHeight: 32, fontWeight: '800', letterSpacing: -0.6, textAlign: 'center' },
  emptyText: { fontSize: font.body, textAlign: 'center', lineHeight: 23, paddingHorizontal: 12 },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'stretch', height: 54, paddingHorizontal: 20, borderRadius: 27, marginTop: 10 },
  emptyGhost: { borderWidth: 2 },
  emptyBtnText: { fontSize: font.headline - 1, fontWeight: '700' },
  fab: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadow.raised,
  },
});
