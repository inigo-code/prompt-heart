/**
 * Development only: in the web preview, `localStorage.premiumPreview = 'open'` or `'locked'` shows the extras as they
 * look with or without Premium, where billing never runs. Release builds ignore it.
 */
export function premiumPreview(): 'open' | 'locked' | null {
  if (!__DEV__ || typeof localStorage === 'undefined') return null;
  const v = localStorage.getItem('premiumPreview');
  return v === 'open' || v === 'locked' ? v : null;
}
