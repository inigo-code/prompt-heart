import { useEffect } from 'react';
import { AppState } from 'react-native';
import { requestWidgetUpdate } from 'react-native-android-widget';

import { useActivity } from '@/profile/ActivityProvider';
import { useSettings } from '@/settings/SettingsProvider';
import { usePromptStore } from '@/store/PromptStore';

import { usePremiumState } from '@/lib/premium';

import { CATEGORY_WIDGET, QUICK_WIDGET, WIDGET_NAME, readWidgetStore, setWidgetPremium, takeWidgetCopies, widgetData } from './data';
import { promptsWidget } from './PromptsWidget';
import { drawWidget } from './task-handler';

/** Keeps the home-screen widget in step with the app, and counts copies made from it. */
export function useWidgetSync() {
  const { ready, prompts, folders, recordCopy } = usePromptStore();
  const { settings, ready: settingsReady } = useSettings();
  const { logCopy } = useActivity();
  const { appLock, widgetWhileLocked, themeMode, accent } = settings;
  const { premium, available } = usePremiumState();
  const access = premium ? 'open' : available ? 'locked' : 'hidden';

  useEffect(() => {
    if (!ready || !settingsReady) return;
    const draw = () => {
      const data = widgetData(prompts, folders, settings);
      requestWidgetUpdate({ widgetName: WIDGET_NAME, renderWidget: (info) => promptsWidget(data, info.height) }).catch(() => {});
      // The Premium widgets read the store the way they do when the app is closed, after the flag is written.
      void setWidgetPremium(access).then(async () => {
        const store = await readWidgetStore();
        for (const widgetName of [CATEGORY_WIDGET, QUICK_WIDGET]) requestWidgetUpdate({ widgetName, renderWidget: (info) => drawWidget(info, store) }).catch(() => {});
      });
    };
    const t = setTimeout(draw, 800);
    // A resize can leave the widget's tap areas out of date without telling us, and the library then drops
    // every tap. Drawing again when the app opens refreshes them.
    const sub = AppState.addEventListener('change', (state) => state === 'active' && draw());
    return () => {
      clearTimeout(t);
      sub.remove();
    };
    // Only what the widget shows; other settings changes don't need a redraw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, settingsReady, prompts, folders, appLock, widgetWhileLocked, themeMode, accent, access]);

  useEffect(() => {
    if (!ready) return;
    let counting = false;
    const count = async () => {
      if (counting) return;
      counting = true;
      // recordCopy looks the prompt up itself, so prompts made since the app opened count too.
      for (const copy of await takeWidgetCopies()) {
        recordCopy(copy.id, copy.at);
        logCopy(undefined, copy.at);
      }
      counting = false;
    };
    count();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && count());
    return () => sub.remove();
  }, [ready, recordCopy, logCopy]);
}
