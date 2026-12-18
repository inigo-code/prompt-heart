/*
 * Heart Apps Premium: the support screen's body (Settings › Support Heart Apps, and About). MASTER COPY in
 * Tools\expo\premium\ (see premium.ts).
 *
 * Inigo's signed note on why the apps are free (board 2 and 3), the person's own badge with the "Show my badge"
 * switch, the three levels and the chai as rows in one card, each showing its tag as it looks beside a name (board 29),
 * with a quiet outlined price to buy it; where a badge shows, and the plain line that support unlocks nothing (Grand
 * Patron includes Premium). It never opens itself.
 */
import { Fragment, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, View } from 'react-native';

import { PatronBadge } from './PatronBadge';
import { buySupport, setShowBadge } from './premium';
import type { SupportProduct } from './premium';
import { PREMIUM_COPY_EN } from './premiumUi';
import type { PremiumCopy, PremiumUi } from './premiumUi';
import { usePatron, usePremiumState, useSupportProducts } from './usePremium';

type Note = { text: string; tone: 'good' | 'bad' | 'plain' } | null;

export function SupportScreen({
  ui,
  appName,
  badgePlaces,
  countsChais,
  onShowBadge,
  copy = PREMIUM_COPY_EN,
  onBought,
}: {
  ui: PremiumUi;
  appName: string;
  /** Where this app shows a badge, one short line each ("Beside your name in friends, likes and comments"). */
  badgePlaces: string[];
  /** Apps with accounts show the chai count; Kural Heart doesn't (Play can't restore a repeatable tip). */
  countsChais: boolean;
  /** Apps with accounts: save the switch to the account too, so friends' phones and the web stop showing the badge. */
  onShowBadge?: (show: boolean) => void;
  copy?: PremiumCopy;
  /** Called once a purchase goes through (not when it's pending), so the app can mark the moment. */
  onBought?: (level: SupportProduct['level']) => void;
}) {
  const s = usePremiumState();
  const patron = usePatron();
  const products = useSupportProducts();
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<Note>(null);
  const { Text, colors: c, fonts: f } = ui;

  const buy = async (item: SupportProduct) => {
    if (busy) return;
    setBusy(item.id);
    setNote(null);
    const r = await buySupport(item);
    setBusy(null);
    if (r.kind === 'done') {
      setNote({ text: item.level === 'chai' ? `${copy.chaiName}: ${copy.chais(1)}. Thank you.` : 'Thank you.', tone: 'good' });
      onBought?.(item.level);
    } else if (r.kind === 'pending') setNote({ text: copy.pending, tone: 'plain' });
    else if (r.kind === 'error') setNote({ text: r.message, tone: 'bad' });
  };

  const levels = products.items.filter((p) => p.level !== 'chai');
  const chai = products.items.find((p) => p.level === 'chai');
  const order = ['supporter', 'patron', 'grand_patron'];
  const owned = (level: string) => !!patron.level && order.indexOf(level) <= order.indexOf(patron.level);

  const rows: { key: string; item: SupportProduct }[] = [...levels.map((item) => ({ key: item.id, item })), ...(chai ? [{ key: chai.id, item: chai }] : [])];

  const priceButton = (item: SupportProduct, label: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${item.price}`}
      onPress={() => buy(item)}
      style={({ pressed }) => [
        styles.price,
        { borderColor: c.text, borderRadius: ui.radius, opacity: busy && busy !== item.id ? 0.5 : 1 },
        pressed ? { backgroundColor: c.bg } : null,
      ]}>
      {busy === item.id ? <ActivityIndicator color={c.text} /> : <Text style={[styles.strong, { color: c.text, fontFamily: f.bodyStrong }]}>{copy.buy(item.price)}</Text>}
    </Pressable>
  );

  return (
    <View style={styles.page}>
      <Text accessibilityRole="header" style={[styles.title, { color: c.text, fontFamily: f.title }]}>
        {copy.supportTitle}
      </Text>
      <View style={styles.letter}>
        <Text style={[styles.lead, { color: c.text, fontFamily: f.body }]}>{copy.supportWhy}</Text>
        <Text style={[styles.signature, { color: c.text, fontFamily: f.signature ?? f.bodyStrong }]}>{copy.signedBy}</Text>
      </View>

      {patron.level ? (
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.line, borderRadius: ui.radius }]}>
          <View style={styles.cardRow}>
            <Text style={[styles.body, styles.flex, { color: c.muted, fontFamily: f.body }]}>{copy.yourBadge}</Text>
            <PatronBadge ui={ui} level={patron.level} copy={copy} />
          </View>
          <View style={[styles.cardRow, styles.rule, { borderTopColor: c.line }]}>
            <View style={styles.flex}>
              <Text style={[styles.body, { color: c.text, fontFamily: f.bodyStrong }]}>{copy.showBadge}</Text>
              <Text style={[styles.small, { color: c.muted, fontFamily: f.body }]}>{copy.showBadgeHint}</Text>
            </View>
            <Switch
              accessibilityLabel={copy.showBadge}
              value={patron.showBadge}
              onValueChange={(on) => {
                setShowBadge(on);
                onShowBadge?.(on);
              }}
              trackColor={{ true: c.accent, false: c.line }}
              thumbColor={patron.showBadge ? c.accentInk : c.card}
            />
          </View>
          {countsChais && patron.chais > 0 ? (
            <View style={[styles.cardRow, styles.rule, { borderTopColor: c.line }]}>
              <View style={styles.icon}>{ui.icon('cup', c.text, 20)}</View>
              <Text style={[styles.body, styles.flex, { color: c.text, fontFamily: f.body }]}>{copy.chais(patron.chais)}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {!s.available ? (
        <Text style={[styles.body, { color: c.muted, fontFamily: f.body }]}>{copy.supportUnavailable(appName)}</Text>
      ) : products.loading ? (
        <ActivityIndicator style={styles.spinner} color={c.muted} />
      ) : products.error ? (
        <View style={styles.gap}>
          <Text style={[styles.body, { color: c.muted, fontFamily: f.body }]}>{products.error}</Text>
          <Pressable accessibilityRole="button" onPress={products.reload} style={[styles.ghost, { borderColor: c.line, borderRadius: ui.radius }]}>
            <Text style={[styles.strong, { color: c.text, fontFamily: f.bodyStrong }]}>{copy.tryAgain}</Text>
          </Pressable>
        </View>
      ) : rows.length ? (
        <View style={[styles.list, { backgroundColor: c.card, borderColor: c.line, borderRadius: ui.radius }]}>
          {rows.map(({ key, item }, i) => {
            const isChai = item.level === 'chai';
            const level = item.level as 'supporter' | 'patron' | 'grand_patron';
            const name = isChai ? copy.chaiName : copy.levels[level].name;
            return (
              <Fragment key={key}>
                {i > 0 ? <View style={[styles.divider, { backgroundColor: c.line }]} /> : null}
                <View style={styles.item}>
                  <View style={[styles.flex, styles.itemText]}>
                    {isChai ? (
                      <View style={styles.chaiHead}>
                        {ui.icon('cup', c.text, 18)}
                        <Text style={[styles.strong, styles.flex, { color: c.text, fontFamily: f.bodyStrong }]}>{copy.chaiName}</Text>
                      </View>
                    ) : (
                      <PatronBadge ui={ui} level={level} copy={copy} />
                    )}
                    <Text style={[styles.small, { color: c.muted, fontFamily: f.body }]}>{isChai ? copy.chaiLine : copy.levels[level].line}</Text>
                  </View>
                  {!isChai && owned(level) ? (
                    <View style={styles.owned}>
                      {ui.icon('check', c.text, 16)}
                      <Text style={[styles.body, { color: c.text, fontFamily: f.bodyStrong }]}>{copy.yours}</Text>
                    </View>
                  ) : (
                    priceButton(item, name)
                  )}
                </View>
              </Fragment>
            );
          })}
        </View>
      ) : null}

      {note ? (
        <Text accessibilityLiveRegion="polite" style={[styles.body, { color: note.tone === 'bad' ? c.danger : note.tone === 'good' ? c.text : c.muted, fontFamily: f.body }]}>
          {note.text}
        </Text>
      ) : null}

      <Text style={[styles.body, { color: c.text, fontFamily: f.body }]}>{copy.supportPlain(appName)}</Text>
      {badgePlaces.length ? (
        <View style={styles.gap}>
          <Text accessibilityRole="header" style={[styles.section, { color: c.text, fontFamily: f.bodyStrong }]}>
            {copy.badgeShows}
          </Text>
          {badgePlaces.map((p) => (
            <View key={p} style={styles.place}>
              <View style={styles.icon}>{ui.icon('heart', c.muted, 14)}</View>
              <Text style={[styles.body, styles.flex, { color: c.muted, fontFamily: f.body }]}>{p}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 16 },
  title: { fontSize: 28, lineHeight: 34 },
  letter: { gap: 10 },
  lead: { fontSize: 16, lineHeight: 24 },
  signature: { fontSize: 18, lineHeight: 24 },
  section: { fontSize: 17, lineHeight: 22, marginTop: 6 },
  card: { borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 52 },
  rule: { borderTopWidth: StyleSheet.hairlineWidth },
  list: { borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: 16 },
  item: { minHeight: 72, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 14 },
  itemText: { gap: 6 },
  chaiHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  icon: { width: 22, alignItems: 'center' },
  place: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1 },
  strong: { fontSize: 16, lineHeight: 21 },
  body: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, lineHeight: 18 },
  gap: { gap: 10 },
  spinner: { marginVertical: 20 },
  price: { minHeight: 48, minWidth: 92, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, borderWidth: 1.5 },
  owned: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48 },
  ghost: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, paddingHorizontal: 16 },
});
