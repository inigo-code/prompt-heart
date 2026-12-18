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
import { FONT_FACES } from '@/lib/fontFiles';
import { SplashOverlay, letSplashGo } from '@/components/SplashOverlay';
import { StoreTrouble } from '@/components/StoreTrouble';
import { ToastProvider } from '@/components/Toast';
import { UpdatePrompt } from '@/components/UpdatePrompt';
import { startProblemLog } from '@/lib/problemReport';
import { faceName } from '@/lib/fonts';
import { PremiumAccount } from '@/lib/premiumSetup';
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
  return <PremiumAccount />;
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
        <Stack.Screen name="smart" options={{ title: 'New smart category', presentation: 'modal' }} />
        <Stack.Screen name="account" options={{ title: 'Cloud sync' }} />
        <Stack.Screen name="profile" options={{ title: 'Profile' }} />
        <Stack.Screen name="history/[id]" options={{ title: 'Version history' }} />
        <Stack.Screen name="compare/[id]" options={{ title: 'Compare versions' }} />
        <Stack.Screen name="chain/[id]" options={{ title: 'Chain steps' }} />
        <Stack.Screen name="link/[code]" options={{ title: 'Shared prompts' }} />
        <Stack.Screen name="pack/[id]" options={{ title: '' }} />
        <Stack.Screen name="card/[id]" options={{ title: 'Prompt card' }} />
        <Stack.Screen name="book" options={{ title: 'Prompt book', presentation: 'modal' }} />
        <Stack.Screen name="papers" options={{ title: 'Papers and icons' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="about" options={{ title: 'About' }} />
        <Stack.Screen name="trash" options={{ title: 'Trash' }} />
        <Stack.Screen name="import" options={{ title: 'Import prompts' }} />
        <Stack.Screen name="library" options={{ title: 'Prompt library' }} />
        <Stack.Screen name="share" options={{ title: 'Save prompt' }} />
        <Stack.Screen name="premium" options={{ title: '' }} />
        <Stack.Screen name="support" options={{ title: '' }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, presentation: 'transparentModal', animation: 'fade' }} />
      </Stack>
      {welcome && <Onboarding />}
      {/* Over everything else (but under App lock), so the samples never stand in for your prompts. */}
      <StoreTrouble />
      <SplashOverlay ready={(promptsReady || loadFailed) && (ready || settingsFailed)} hold={!ready && !settingsFailed} />
    </>
  );
}
