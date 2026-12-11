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
  id: '2026-12-11-colour-blocks-2',
  items: [
    'Words on the filter chips, buttons and app shortcuts are no longer cut off, at any text size',
    'Prompt Heart has a new look: each folder has its own paper colour, so your prompts are easy to tell apart at a glance',
    'Pinned prompts sit in a little stack on Home. Swipe the top one away, or tap Shuffle, to see the next',
    'Fill the blanks now asks for one blank at a time and shows what you’ll copy as you type',
    'The library opens on a set of colourful categories, and your Profile shows your numbers in big, bright tiles',
    '17 new prompts in the library for editing pictures: remove things, swap backgrounds, restore old photos, make stickers and more',
  ],
};
