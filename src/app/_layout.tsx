import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_400Regular_Italic } from '@expo-google-fonts/figtree/400Regular_Italic';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { Figtree_800ExtraBold } from '@expo-google-fonts/figtree/800ExtraBold';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useFonts } from 'expo-font';
import { Stack, router, usePathname } from 'expo-router';
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Onboarding } from '@/components/Onboarding';
import { SplashOverlay, letSplashGo } from '@/components/SplashOverlay';
import { StoreTrouble } from '@/components/StoreTrouble';
import { ToastProvider } from '@/components/Toast';
import { UpdatePrompt } from '@/components/UpdatePrompt';
import { startProblemLog } from '@/lib/problemReport';
import { fonts, useTheme } from '@/lib/theme';
import { useEnsureAiFolders } from '@/lib/useAiApps';
import { CopyPromptProvider } from '@/lib/useCopyPrompt';
import { AppLockProvider } from '@/lock/AppLockProvider';
import { ActivityProvider } from '@/profile/ActivityProvider';
import { ProfileProvider } from '@/profile/ProfileProvider';
import { SettingsProvider, useSettings } from '@/settings/SettingsProvider';
import { HistoryProvider } from '@/store/HistoryProvider';
import { PromptStoreProvider, usePromptStore } from '@/store/PromptStore';
import { SyncProvider } from '@/sync/SyncProvider';
import { useWidgetSync } from '@/widget/sync';

// Notes errors and crashes for "Report a problem" (About), from the first moment.
startProblemLog();

// The two faces of the look (DESIGN.md), loaded at start-up so they also arrive with over-the-air updates. One family
// name each, with a face per weight, so screens pick a cut with fontWeight alone.
const FONT_FAMILIES = [
  {
    fontFamily: fonts.body,
    fontDefinitions: [
      { path: Figtree_400Regular, weight: 400 },
      { path: Figtree_400Regular_Italic, weight: 400, style: 'italic' as const },
      { path: Figtree_500Medium, weight: 500 },
      { path: Figtree_600SemiBold, weight: 600 },
      { path: Figtree_700Bold, weight: 700 },
      { path: Figtree_800ExtraBold, weight: 800 },
    ],
  },
  {
    fontFamily: fonts.head,
    fontDefinitions: [
      { path: BricolageGrotesque_700Bold, weight: 700 },
      { path: BricolageGrotesque_800ExtraBold, weight: 800 },
    ],
  },
];

// Keep the native splash up until SplashOverlay, drawn the same, is on screen to take over.
SplashScreen.preventAutoHideAsync().catch(() => {});

// Receiving shares needs the native module, which web and Expo Go don't have.
const shareDisabled = Platform.OS === 'web' || Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export default function RootLayout() {
  return (
    // Gestures (the pinned stack, sheets) need this at the root.
    <GestureHandlerRootView style={styles.root}>
    <ShareIntentProvider options={{ disabled: shareDisabled, resetOnBackground: true }}>
      <SettingsProvider>
        <PromptStoreProvider>
          <SyncProvider>
            <ProfileProvider>
            <HistoryProvider>
            <ActivityProvider>
            <ToastProvider>
              <AppLockProvider>
                <CopyPromptProvider>
                  <Navigator />
                </CopyPromptProvider>
              </AppLockProvider>
            </ToastProvider>
            </ActivityProvider>
            </HistoryProvider>
            </ProfileProvider>
          </SyncProvider>
        </PromptStoreProvider>
      </SettingsProvider>
    </ShareIntentProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });

function Navigator() {
  const theme = useTheme();
  const pathname = usePathname();
  const { hasShareIntent } = useShareIntentContext();
  useEnsureAiFolders();
  useWidgetSync();
  const { settings, ready, loadFailed: settingsFailed } = useSettings();
  const { ready: promptsReady, loadFailed } = usePromptStore();
  // If the fonts can't load the app goes on in the phone's own font rather than waiting.
  const [fontsLoaded, fontError] = useFonts(FONT_FAMILIES);
  const fontsReady = fontsLoaded || !!fontError;
  // Over the home screen only, so a link or a shared item that opened the app isn't covered.
  const welcome = ready && !settings.onboarded && pathname === '/' && !loadFailed;

  // The native splash hands over to SplashOverlay, which lifts once the prompts and settings are in. This
  // is only a safety net, should the overlay never draw.
  useEffect(() => {
    const timer = setTimeout(letSplashGo, 4000);
    return () => clearTimeout(timer);
  }, []);

  // On Android, shared content arrives through the native module rather than a deep link,
  // so open the Share screen whenever something has been shared and not yet handled.
  useEffect(() => {
    if (hasShareIntent && pathname !== '/share') router.push('/share');
  }, [hasShareIntent, pathname]);

  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      {!loadFailed && <UpdatePrompt />}
      <Stack
        screenOptions={{
          animation: 'ios_from_right',
          headerStyle: { backgroundColor: theme.bg },
          headerTintColor: theme.text,
          headerTitleStyle: { fontFamily: fonts.head, fontWeight: '800' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: '' }} />
        <Stack.Screen name="prompt/[id]" options={{ title: '' }} />
        <Stack.Screen name="categories" options={{ title: 'Categories', presentation: 'modal' }} />
        <Stack.Screen name="account" options={{ title: 'Cloud sync' }} />
        <Stack.Screen name="profile" options={{ title: 'Profile' }} />
        <Stack.Screen name="history/[id]" options={{ title: 'Version history' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="about" options={{ title: 'About' }} />
        <Stack.Screen name="trash" options={{ title: 'Trash' }} />
        <Stack.Screen name="import" options={{ title: 'Import prompts' }} />
        <Stack.Screen name="library" options={{ title: 'Prompt library' }} />
        <Stack.Screen name="share" options={{ title: 'Save prompt' }} />
      </Stack>
      {welcome && <Onboarding />}
      {/* Over everything else (but under App lock), so the samples never stand in for your prompts. */}
      <StoreTrouble />
      <SplashOverlay ready={(promptsReady || loadFailed) && (ready || settingsFailed) && fontsReady} hold={!ready && !settingsFailed} />
    </>
  );
}
