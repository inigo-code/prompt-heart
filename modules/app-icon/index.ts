import { requireOptionalNativeModule } from 'expo-modules-core';

/** Must match the aliases in plugins/withAppIcons.js and the list in AppIconModule.kt. */
export const APP_ICONS = [
  { key: 'Ink', label: 'Ink', ground: '#111418' },
  { key: 'Butter', label: 'Butter', ground: '#F7D774' },
  { key: 'Coral', label: 'Coral', ground: '#F6A488' },
  { key: 'Lilac', label: 'Lilac', ground: '#CDBDF5' },
] as const;

export type AppIconKey = (typeof APP_ICONS)[number]['key'];

type AppIconModule = {
  getIcon(): AppIconKey;
  setIcon(icon: AppIconKey): boolean;
};

// Android-only native module (modules/app-icon). Null on iOS, web, Expo Go and builds made before it existed.
export const AppIcon = requireOptionalNativeModule<AppIconModule>('AppIcon');
