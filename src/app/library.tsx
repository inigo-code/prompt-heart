import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/AppText';
import { Chip } from '@/components/Chip';
import { MarkedPreview } from '@/components/MarkedPreview';
import { Object3D, hasObject } from '@/components/Object3D';
import { Tap } from '@/components/Tap';
import { useToast } from '@/components/Toast';
import { LIBRARY_CATEGORIES, LIBRARY_ID_PREFIX, LIBRARY_PROMPTS } from '@/library/prompts';
import type { LibraryCategory, LibraryPrompt } from '@/library/prompts';
import { extractVariables } from '@/lib/templates';
import { font, fonts, paperFor, paperTheme, shadow, useTheme, visibleOn } from '@/lib/theme';
import type { Theme } from '@/lib/theme';
import { useCopyPrompt } from '@/lib/useCopyPrompt';
import { PacksShelf } from '@/components/PacksShelf';
import { useExtraAccess } from '@/components/PremiumGate';
import { usePromptStore } from '@/store/PromptStore';
import type { Prompt } from '@/store/types';

const CATEGORY: Record<string, LibraryCategory> = Object.fromEntries(LIBRARY_CATEGORIES.map((c) => [c.key, c]));
const COUNT: Record<string, number> = {};
for (const p of LIBRARY_PROMPTS) COUNT[p.category] = (COUNT[p.category] ?? 0) + 1;

/** A library entry shaped like a prompt, for the copy flow (fill-in sheet, clipboard). It isn't stored. */
const asPrompt = (p: LibraryPrompt): Prompt => ({
  id: `${LIBRARY_ID_PREFIX}${p.id}`,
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

export default function LibraryScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const copy = useCopyPrompt();
  const { prompts, createPrompt } = usePromptStore();
  const access = useExtraAccess();
  const [query, setQuery] = useState('');
  const search = useDeferredValue(query);
  const [category, setCategory] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const list = useRef<FlatList<LibraryPrompt>>(null);
  // "Back to top" shows once the category tiles have scrolled away, so it's there only when the top is far off.
  const [farDown, setFarDown] = useState(false);
  // The objects settle in once, when the library opens; coming back from a category they're simply there.
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setArrived(true), 1100);
    return () => clearTimeout(t);
  }, []);

  // A library prompt counts as saved while one of your prompts has the same text.
  const savedBodies = useMemo(() => new Set(prompts.map((p) => p.body.trim())), [prompts]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LIBRARY_PROMPTS.filter(
      (p) =>
        (!category || p.category === category) &&
        (!q || p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q) || CATEGORY[p.category].label.toLowerCase().includes(q)),
    );
  }, [search, category]);

  const save = useCallback(
    (p: LibraryPrompt) => {
      const created = createPrompt({ title: p.title, body: p.body, tags: [CATEGORY[p.category].tag] });
      toast('Saved to your prompts', {
        label: 'Edit',
        onPress: () => router.push({ pathname: '/prompt/[id]', params: { id: created.id } }),
      });
    },
    [createPrompt, toast],
  );
  const copyItem = useCallback((p: LibraryPrompt) => copy(asPrompt(p)), [copy]);
  const toggle = useCallback((id: string) => setExpanded((cur) => (cur === id ? null : id)), []);
  const renderCard = useCallback(
    ({ item }: { item: LibraryPrompt }) => (
      <LibraryCard item={item} theme={theme} saved={savedBodies.has(item.body.trim())} expanded={expanded === item.id} onToggle={toggle} onCopy={copyItem} onSave={save} />
    ),
    [theme, savedBodies, expanded, toggle, copyItem, save],
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <View style={styles.top}>
        <View style={[styles.search, { backgroundColor: theme.card }]}>
          <Ionicons name="search" size={18} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={`Search ${LIBRARY_PROMPTS.length} prompts`}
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

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="All" active={category === null} theme={theme} accessibilityLabel="Show all library prompts" onPress={() => setCategory(null)} />
          {LIBRARY_CATEGORIES.map((c) => (
            <Chip
              key={c.key}
              label={c.label}
              active={category === c.key}
              leading={<View style={[styles.chipDot, { backgroundColor: visibleOn(c.color, category === c.key ? theme.chipActive : theme.card) }]} />}
              theme={theme}
              accessibilityLabel={`Show ${c.label} prompts`}
              onPress={() => setCategory(category === c.key ? null : c.key)}
            />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(p) => p.id}
        ref={list}
        // Room at the end so the last card can scroll clear of the back to top button.
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 96 }]}
        keyboardShouldPersistTaps="handled"
        onScroll={(e) => {
          const far = e.nativeEvent.contentOffset.y > 900;
          if (far !== farDown) setFarDown(far);
        }}
        scrollEventThrottle={64}
        ListHeaderComponent={
          <View style={styles.head}>
            <Text style={[styles.intro, { color: theme.textMuted }]}>
              Prompts that work. <Text style={{ fontWeight: '800', color: theme.text }}>Copy</Text> one now, or{' '}
              <Text style={{ fontWeight: '800', color: theme.text }}>Save</Text> it to make it yours.
            </Text>
            {/* Browsing from the top: each kind as a block of its paper, the same colours your own cards use. */}
            {!category && !query.trim() && (
              <>
                <PacksShelf theme={theme} access={access} />
                {access !== 'hidden' && (
                  <Text accessibilityRole="header" style={[styles.section, { color: theme.text }]}>
                    The library
                  </Text>
                )}
                <View style={styles.bento}>
                  {LIBRARY_CATEGORIES.map((c, i) => (
                    <Tile key={c.key} category={c} theme={theme} arrive={arrived ? null : i} onPress={setCategory} />
                  ))}
                </View>
                <Text accessibilityRole="header" style={[styles.section, { color: theme.text }]}>
                  Every prompt
                </Text>
              </>
            )}
          </View>
        }
        renderItem={renderCard}
        initialNumToRender={4}
        windowSize={7}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Object3D name="research" size={150} style={styles.emptyObject} />
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>No library prompts match. Try another word or category.</Text>
          </View>
        }
      />

      {farDown && (
        <Animated.View
          entering={FadeIn.duration(160)}
          exiting={FadeOut.duration(140)}
          style={[styles.toTop, { bottom: insets.bottom + 24 }]}
        >
          <Tap
            scale={0.92}
            accessibilityRole="button"
            accessibilityLabel="Back to top"
            onPress={() => list.current?.scrollToOffset({ offset: 0, animated: !reduced })}
            style={[styles.toTopBtn, { backgroundColor: theme.primary }]}
          >
            <Ionicons name="arrow-up" size={28} color={theme.primaryText} />
          </Tap>
        </Animated.View>
      )}
    </View>
  );
}

const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

/** A category as a block of its paper, with its 3D object, which lifts a little while the tile is pressed. */
const Tile = memo(function Tile({ category, theme, arrive, onPress }: {
  category: LibraryCategory;
  theme: Theme;
  /** Its turn to settle in, or null once they have. */
  arrive: number | null;
  onPress: (key: string) => void;
}) {
  const reduced = useReducedMotion();
  const [down, setDown] = useState(false);
  const paper = paperFor(category.color);
  const t = paperTheme(theme, paper);
  const count = COUNT[category.key] ?? 0;
  const lifted = down && !reduced;
  return (
    <Pressable
      onPress={() => onPress(category.key)}
      onPressIn={() => setDown(true)}
      onPressOut={() => setDown(false)}
      accessibilityRole="button"
      accessibilityLabel={`Show ${category.label} prompts, ${count}`}
      style={({ pressed }) => [styles.tile, { backgroundColor: paper, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
    >
      <Animated.View
        pointerEvents="none"
        entering={arrive === null ? undefined : reduced ? FadeIn.duration(180) : FadeInDown.springify().duration(520).dampingRatio(0.65).delay(60 + arrive * 35)}
        style={styles.tileObject}
      >
        <Animated.View
          style={{
            transform: [{ translateY: lifted ? -3 : 0 }, { scale: lifted ? 1.09 : 1 }, { rotate: lifted ? '-5deg' : '0deg' }],
            transitionProperty: 'transform',
            transitionDuration: 150,
            transitionTimingFunction: EASE_OUT,
          }}
        >
          {hasObject(category.key) && <Object3D name={category.key} size={TILE_OBJECT} />}
        </Animated.View>
      </Animated.View>
      <View>
        <Text style={[styles.tileTitle, { color: t.text }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>
          {category.label}
        </Text>
        <Text style={[styles.tileCount, { color: t.textMuted }]}>{count} prompts</Text>
      </View>
    </Pressable>
  );
});

const LibraryCard = memo(function LibraryCard({
  item,
  theme,
  saved,
  expanded,
  onToggle,
  onCopy,
  onSave,
}: {
  item: LibraryPrompt;
  theme: Theme;
  saved: boolean;
  expanded: boolean;
  onToggle: (id: string) => void;
  onCopy: (p: LibraryPrompt) => void;
  onSave: (p: LibraryPrompt) => void;
}) {
  const category = CATEGORY[item.category];
  const blanks = extractVariables(item.body).length;
  // Each library prompt sits on its kind's paper, like your own cards (DESIGN.md).
  const paper = paperFor(category.color);
  const t = paperTheme(theme, paper);

  return (
    <Pressable
      onPress={() => onToggle(item.id)}
      accessibilityHint={expanded ? 'Shows less of the prompt' : 'Shows the whole prompt'}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: paper, transform: [{ scale: pressed ? 0.985 : 1 }] },
      ]}
    >
      <Text style={[styles.title, { color: t.text }]}>{item.title}</Text>
      <Text style={[styles.metaText, { color: t.textMuted }]}>
        {category.label}
        {blanks > 0 ? `  ·  ${blanks} ${blanks === 1 ? 'blank' : 'blanks'} to fill` : ''}
      </Text>
      {expanded ? (
        <Text style={[styles.body, { color: t.text }]}>{item.body}</Text>
      ) : (
        <MarkedPreview body={item.body} theme={t} lines={3} style={[styles.body, { color: t.textMuted }]} />
      )}
      <View style={styles.actions}>
        <Pressable
          onPress={() => onCopy(item)}
          accessibilityRole="button"
          accessibilityLabel={`Copy ${item.title}`}
          hitSlop={{ top: 4, bottom: 4 }}
          // Tonal, not gold: a hundred gold buttons down the page would shout over the prompts themselves.
          style={({ pressed }) => [styles.btn, { backgroundColor: t.chip, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
        >
          <Ionicons name="copy-outline" size={15} color={t.text} />
          <Text style={[styles.btnText, { color: t.text }]}>Copy</Text>
        </Pressable>
        <Pressable
          onPress={() => onSave(item)}
          disabled={saved}
          accessibilityRole="button"
          accessibilityLabel={saved ? `${item.title} is saved to your prompts` : `Save ${item.title} to your prompts`}
          accessibilityState={{ disabled: saved }}
          hitSlop={{ top: 4, bottom: 4 }}
          style={({ pressed }) => [
            styles.btn,
            styles.btnOutline,
            { borderColor: t.border, transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <Ionicons name={saved ? 'checkmark-circle' : 'bookmark-outline'} size={15} color={saved ? t.textMuted : t.text} />
          <Text style={[styles.btnText, { color: saved ? t.textMuted : t.text }]}>{saved ? 'Saved' : 'Save'}</Text>
        </Pressable>
      </View>
    </Pressable>
  );
});

const TILE_OBJECT = 82;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // A quiet second button, not the ink + from Home: white by day, raised at night, the same rounded square.
  toTop: { position: 'absolute', right: 20 },
  toTopBtn: {
    width: 56,
    height: 56,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadow.raised,
  },
  top: { paddingHorizontal: 20, paddingTop: 10 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, height: 48, borderRadius: 24 },
  searchInput: { flex: 1, fontSize: font.body, height: '100%' },
  chips: { gap: 8, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 6 },
  chipDot: { width: 10, height: 10, borderRadius: 5, marginLeft: 7 },
  list: { paddingHorizontal: 20, paddingTop: 6, gap: 10 },
  head: { gap: 14, marginBottom: 2 },
  intro: { fontSize: font.body, lineHeight: 22 },
  bento: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { flexGrow: 1, flexBasis: '40%', minHeight: 112, borderRadius: 24, padding: 14, paddingTop: 58, justifyContent: 'flex-end', overflow: 'hidden' },
  // The picture holds a margin for its shadow, so the object itself sits inside the corner.
  tileObject: { position: 'absolute', top: -8, right: -5 },
  tileTitle: { fontFamily: fonts.head, fontSize: font.headline - 1, lineHeight: 21, fontWeight: '800', letterSpacing: -0.4 },
  tileCount: { fontSize: font.caption, fontWeight: '600', marginTop: 2 },
  section: { fontFamily: fonts.head, fontSize: font.title, fontWeight: '800', letterSpacing: -0.4, marginTop: 8 },
  card: { borderRadius: 22, padding: 18, gap: 8 },
  metaText: { fontSize: font.footnote, fontWeight: '500', marginTop: -4 },
  title: { fontFamily: fonts.head, fontSize: font.headline, lineHeight: 23, fontWeight: '800', letterSpacing: -0.2 },
  body: { fontSize: font.body, lineHeight: 22 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 18, borderRadius: 20 },
  btnOutline: { borderWidth: 1.5, backgroundColor: 'transparent' },
  btnText: { fontSize: font.body, fontWeight: '700' },
  emptyObject: { marginBottom: -14 },
  empty: { alignItems: 'center', gap: 10, paddingTop: 20, paddingHorizontal: 32 },
  emptyText: { fontSize: font.body, textAlign: 'center', lineHeight: 22 },
});
