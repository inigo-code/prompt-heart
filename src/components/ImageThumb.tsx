import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useMemo } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { localImageUri } from '@/lib/images';
import type { Theme } from '@/lib/theme';
import { useSync } from '@/sync/SyncProvider';

type Props = { id: string; theme: Theme; size?: number; style?: StyleProp<ViewStyle>; radius?: number };

/** Shows an attachment from the device, or a spinner while it downloads (an icon if it isn't available yet). */
export const ImageThumb = memo(function ImageThumb({ id, theme, size = 56, style, radius = 10 }: Props) {
  const { status, imagesVersion } = useSync();
  // Looks on the phone's storage, so only when the picture changes or the sync engine has downloaded some.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const uri = useMemo(() => localImageUri(id), [id, imagesVersion]);
  const box = { width: size, height: size, borderRadius: radius };
  if (!uri) {
    return (
      <View style={[styles.placeholder, box, { backgroundColor: theme.chip }, style]}>
        {status === 'syncing' ? (
          <ActivityIndicator size="small" color={theme.textMuted} />
        ) : (
          <Ionicons name="image-outline" size={Math.min(size * 0.4, 32)} color={theme.textMuted} />
        )}
      </View>
    );
  }
  return <Image source={{ uri }} style={[box, { backgroundColor: theme.chip }, style as object]} resizeMode="cover" />;
});

const styles = StyleSheet.create({
  placeholder: { alignItems: 'center', justifyContent: 'center' },
});
