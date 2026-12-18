import * as Clipboard from 'expo-clipboard';
import type { WidgetInfo, WidgetRepresentation, WidgetTaskHandlerProps } from 'react-native-android-widget';

import { CATEGORY_WIDGET, QUICK_WIDGET, categoryWidgetData, forgetWidgetFolder, queueWidgetCopy, quickWidgetData, readWidgetFolder, readWidgetStore } from './data';
import { categoryWidget, quickWidget } from './PremiumWidgets';
import { promptsWidget } from './PromptsWidget';

const COPIED_FOR_MS = 1800;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Store = Awaited<ReturnType<typeof readWidgetStore>>;

/** Draws any of the app's widgets from what's stored: the free Prompts widget, or a Premium one. */
export async function drawWidget(info: WidgetInfo, store: Store, copiedId?: string): Promise<WidgetRepresentation> {
  if (info.widgetName === CATEGORY_WIDGET) {
    const folderId = await readWidgetFolder(info.widgetId);
    return categoryWidget(categoryWidgetData(store.data, store.prompts, store.folders, folderId, store.access), info.height, copiedId);
  }
  if (info.widgetName === QUICK_WIDGET) return quickWidget(quickWidgetData(store.data, store.access), info.width, info.height, copiedId);
  return promptsWidget(store.data, info.height, copiedId);
}

/** Runs in the background whenever a widget is added, resized, updated or tapped. */
export async function widgetTaskHandler({ widgetInfo, widgetAction, clickAction, clickActionData, renderWidget }: WidgetTaskHandlerProps) {
  if (widgetAction === 'WIDGET_DELETED') {
    if (widgetInfo.widgetName === CATEGORY_WIDGET) await forgetWidgetFolder(widgetInfo.widgetId);
    return;
  }
  const store = await readWidgetStore();
  // Any live prompt can be copied: a Category widget shows prompts beyond the free widget's twelve.
  const prompt = clickAction === 'COPY' ? store.prompts.find((p) => p.id === clickActionData?.id && p.deletedAt === null) : undefined;
  const premiumWidget = widgetInfo.widgetName === CATEGORY_WIDGET || widgetInfo.widgetName === QUICK_WIDGET;
  if (widgetAction !== 'WIDGET_CLICK' || !prompt || store.data.appLock || (premiumWidget && !store.access.premium)) {
    renderWidget(await drawWidget(widgetInfo, store));
    return;
  }
  // Copy straight from the home screen, mark the row for a moment, and let the app count it later.
  await Clipboard.setStringAsync(prompt.body);
  await queueWidgetCopy(prompt.id);
  renderWidget(await drawWidget(widgetInfo, store, prompt.id));
  await wait(COPIED_FOR_MS);
  renderWidget(await drawWidget(widgetInfo, store));
}
