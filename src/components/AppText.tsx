import { forwardRef } from 'react';
import type { ComponentProps, ComponentRef } from 'react';
import { Text as RNText, TextInput as RNTextInput, StyleSheet } from 'react-native';

import { withFace } from '@/lib/fonts';

import { useTheme } from '@/lib/theme';

/** Text still grows with the phone's font size, up to this much, so large settings don't break layouts. */
const MAX_FONT_SCALE = 1.3;
/** Figtree is every text's face unless a style names another (titles use fonts.head). fontWeight picks the cut, which
 *  withFace turns into that cut's own font name (see lib/fonts.ts for why). */
const face = (style: ComponentProps<typeof RNText>['style']) => withFace(StyleSheet.flatten(style) ?? {});
/** Selected text keeps its own colour, so the highlight has to stay see-through. */
const selection = (accent: string) => `${accent}66`;

function SelectableText(props: ComponentProps<typeof RNText>) {
  const theme = useTheme();
  return <RNText maxFontSizeMultiplier={MAX_FONT_SCALE} selectionColor={selection(theme.accent)} {...props} style={face(props.style)} />;
}

export function Text(props: ComponentProps<typeof RNText>) {
  if (props.selectable) return <SelectableText {...props} />;
  return <RNText maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} style={face(props.style)} />;
}

export const TextInput = forwardRef<ComponentRef<typeof RNTextInput>, ComponentProps<typeof RNTextInput>>(function TextInput(props, ref) {
  const theme = useTheme();
  return (
    <RNTextInput
      ref={ref}
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      selectionColor={selection(theme.accent)}
      selectionHandleColor={theme.accent}
      cursorColor={theme.accent}
      {...props}
      style={withFace(StyleSheet.flatten(props.style) ?? {})}
    />
  );
});
