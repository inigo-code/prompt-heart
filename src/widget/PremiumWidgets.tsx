import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget';
import type { ColorProp, WidgetRepresentation } from 'react-native-android-widget';

import { paper as paperOf, paperFor } from '@/lib/paper';
import { buildTheme } from '@/lib/theme';

import type { CategoryWidgetData, QuickWidgetData, WidgetPrompt } from './data';
import { WIDGET_LOGO } from './logo';

// Premium widgets (the board's H): a category on its own paper, and a grid of small cards. Ink on paper, like the
// cards in the app; light and dark only change the ground around the grid.
const INK = '#111418' as ColorProp;
const INK_SOFT = 'rgba(17,20,24,0.62)' as ColorProp;
const ON_PAPER = 'rgba(255,255,255,0.55)' as ColorProp;
const COPIED = 'rgba(255,255,255,0.92)' as ColorProp;
const hex = (c: string) => c as ColorProp;
const fillUri = (id: string) => `promptnotes://prompt/${id}?copy=1`;

const ROW = 58;
const FRAME = 66;
const rowsThatFit = (height: number) => Math.max(1, Math.floor((height - FRAME) / ROW));

const action = (p: WidgetPrompt) =>
  p.blanks ? { clickAction: 'OPEN_URI', clickActionData: { uri: fillUri(p.id) } } : { clickAction: 'COPY', clickActionData: { id: p.id } };

/** Shown in place of a Premium widget without Premium, or while App lock hides prompts. Taps open the app. */
function Note({ title, line, paper, uri }: { title: string; line: string; paper: string; uri?: string }) {
  return (
    <FlexWidget
      {...(uri ? { clickAction: 'OPEN_URI', clickActionData: { uri } } : { clickAction: 'OPEN_APP' })}
      style={{ height: 'match_parent', width: 'match_parent', flexDirection: 'column', justifyContent: 'center', padding: 18, borderRadius: 24, backgroundColor: hex(paper) }}
    >
      <ImageWidget image={WIDGET_LOGO as `data:image${string}`} imageWidth={28} imageHeight={28} radius={8} />
      <TextWidget text={title} style={{ fontSize: 16, fontWeight: '700', marginTop: 10, color: INK }} />
      <TextWidget text={line} style={{ fontSize: 13, marginTop: 2, color: INK_SOFT }} />
    </FlexWidget>
  );
}

function CategoryWidget({ data, height, copiedId }: { data: CategoryWidgetData; height: number; copiedId?: string }) {
  const folder = data.folder;
  const paper = folder ? paperFor(folder.color) : paperOf('butter');
  if (!data.premium) return data.sold ? <Note title="A category on its paper" line="Comes with Premium. Tap to see it." paper={paper} uri="promptnotes://premium" /> : <Note title="A category on its paper" line="Not in this version of Prompt Heart" paper={paper} />;
  if (data.appLock) return <Note title="Prompt Heart is locked" line="Tap to unlock" paper={paper} />;
  if (!folder) return <Note title="Pick a category" line="Its category was deleted. Hold the widget to pick another." paper={paper} />;
  const fit = rowsThatFit(height);
  const shown = data.prompts.slice(0, fit);
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel={`Open Prompt Heart, ${folder.name}`}
      style={{ height: 'match_parent', width: 'match_parent', flexDirection: 'column', padding: 12, borderRadius: 24, backgroundColor: hex(paper) }}
    >
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, paddingLeft: 6 }}>
        <TextWidget text={folder.name} maxLines={1} truncate="END" style={{ fontSize: 19, fontWeight: '800', color: INK }} />
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: `promptnotes://prompt/new?folderId=${encodeURIComponent(folder.id)}` }}
          accessibilityLabel={`New prompt in ${folder.name}`}
          style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: INK }}
        >
          <TextWidget text="+" style={{ fontSize: 22, fontWeight: '700', color: hex('#7FD8B4') }} />
        </FlexWidget>
      </FlexWidget>
      {shown.length === 0 ? (
        <FlexWidget style={{ flex: 1, width: 'match_parent', justifyContent: 'center', paddingLeft: 6 }}>
          <TextWidget text="No prompts here yet. Tap + to write one." style={{ fontSize: 13, color: INK_SOFT }} />
        </FlexWidget>
      ) : (
        <FlexWidget style={{ flex: 1, width: 'match_parent', flexDirection: 'column' }}>
          {shown.map((p, i) => (
            <FlexWidget
              key={p.id}
              {...action(p)}
              accessibilityLabel={p.blanks ? `Fill in and copy ${p.title}` : `Copy ${p.title}`}
              style={{
                width: 'match_parent',
                ...(shown.length === fit ? { flex: 1 } : {}),
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: i === shown.length - 1 ? 0 : 6,
                paddingVertical: 10,
                paddingHorizontal: 14,
                borderRadius: 16,
                backgroundColor: p.id === copiedId ? COPIED : ON_PAPER,
              }}
            >
              <FlexWidget style={{ flex: 1 }}>
                <TextWidget text={p.title} maxLines={1} truncate="END" style={{ fontSize: 15, fontWeight: '700', color: INK }} />
              </FlexWidget>
              <TextWidget text={p.id === copiedId ? 'Copied' : p.blanks ? 'Fill' : 'Copy'} style={{ fontSize: 13, fontWeight: '700', marginLeft: 10, color: p.id === copiedId ? INK : INK_SOFT }} />
            </FlexWidget>
          ))}
        </FlexWidget>
      )}
    </FlexWidget>
  );
}

function QuickWidget({ data, dark, width, height, copiedId }: { data: QuickWidgetData; dark: boolean; width: number; height: number; copiedId?: string }) {
  const theme = buildTheme(dark, data.accent);
  if (!data.premium) return data.sold ? <Note title="Quick copy" line="Comes with Premium. Tap to see it." paper={paperOf('lilac')} uri="promptnotes://premium" /> : <Note title="Quick copy" line="Not in this version of Prompt Heart" paper={paperOf('lilac')} />;
  if (data.appLock) return <Note title="Prompt Heart is locked" line="Tap to unlock" paper={paperOf('stone')} />;
  if (!data.prompts.length) return <Note title="No prompts yet" line="Tap to write your first" paper={paperOf('lime')} uri="promptnotes://prompt/new" />;
  // Narrow (a 2-wide widget on most phones), a card is too thin for a title, so the prompts stack as rows instead.
  const columns = width >= 220 ? 2 : 1;
  const rows = columns === 2 ? Math.max(1, Math.min(3, Math.floor((height - 16) / 72))) : Math.max(1, Math.min(6, Math.floor((height - 16) / 50)));
  const cards = data.prompts.slice(0, rows * columns);
  const lines: WidgetPrompt[][] = [];
  for (let i = 0; i < cards.length; i += columns) lines.push(cards.slice(i, i + columns));
  const half = Math.max(60, (width - 16 - 8) / 2);
  const label = (p: WidgetPrompt) => (p.id === copiedId ? 'Copied' : p.blanks ? 'Fill' : 'Copy');
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel="Open Prompt Heart"
      style={{ height: 'match_parent', width: 'match_parent', flexDirection: 'column', padding: 8, borderRadius: 24, backgroundColor: hex(theme.card) }}
    >
      {lines.map((line, r) => (
        <FlexWidget key={r} style={{ flex: 1, width: 'match_parent', flexDirection: 'row', marginBottom: r === lines.length - 1 ? 0 : columns === 2 ? 8 : 6 }}>
          {line.map((p, c) =>
            columns === 2 ? (
              <FlexWidget
                key={p.id}
                {...action(p)}
                accessibilityLabel={p.blanks ? `Fill in and copy ${p.title}` : `Copy ${p.title}`}
                style={{
                  width: half,
                  height: 'match_parent',
                  marginRight: c === 0 ? 8 : 0,
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: 12,
                  borderRadius: 18,
                  backgroundColor: p.id === copiedId ? COPIED : hex(paperFor(p.color ?? '')),
                }}
              >
                <TextWidget text={p.title} maxLines={2} truncate="END" style={{ fontSize: 14, fontWeight: '700', color: INK }} />
                <TextWidget text={label(p)} style={{ fontSize: 12, fontWeight: '700', color: INK_SOFT }} />
              </FlexWidget>
            ) : (
              <FlexWidget
                key={p.id}
                {...action(p)}
                accessibilityLabel={p.blanks ? `Fill in and copy ${p.title}` : `Copy ${p.title}`}
                style={{
                  width: 'match_parent',
                  height: 'match_parent',
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  borderRadius: 16,
                  backgroundColor: p.id === copiedId ? COPIED : hex(paperFor(p.color ?? '')),
                }}
              >
                <FlexWidget style={{ flex: 1 }}>
                  <TextWidget text={p.title} maxLines={1} truncate="END" style={{ fontSize: 14, fontWeight: '700', color: INK }} />
                </FlexWidget>
                <TextWidget text={label(p)} style={{ fontSize: 12, fontWeight: '700', marginLeft: 8, color: INK_SOFT }} />
              </FlexWidget>
            ),
          )}
        </FlexWidget>
      ))}
    </FlexWidget>
  );
}

export function categoryWidget(data: CategoryWidgetData, height: number, copiedId?: string): WidgetRepresentation {
  // On paper, light and dark look the same.
  return <CategoryWidget data={data} height={height} copiedId={copiedId} />;
}

export function quickWidget(data: QuickWidgetData, width: number, height: number, copiedId?: string): WidgetRepresentation {
  const shared = { data, width, height, copiedId };
  if (data.themeMode === 'light') return <QuickWidget {...shared} dark={false} />;
  if (data.themeMode === 'dark') return <QuickWidget {...shared} dark />;
  return { light: <QuickWidget {...shared} dark={false} />, dark: <QuickWidget {...shared} dark /> };
}
