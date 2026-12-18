import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/AppText';
import { openPremium, useExtraAccess } from '@/components/PremiumGate';
import { useToast } from '@/components/Toast';
import { PAPER_SETS } from '@/lib/paper';
import type { PaperSet } from '@/lib/paper';
import { font, fonts, useTheme } from '@/lib/theme';
import { useSettings } from '@/settings/SettingsProvider';
import { APP_ICONS, AppIcon } from '../../modules/app-icon';
import type { AppIconKey } from '../../modules/app-icon';

const NOTE = require('../../assets/android-icon-foreground.png');
const FAN = ['butter', 'coral', 'lilac', 'sky', 'lime'] as const;
// Icons can be changed where the native part is in the app; the web preview shows them for looking only.
const ICONS_HERE = !!AppIcon || (__DEV__ && Platform.OS === 'web');

/**
 * Premium: papers and app icons (the board's I). Each set of papers is shown as a fan of its cards; the app icon is
 * the same note on another ground. Light, dark and the four accents stay in Settings, free.
 */
export default function PapersScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const access = useExtraAccess();
  const { settings, update } = useSettings();
  const [icon, setIcon] = useState<AppIconKey>(() => AppIcon?.getIcon() ?? 'Ink');
  const open = access === 'open';
  const chosen: PaperSet = open ? settings.papers : 'playful';

  const pickPapers = (set: PaperSet) => (open ? update({ papers: set }) : openPremium());
  const pickIcon = (key: AppIconKey) => {
    if (!open) return openPremium();
    if (key === icon) return;
    if (AppIcon && !AppIcon.setIcon(key)) return toast("Couldn't change the icon. Try again.");
    setIcon(key);
    toast('Your new icon shows on the home screen once you leave the app.');
  };

  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
      <Text accessibilityRole="header" style={[styles.label, { color: theme.textMuted }]}>
        Papers
      </Text>
      <View style={styles.list} accessibilityRole="radiogroup">
        {(Object.keys(PAPER_SETS) as PaperSet[]).map((set) => {
          const on = chosen === set;
          return (
            <Pressable
              key={set}
              onPress={() => pickPapers(set)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${PAPER_SETS[set].label} papers`}
              style={({ pressed }) => [styles.set, { backgroundColor: theme.card, borderColor: on ? theme.text : 'transparent' }, pressed && styles.pressed]}
            >
              <View style={styles.fan}>
                {FAN.map((key, i) => (
                  <View
                    key={key}
                    style={[styles.leaf, { backgroundColor: PAPER_SETS[set].papers[key], transform: [{ translateY: Math.abs(i - 2) * 3 }, { rotate: `${(i - 2) * 9}deg` }] }]}
                  />
                ))}
              </View>
              <Text style={[styles.name, { color: theme.text }]}>{PAPER_SETS[set].label}</Text>
              {on && <Ionicons name="checkmark-circle" size={24} color={theme.text} />}
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.note, { color: theme.textMuted }]}>Every card, category and widget takes the new papers. Light, dark and the accent colour stay as they are.</Text>

      {ICONS_HERE && (
        <>
          <Text accessibilityRole="header" style={[styles.label, styles.second, { color: theme.textMuted }]}>
            App icon
          </Text>
          <View style={styles.icons} accessibilityRole="radiogroup">
            {APP_ICONS.map((i) => {
              const on = icon === i.key;
              return (
                <Pressable
                  key={i.key}
                  onPress={() => pickIcon(i.key)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${i.label} icon`}
                  style={[styles.ring, { borderColor: on ? theme.text : 'transparent' }]}
                >
                  <View style={[styles.tile, { backgroundColor: i.ground, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: theme.border }]}>
                    <Image source={NOTE} style={styles.noteImage} accessible={false} />
                  </View>
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.note, { color: theme.textMuted }]}>On some phones a new icon also moves the app on the home screen.</Text>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16 },
  label: { fontSize: font.footnote, fontWeight: '700', marginBottom: 10, marginLeft: 4 },
  second: { marginTop: 28 },
  list: { gap: 10 },
  set: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 84, borderRadius: 22, borderWidth: 2, paddingHorizontal: 16 },
  fan: { width: 92, height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  leaf: { width: 26, height: 38, borderRadius: 7, marginHorizontal: -5, boxShadow: '0 2px 5px rgba(17,20,24,0.22)' },
  name: { flex: 1, fontFamily: fonts.head, fontSize: font.headline, fontWeight: '800' },
  note: { fontSize: font.footnote, lineHeight: 19, marginTop: 10, marginHorizontal: 4 },
  icons: { flexDirection: 'row', gap: 14, flexWrap: 'wrap' },
  ring: { borderRadius: 26, borderWidth: 3, padding: 3 },
  tile: { width: 70, height: 70, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  // The adaptive icon's foreground is drawn for a 108-unit square shown through a 72-unit mask.
  noteImage: { width: 105, height: 105 },
  pressed: { transform: [{ scale: 0.98 }] },
});
