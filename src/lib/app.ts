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
  id: '2026-12-12-colour-blocks-3',
  items: [
    'Prompt Heart has a new look: each folder has its own paper colour, so your prompts are easy to tell apart at a glance',
    'Pinned prompts sit in a little stack on Home. Swipe the top one away, or tap Shuffle, to see the next',
    'Fill the blanks asks for one blank at a time, shows what you’ll copy, and says how many are still empty',
    'The library opens on colourful categories, and your Profile shows your numbers in big, bright tiles',
    '17 new prompts for editing pictures: remove things, swap backgrounds, restore old photos and more',
    'The logo is back on Home, Open in names each AI app again, and no words are cut off at any text size',
  ],
};
