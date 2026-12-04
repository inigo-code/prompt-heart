// Branding and developer details shown in the app. Change them here.
export const APP_NAME = 'Prompt Heart';
/** For file names and other places spaces don't belong. */
export const APP_SLUG = 'promptheart';
export const APP_TAGLINE = 'Your AI prompts, one tap away.';

export const DEVELOPER = {
  name: 'Inigo',
  github: 'https://github.com/inigo-code',
};

/** Public pages (GitHub Pages, repo inigo-code/prompt-heart-site). The Play Store listing links to them too. */
export const LINKS = {
  privacy: 'https://heartapps.github.io/prompt-heart/privacy.html',
  deleteAccount: 'https://heartapps.github.io/prompt-heart/delete-account.html',
};

/** Prompt Heart is one of the Heart Apps. Wording matches the Heart Apps site and Watch Heart (~/.claude/heart-apps.md). */
export const HEART_APPS = {
  name: 'Heart Apps',
  line: 'Free Android apps by Inigo. No ads, no tracking, nothing to buy.',
  home: 'https://heartapps.github.io/',
};
export const SUPPORT_EMAIL = 'inigo@tosstheworld.org';

/**
 * Shown once after an update installs. Every update, whether a new build or an over-the-air one, gets a
 * new id and its own lines, so people always see what changed. A fresh install never shows it.
 */
export const WHATS_NEW = {
  id: '2026-12-04-mint-chip',
  items: [
    'The A Heart App label on the About page is in your accent colour now, mint unless you picked another',
    'Prompt Heart has a new logo: a mint-green note on ink, so it’s easy to tell apart from Watch Heart on your phone',
    'The app’s colour is now mint, to match the new logo. Prefer the old amber? Pick it in Settings under Accent colour',
  ],
};
