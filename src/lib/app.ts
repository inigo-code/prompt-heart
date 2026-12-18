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
  line: 'Free Android apps by Inigo. No ads, no tracking.',
  home: 'https://heartapps.github.io/',
};
export const SUPPORT_EMAIL = 'inigo@tosstheworld.org';

/**
 * Shown once after an update installs. Every update, whether a new build or an over-the-air one, gets a
 * new id and its own lines, so people always see what changed. A fresh install never shows it.
 */
export const WHATS_NEW = {
  id: '2026-12-18-premium-on',
  /** Shown to everyone. */
  items: [
    'Blanks now show their name or their default in your prompts, without the marks you typed',
    'Someone sent you a Prompt Heart link? It opens in the app, where one tap saves the prompts. Saving is free',
  ],
  /** Shown only where Premium is sold (the Google Play version). */
  premiumItems: [
    'Prompt Heart Premium is here. Everything that was free stays free',
    'Smarter blanks with lists, numbers and dates, chains of prompts copied one step at a time, and smart categories that fill themselves',
    'Compare any two versions of a prompt, share prompts as a link, monthly prompt packs, prompt cards and a PDF prompt book',
    'Two new widgets, and new papers and app icons',
  ],
};
