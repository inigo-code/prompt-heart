import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_NAME } from '@/lib/app';
import { PremiumScreen } from '@/lib/premium';
import { PREMIUM_EXTRAS, premiumUi } from '@/lib/premiumSetup';
import { useTheme } from '@/lib/theme';

/** Settings › Prompt Heart Premium. The shared screen draws its own title, so the header has none. */
export default function PremiumPage() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: theme.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
      <PremiumScreen ui={premiumUi(theme)} appName={APP_NAME} extras={PREMIUM_EXTRAS} onBought={(plan) => router.push({ pathname: '/welcome', params: { kind: plan } })} />
    </ScrollView>
  );
}
