import { memo, useMemo } from 'react';
import type { StyleProp, TextStyle } from 'react-native';

import { Text } from '@/components/AppText';
import { previewParts } from '@/lib/format';
import type { Theme } from '@/lib/theme';

/**
 * A prompt's opening lines for a card. A blank with a default sits on a marker stroke (`theme.mark`); one with
 * nothing to fill it yet is underlined, so you can see what's left before you copy.
 */
export const MarkedPreview = memo(function MarkedPreview({
  body,
  theme,
  lines,
  style,
}: {
  body: string;
  theme: Theme;
  lines: number;
  style?: StyleProp<TextStyle>;
}) {
  const parts = useMemo(() => previewParts(body), [body]);
  return (
    <Text style={style} numberOfLines={lines}>
      {parts.map((p, i) =>
        p.blank === 'filled' ? (
          <Text key={i} style={{ backgroundColor: theme.mark, color: theme.markInk, fontWeight: '700' }}>
            {` ${p.text} `}
          </Text>
        ) : p.blank === 'empty' ? (
          <Text key={i} style={{ color: theme.text, fontWeight: '600', textDecorationLine: 'underline' }}>
            {p.text}
          </Text>
        ) : (
          p.text
        ),
      )}
    </Text>
  );
});
