// Prompt Heart's side of Premium: the shared module (src/lib/premium, master copy in Tools\expo\premium, synced by
// sync_premium.py; don't edit it here) gets this app's key, storage, look, extras and account.
import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Updates from 'expo-updates';
import { useEffect, useRef } from 'react';

import { Text } from '@/components/AppText';
import { identifyPremium, setServerEntitlements, startPremium } from '@/lib/premium';
import type { PremiumExtra, PremiumIcon, PremiumUi } from '@/lib/premium';
import { fetchMyEntitlements } from '@/lib/premiumAccount';
import { faceName, fonts } from '@/lib/fonts';
import type { Theme } from '@/lib/theme';
import { supabase } from '@/sync/supabase';
import { useSync } from '@/sync/SyncProvider';

export const PACKAGE = 'com.inigocode.promptheart';

const ICONS: Record<PremiumIcon, keyof typeof Ionicons.glyphMap> = {
  check: 'checkmark',
  star: 'star',
  heart: 'heart',
  cup: 'cafe-outline',
  restore: 'refresh',
  open: 'open-outline',
  close: 'close',
  warning: 'warning-outline',
};

/** The app's look for the shared screens. Premium's champagne gold is the theme's `premium`, apart from the accent. */
export function premiumUi(theme: Theme): PremiumUi {
  return {
    Text,
    colors: {
      bg: theme.bg,
      card: theme.card,
      line: theme.border,
      text: theme.text,
      muted: theme.textMuted,
      // Switches and the Patron outline, as the app's own switches draw them (SettingsUI ToggleRow).
      accent: theme.accentInk,
      accentInk: '#FFFFFF',
      premium: theme.premium,
      premiumInk: theme.premiumInk,
      premiumSoft: theme.premiumSoft,
      danger: theme.danger,
    },
    // The shared screens name a face and no weight, so strong text is the bold cut by its own name.
    fonts: { title: fonts.head, body: fonts.body, bodyStrong: faceName(fonts.body, 700) },
    radius: 22,
    icon: (name, color, size) => <Ionicons name={ICONS[name]} color={color} size={size} />,
  };
}

/**
 * The nine extras (the board, Inigo 2026-12-18: "do them all"). Worded so nothing free moves behind Premium: blanks,
 * version history, categories, tags, search, the library, sharing as text, backup, export, the pinned widget, light
 * and dark and the four accents are free today and stay free. Keep this list level with every Premium lock.
 */
export const PREMIUM_EXTRAS: PremiumExtra[] = [
  { key: 'blanks', title: 'Smarter blanks', body: 'Blanks that are a list of choices, a number, a date, or a line you can switch off. Save sets of answers by name and pick one again in a tap. Blanks and their defaults stay free.' },
  { key: 'chains', title: 'Prompt chains', body: 'Prompts that run in steps. Copy step 1, paste it in your AI app, come back, and step 2 is ready. An answer typed once fills every step.' },
  { key: 'compare', title: 'Compare versions', body: 'See what changed between any two versions, put back one change, and give a version a name. Version history stays free.' },
  { key: 'smart', title: 'Smart categories', body: 'Categories that fill themselves from rules you read as a sentence, and categories inside categories. Tags and search stay free.' },
  { key: 'links', title: 'Share as a link', body: 'A prompt or a whole category as a page anyone can read, copy or save to their own Prompt Heart. Turn the link off any time.' },
  { key: 'packs', title: 'Prompt packs', body: 'Power packs written for Claude, ChatGPT, Gemini, Grok and Perplexity, each around what that AI does best, and sets made for one job, like a job hunt or a small shop. A new pack each month. The whole library stays free.' },
  { key: 'cards', title: 'Prompt cards and the prompt book', body: 'The whole prompt as a picture worth posting, on the paper you pick, and your prompts as a designed PDF book with a cover and a page for each category. Backup and export stay free.' },
  { key: 'widgets', title: 'More widgets', body: 'A category widget on its own paper, and a grid of small cards that copy in one tap. The pinned widget stays free.' },
  { key: 'papers', title: 'Papers and app icons', body: 'Other sets of card papers, Chalk, Riso and Midnight, and the note icon on other grounds. Light, dark and the four accents stay free.' },
];

export const BADGE_PLACES = ['On your profile and in Settings', 'On your prompt cards and in the prompt book, if you switch it on'];

/**
 * Starts Premium once the saved sign-in has been looked for, follows the account on sign-in and sign-out, and reads
 * the account's row (written by the RevenueCat webhook) after each sync. Renders nothing; sits inside SyncProvider.
 */
export function PremiumAccount() {
  const { authChecked, user, lastSyncedAt } = useSync();
  const userId = user?.id ?? null;
  const started = useRef(false);
  const known = useRef<string | null>(null);

  useEffect(() => {
    if (!authChecked) return;
    if (!started.current) {
      started.current = true;
      known.current = userId;
      void startPremium({
        apiKey: process.env.EXPO_PUBLIC_REVENUECAT_KEY,
        isPlayBuild: Updates.channel === 'production',
        packageName: PACKAGE,
        storage: AsyncStorage,
        userId,
        countChais: true,
      });
      return;
    }
    if (known.current !== userId) {
      known.current = userId;
      void identifyPremium(userId);
    }
  }, [authChecked, userId]);

  useEffect(() => {
    if (!supabase || !userId) return;
    let live = true;
    fetchMyEntitlements(supabase, userId)
      .then((row) => {
        // No row reads as nothing on the account (the store's own answer still counts); offline keeps the last answer.
        if (live && row !== undefined) setServerEntitlements(row);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [userId, lastSyncedAt]);

  return null;
}
