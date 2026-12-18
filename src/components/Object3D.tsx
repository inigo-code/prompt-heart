import { Image } from 'react-native';
import type { ImageStyle, StyleProp } from 'react-native';

/** The 3D objects (DESIGN.md, "3D objects"), named after the library category each one stands for. */
const OBJECTS = {
  image: require('../../assets/3d/image.webp'),
  productivity: require('../../assets/3d/productivity.webp'),
  business: require('../../assets/3d/business.webp'),
  marketing: require('../../assets/3d/marketing.webp'),
  writing: require('../../assets/3d/writing.webp'),
  coding: require('../../assets/3d/coding.webp'),
  research: require('../../assets/3d/research.webp'),
  learning: require('../../assets/3d/learning.webp'),
  career: require('../../assets/3d/career.webp'),
  prompting: require('../../assets/3d/prompting.webp'),
  bin: require('../../assets/3d/bin.webp'),
  library: require('../../assets/3d/library.webp'),
};

export type ObjectName = keyof typeof OBJECTS;
/** The objects' files, for places that need the picture itself (the prompt book embeds them). */
export const OBJECT_FILES: Record<ObjectName, number> = OBJECTS;
export const hasObject = (name: string): name is ObjectName => Object.hasOwn(OBJECTS, name);

/**
 * Decoration only, so screen readers pass over it. The picture holds a margin for its shadow: the object itself is
 * about 0.7 of `size`.
 */
export function Object3D({ name, size, style }: { name: ObjectName; size: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={OBJECTS[name]} fadeDuration={0} style={[{ width: size, height: size }, style]} accessible={false} accessibilityIgnoresInvertColors />;
}
