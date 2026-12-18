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
import { faceName } from '@/lib/fonts';
import { fonts, useTheme } from '@/lib/theme';
import { useEnsureAiFolders } from '@/lib/useAiApps';
import { CopyPromptProvider } from '@/lib/useCopyPrompt';
import { AppLockProvider } from '@/lock/AppLockProvider';
import { ActivityProvider } from '@/profile/ActivityProvider';
import { ProfileProvider } from '@/profile/ProfileProvider';
import { SettingsProvider, useSettings } from '@/settings/SettingsProvider';
import { HistoryProvider } from '@/store/HistoryProvider';
import { PromptStoreProvider, useStoreStatus } from '@/store/PromptStore';
import { SyncProvider } from '@/sync/SyncProvider';
import { useWidgetSync } from '@/widget/sync';

// Notes errors and crashes for "Report a problem" (About), from the first moment.
startProblemLog();

// The two faces of the look (DESIGN.md), loaded at start-up so they also arrive with over-the-air updates. One family
// name each, with a face per weight, so screens pick a cut with fontWeight alone.
// One registered name per cut, matching lib/fonts.ts FACES; AppText picks the name from fontFamily and fontWeight.
const FONT_FACES = {
  'Figtree-400': Figtree_400Regular,
  'Figtree-400i': Figtree_400Regular_Italic,
  'Figtree-500': Figtree_500Medium,
  'Figtree-600': Figtree_600SemiBold,
  'Figtree-700': Figtree_700Bold,
  'Figtree-800': Figtree_800ExtraBold,
  'Bricolage-700': BricolageGrotesque_700Bold,
  'Bricolage-800': BricolageGrotesque_800ExtraBold,
};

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

/** Work that follows every change to the prompts, kept out of the Navigator so the screens don't redraw with it. */
function Background() {
  useEnsureAiFolders();
  useWidgetSync();
  return null;
}

function Navigator() {
  const theme = useTheme();
  const pathname = usePathname();
  const { hasShareIntent } = useShareIntentContext();
  const { settings, ready, loadFailed: settingsFailed } = useSettings();
  const { ready: promptsReady, loadFailed } = useStoreStatus();
  // If the fonts can't load the app goes on in the phone's own font rather than waiting.
  const [fontsLoaded, fontError] = useFonts(FONT_FACES);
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
    if (fontsReady && hasShareIntent && pathname !== '/share') router.push('/share');
  }, [fontsReady, hasShareIntent, pathname]);

  // No screen draws until the fonts are in: Android sizes text once, so a word measured in the stand-in font and
  // drawn in Figtree later wraps or clips. The splash covers this moment anyway.
  if (!fontsReady) return <SplashOverlay ready={false} hold />;

  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <Background />
      {!loadFailed && <UpdatePrompt />}
      <Stack
        screenOptions={{
          animation: 'ios_from_right',
          headerStyle: { backgroundColor: theme.bg },
          headerTintColor: theme.text,
          headerTitleStyle: { fontFamily: faceName(fonts.head, 800) },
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
      <SplashOverlay ready={(promptsReady || loadFailed) && (ready || settingsFailed)} hold={!ready && !settingsFailed} />
    </>
  );
}
