import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, TextInput } from '@/components/AppText';
import { ActionSheet } from '@/components/ActionSheet';
import { PremiumBadge } from '@/components/Premium';
import { ShareLinkSheet } from '@/components/ShareLinkSheet';
import { openPremium, useExtraAccess } from '@/components/PremiumGate';
import { describeRules, fitsRules, nested, parentChoices, parentOf, withChildren } from '@/lib/smart';
import { font, useTheme } from '@/lib/theme';
import { useVisibleFolders } from '@/lib/useAiApps';
import { FOLDER_COLORS, usePromptStore } from '@/store/PromptStore';
import type { Folder } from '@/store/types';

export default function CategoriesScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // Opened from "+ New category": put the cursor straight in the name box.
  const { new: startNew } = useLocalSearchParams<{ new?: string }>();
  const { prompts, createFolder, updateFolder, deleteFolder } = usePromptStore();
  const folders = useVisibleFolders();

  const [name, setName] = useState('');
  // Colours aren't shown any more, but every category still has one (it syncs, and older versions show it).
  const color = FOLDER_COLORS[folders.length % FOLDER_COLORS.length];
  const [editing, setEditing] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [menuFor, setMenuFor] = useState<Folder | null>(null);
  // Deleting a category has no undo, so it asks first.
  const [deleting, setDeleting] = useState<Folder | null>(null);
  const [moving, setMoving] = useState<Folder | null>(null);
  const [linking, setLinking] = useState<Folder | null>(null);
  const access = useExtraAccess();
  const rows = useMemo(() => nested(folders), [folders]);
  const newSmart = () => (access === 'open' ? router.push('/smart') : openPremium());

  const startRename = (f: Folder) => {
    setRenameText(f.name);
    setEditing(f.id);
  };

  // Called on both submit and blur; onEndEditing isn't reliable on web.
  const finishRename = () => {
    const v = renameText.trim();
    const current = folders.find((f) => f.id === editing);
    if (current && v && v !== current.name) updateFolder(current.id, { name: v });
    setEditing(null);
  };

  const add = () => {
    if (!name.trim()) return;
    createFolder(name, color);
    setName('');
  };

  // An ordinary category counts its own prompts and those inside it; a smart one counts the prompts that fit now.
  const counts = useMemo(() => {
    const n = new Map<string, number>();
    for (const f of folders) {
      if (f.rules) {
        const rules = f.rules;
        n.set(f.id, prompts.filter((p) => fitsRules(p, rules, undefined, folders)).length);
        continue;
      }
      const ids = withChildren(folders, f.id);
      n.set(f.id, prompts.filter((p) => p.folderId && ids.has(p.folderId)).length);
    }
    return n;
  }, [prompts, folders]);
  const countFor = (id: string) => counts.get(id) ?? 0;
  // What a category's page shows: its prompts (and those inside it), or for a smart one, those that fit now.
  const promptsIn = (f: Folder) => {
    if (f.rules) {
      const rules = f.rules;
      return prompts.filter((p) => fitsRules(p, rules, undefined, folders));
    }
    const ids = withChildren(folders, f.id);
    return prompts.filter((p) => p.folderId && ids.has(p.folderId));
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <View style={[styles.newBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <TextInput
          value={name}
          onChangeText={setName}
          onSubmitEditing={add}
          placeholder="New category name"
          autoFocus={startNew === '1'}
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { color: theme.text }]}
        />
        <Pressable
          onPress={add}
          disabled={!name.trim()}
          style={[styles.addBtn, { backgroundColor: name.trim() ? theme.primary : theme.chip }]}
        >
          <Text style={[styles.addText, { color: name.trim() ? theme.primaryText : theme.textMuted }]}>Add category</Text>
        </Pressable>
        {access !== 'hidden' && (
          <Pressable
            onPress={newSmart}
            accessibilityRole="button"
            accessibilityLabel={access === 'locked' ? 'New smart category. Premium' : 'New smart category'}
            style={({ pressed }) => [styles.smartBtn, { borderColor: `${theme.textMuted}66` }, pressed && { backgroundColor: theme.chip }]}
          >
            <MaterialCommunityIcons name="folder-star-outline" size={19} color={theme.text} />
            <Text style={[styles.addText, { color: theme.text }]}>New smart category</Text>
            {access === 'locked' && <PremiumBadge theme={theme} />}
          </Pressable>
        )}
      </View>

      <FlatList
        data={rows}
        keyExtractor={(r) => r.folder.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }}
        renderItem={({ item: { folder: item, depth }, index }) => (
          <View
            style={[
              styles.row,
              { backgroundColor: theme.card, borderColor: theme.border },
              (item.rules || depth === 1) && styles.tall,
              depth === 1 && styles.child,
              index === 0 && styles.first,
              index === rows.length - 1 ? styles.last : { borderBottomWidth: StyleSheet.hairlineWidth },
            ]}
          >
            {depth === 1 && <MaterialCommunityIcons name="subdirectory-arrow-right" size={18} color={theme.textMuted} />}
            {item.rules && <MaterialCommunityIcons name="folder-star-outline" size={20} color={theme.accentInk} />}
            {editing === item.id ? (
              <TextInput
                value={renameText}
                onChangeText={setRenameText}
                autoFocus
                selectTextOnFocus
                onSubmitEditing={finishRename}
                onBlur={finishRename}
                style={[styles.rowName, { color: theme.text }]}
              />
            ) : item.rules ? (
              <Pressable style={styles.rowText} onPress={() => (access === 'open' ? router.push({ pathname: '/smart', params: { id: item.id } }) : startRename(item))}>
                <Text style={[styles.rowName, { color: theme.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[styles.rule, { color: theme.textMuted }]} numberOfLines={2}>
                  {describeRules(item.rules, folders)}
                </Text>
              </Pressable>
            ) : (
              <Text style={[styles.rowName, { color: theme.text }]} onPress={() => startRename(item)}>
                {item.name}
              </Text>
            )}
            <Text style={[styles.countText, { color: theme.textMuted }]} accessibilityLabel={`${countFor(item.id)} prompts`}>
              {countFor(item.id)}
            </Text>
            <Pressable style={styles.more} onPress={() => setMenuFor(item)} accessibilityLabel={`Options for ${item.name}`}>
              <Ionicons name="ellipsis-horizontal" size={20} color={theme.textMuted} />
            </Pressable>
          </View>
        )}
        ListEmptyComponent={<Text style={[styles.empty, { color: theme.textMuted }]}>No categories yet.</Text>}
        ListFooterComponent={
          folders.length > 0 ? (
            <Text style={[styles.hint, { color: theme.textMuted }]}>Tap a name to rename it.</Text>
          ) : undefined
        }
      />

      <ActionSheet
        visible={menuFor !== null}
        title={menuFor?.name}
        onClose={() => setMenuFor(null)}
        actions={
          menuFor
            ? [
                { label: 'Rename', icon: 'create-outline', onPress: () => startRename(menuFor) },
                ...(menuFor.rules && access === 'open'
                  ? [{ label: 'Change the rules', icon: 'options-outline' as const, onPress: () => router.push({ pathname: '/smart', params: { id: menuFor.id } }) }]
                  : []),
                ...(access === 'hidden' || menuFor.rules
                  ? []
                  : parentOf(menuFor, folders)
                    ? [{ label: 'Move to the top', icon: 'arrow-up-outline' as const, onPress: () => updateFolder(menuFor.id, { parentId: null }) }]
                    : parentChoices(menuFor, folders).length > 0
                      ? [
                          {
                            label: access === 'locked' ? 'Put inside another category (Premium)' : 'Put inside another category',
                            icon: 'return-down-forward-outline' as const,
                            onPress: () => (access === 'open' ? setMoving(menuFor) : openPremium()),
                          },
                        ]
                      : []),
                ...(access !== 'hidden' && countFor(menuFor.id) > 0
                  ? [
                      {
                        label: access === 'locked' ? 'Share as a link (Premium)' : 'Share as a link',
                        icon: 'link-outline' as const,
                        onPress: () => (access === 'open' ? setLinking(menuFor) : openPremium()),
                      },
                    ]
                  : []),
                { label: 'Delete category', icon: 'trash-outline', destructive: true, onPress: () => setDeleting(menuFor) },
              ]
            : []
        }
      />

      {linking && (
        <ShareLinkSheet
          theme={theme}
          kind="folder"
          sourceId={linking.id}
          title={linking.name}
          color={linking.color}
          prompts={promptsIn(linking)}
          onClose={() => setLinking(null)}
        />
      )}

      <ActionSheet
        visible={moving !== null}
        title={moving ? `Put “${moving.name}” inside` : undefined}
        onClose={() => setMoving(null)}
        actions={
          moving
            ? parentChoices(moving, folders).map((f) => ({ label: f.name, icon: 'folder-outline' as const, onPress: () => updateFolder(moving.id, { parentId: f.id }) }))
            : []
        }
      />

      <ActionSheet
        visible={deleting !== null}
        title={
          deleting
            ? `Delete the category “${deleting.name}”? ${
                deleting.rules
                  ? 'It only gathers prompts, so they all stay where they are.'
                  : countFor(deleting.id) === 0
                  ? 'It has no prompts.'
                  : `Its ${countFor(deleting.id) === 1 ? 'prompt stays' : `${countFor(deleting.id)} prompts stay`}, uncategorised.`
              } This can't be undone.`
            : undefined
        }
        onClose={() => setDeleting(null)}
        actions={deleting ? [{ label: 'Delete category', icon: 'trash-outline', destructive: true, onPress: () => deleteFolder(deleting.id) }] : []}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  newBox: { margin: 16, padding: 16, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, gap: 12 },
  input: { fontSize: font.headline, paddingVertical: 4, paddingHorizontal: 4 },
  addBtn: { height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  addText: { fontSize: font.body, fontWeight: '700' },
  // Rows form one grouped card: outer edges and rounded corners on the first and last row, dividers between.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    height: 56,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  first: { borderTopWidth: StyleSheet.hairlineWidth, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  last: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomLeftRadius: 22, borderBottomRightRadius: 22 },
  countText: { fontSize: font.body, fontVariant: ['tabular-nums'] },
  more: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  rowName: { flex: 1, fontSize: font.headline, fontWeight: '600' },
  rowText: { flex: 1, gap: 2, paddingVertical: 10 },
  rule: { fontSize: font.footnote },
  tall: { height: undefined, minHeight: 56 },
  child: { paddingLeft: 20 },
  smartBtn: { flexDirection: 'row', gap: 8, height: 48, borderRadius: 24, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  empty: { textAlign: 'center', paddingTop: 40 },
  hint: { textAlign: 'center', fontSize: font.caption, paddingTop: 12 },
});
