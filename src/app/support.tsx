import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_NAME } from '@/lib/app';
import { SupportScreen } from '@/lib/premium';
import { saveShowBadge } from '@/lib/premiumAccount';
import { BADGE_PLACES, premiumUi } from '@/lib/premiumSetup';
import { useTheme } from '@/lib/theme';
import { supabase } from '@/sync/supabase';
import { useSync } from '@/sync/SyncProvider';

/** Settings › Support Heart Apps. The shared screen draws its own title, so the header has none. */
export default function SupportPage() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useSync();
  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
      <SupportScreen
        ui={premiumUi(theme)}
        appName={APP_NAME}
        badgePlaces={BADGE_PLACES}
        countsChais
        onBought={(level) => router.push({ pathname: '/welcome', params: { kind: level } })}
        onShowBadge={(show) => {
          if (supabase && user) saveShowBadge(supabase, show).catch(() => {});
        }}
      />
    </ScrollView>
  );
}
