import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_400Regular_Italic } from '@expo-google-fonts/figtree/400Regular_Italic';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { Figtree_800ExtraBold } from '@expo-google-fonts/figtree/800ExtraBold';

// The two faces of the look (DESIGN.md), loaded at start-up so they also arrive with over-the-air updates. One family
// name each, with a face per weight, so screens pick a cut with fontWeight alone.
// One registered name per cut, matching lib/fonts.ts FACES; AppText picks the name from fontFamily and fontWeight.
export const FONT_FACES = {
  'Figtree-400': Figtree_400Regular,
  'Figtree-400i': Figtree_400Regular_Italic,
  'Figtree-500': Figtree_500Medium,
  'Figtree-600': Figtree_600SemiBold,
  'Figtree-700': Figtree_700Bold,
  'Figtree-800': Figtree_800ExtraBold,
  'Bricolage-700': BricolageGrotesque_700Bold,
  'Bricolage-800': BricolageGrotesque_800ExtraBold,
};
