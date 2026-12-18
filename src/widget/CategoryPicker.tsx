import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useColorScheme } from 'react-native';
import type { WidgetConfigurationScreenProps } from 'react-native-android-widget';

import { Text } from '@/components/AppText';
import { FONT_FACES } from '@/lib/fontFiles';
import { paperFor } from '@/lib/paper';
import { buildTheme, font, fonts } from '@/lib/theme';

import { categoryWidgetData, readWidgetFolder, readWidgetStore, setWidgetFolder, widgetFolders, widgetPrompts } from './data';
import type { WidgetFolder } from './data';
import { categoryWidget } from './PremiumWidgets';

type Store = Awaited<ReturnType<typeof readWidgetStore>>;

/**
 * Opens when a Category widget is added, or held and set up again: pick the category it shows. Drawn like the app's
 * own lists, each category on its paper, and the widget redraws as soon as one is picked.
 */
export function CategoryPicker({ widgetInfo, renderWidget, setResult }: WidgetConfigurationScreenProps) {
  const [loaded] = useFonts(FONT_FACES);
  const dark = useColorScheme() === 'dark';
  const [store, setStore] = useState<Store | null>(null);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([readWidgetStore(), readWidgetFolder(widgetInfo.widgetId)]).then(([s, id]) => {
      if (!live) return;
      setStore(s);
      setCurrent(id);
    });
    return () => {
      live = false;
    };
  }, [widgetInfo.widgetId]);

  const theme = buildTheme(store?.data.themeMode === 'light' ? false : store?.data.themeMode === 'dark' ? true : dark, store?.data.accent ?? 'mint');
  const folders = store ? widgetFolders(store.folders) : [];

  const pick = async (f: WidgetFolder) => {
    if (!store) return;
    await setWidgetFolder(widgetInfo.widgetId, f.id);
    renderWidget(categoryWidget(categoryWidgetData(store.data, store.prompts, store.folders, f.id, store.access), widgetInfo.height));
    setResult('ok');
  };

  if (!loaded || !store) return <View style={[styles.screen, { backgroundColor: theme.bg }]} />;
  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
        Which category?
      </Text>
      <Text style={[styles.lead, { color: theme.textMuted }]}>The widget shows its prompts on its paper. One tap copies.</Text>
      <ScrollView contentContainerStyle={styles.list}>
        {folders.map((f) => {
          const count = widgetPrompts(store.prompts, store.folders, { folderId: f.id, max: 999 }).length;
          return (
            <Pressable
              key={f.id}
              onPress={() => pick(f)}
              accessibilityRole="radio"
              accessibilityState={{ checked: current === f.id }}
              style={({ pressed }) => [styles.row, { backgroundColor: paperFor(f.color) }, pressed && styles.pressed]}
            >
              <Text style={styles.name} numberOfLines={1}>
                {f.name}
              </Text>
              <Text style={styles.count}>{count === 1 ? '1 prompt' : `${count} prompts`}</Text>
            </Pressable>
          );
        })}
        {folders.length === 0 && <Text style={[styles.lead, { color: theme.textMuted }]}>Make a category in Prompt Heart first.</Text>}
      </ScrollView>
      <Pressable onPress={() => setResult('cancel')} accessibilityRole="button" style={styles.cancel} hitSlop={8}>
        <Text style={[styles.cancelText, { color: theme.text }]}>Cancel</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20, paddingTop: 56, paddingBottom: 24 },
  title: { fontFamily: fonts.head, fontSize: font.largeTitle, lineHeight: 36, fontWeight: '800', letterSpacing: -0.8 },
  lead: { fontSize: font.body, lineHeight: 22, marginTop: 6, marginBottom: 18 },
  list: { gap: 10, paddingBottom: 16 },
  row: { minHeight: 64, borderRadius: 20, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { flex: 1, fontFamily: fonts.head, fontSize: font.headline, fontWeight: '800', color: '#111418' },
  count: { fontSize: font.footnote, fontWeight: '600', color: 'rgba(17,20,24,0.7)' },
  pressed: { transform: [{ scale: 0.98 }] },
  cancel: { alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 20 },
  cancelText: { fontSize: font.body, fontWeight: '700' },
});
