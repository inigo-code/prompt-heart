/*
 * Heart Apps Premium: the Premium screen's body. MASTER COPY in Tools\expo\premium\ (see premium.ts).
 *
 * The app puts it inside its own screen (its header, its back button) at Settings › Premium, and opens the same
 * screen when someone taps a Premium mark. The look was picked from the board (premium\board, 2026-12-13):
 * - Inigo's short note, signed, and "Everything you use today stays free." (board 2 and 3)
 * - what Premium adds as a plain ticked list, each with the app's own preview (board 8)
 * - Yearly, Monthly and Once as rows in one card, Yearly chosen first and marked Best value (board 1)
 * - one button in Premium's colour; Premium's colour marks only the choice and that button (board 10)
 * - for someone with Premium, a receipt instead of the note: Active, the plan, when it renews or ends (board 28)
 * - Restore purchases, Manage subscription, and the renewal terms in plain words
 * Nothing on it moves on its own, and it never opens itself.
 */
import { Fragment, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { buyPremium, openManageSubscription, restorePremium } from './premium';
import type { PremiumOption } from './premium';
import { PREMIUM_COPY_EN } from './premiumUi';
import type { PremiumCopy, PremiumExtra, PremiumUi } from './premiumUi';
import { usePremiumOptions, usePremiumState } from './usePremium';

type Note = { text: string; tone: 'good' | 'bad' | 'plain' } | null;

const ORDER: PremiumOption['plan'][] = ['yearly', 'monthly', 'lifetime'];

function dateOf(ms: number | null): string | null {
  return ms === null ? null : new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** onBought: called once a purchase goes through (not when it's pending), so the app can mark the moment. */
export function PremiumScreen({
  ui,
  appName,
  extras,
  copy = PREMIUM_COPY_EN,
  onBought,
}: {
  ui: PremiumUi;
  appName: string;
  extras: PremiumExtra[];
  copy?: PremiumCopy;
  onBought?: (plan: PremiumOption['plan']) => void;
}) {
  const s = usePremiumState();
  const options = usePremiumOptions();
  const [chosen, setChosen] = useState<PremiumOption['plan']>('yearly');
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const [note, setNote] = useState<Note>(null);
  const { Text, colors: c, fonts: f } = ui;

  const subscribed = s.premium && (s.premiumKind === 'monthly' || s.premiumKind === 'yearly');
  const keeps = s.premium && !subscribed; // Once, Grand Patron, or the account says so: nothing left to buy
  const shown = (subscribed ? options.items.filter((o) => o.plan === 'lifetime') : options.items)
    .slice()
    .sort((a, b) => ORDER.indexOf(a.plan) - ORDER.indexOf(b.plan));
  const pick = shown.find((o) => o.plan === chosen) ?? shown.find((o) => o.plan === 'yearly') ?? shown[0];

  const buy = async () => {
    if (!pick || busy) return;
    setBusy('buy');
    setNote(null);
    const r = await buyPremium(pick);
    setBusy(null);
    if (r.kind === 'done') {
      setNote({ text: copy.thanks, tone: 'good' });
      onBought?.(pick.plan);
    } else if (r.kind === 'pending') setNote({ text: copy.pending, tone: 'plain' });
    else if (r.kind === 'error') setNote({ text: r.message, tone: 'bad' });
  };

  const restore = async () => {
    if (busy) return;
    setBusy('restore');
    setNote(null);
    const r = await restorePremium();
    setBusy(null);
    if ('error' in r) setNote({ text: r.error, tone: 'bad' });
    else setNote({ text: r.found ? copy.restoredFound : copy.restoredNone, tone: r.found ? 'good' : 'plain' });
  };

  const buyLabel = (o: PremiumOption): string => {
    if (o.plan === 'lifetime') return copy.buyOnce(o.price);
    const period = o.plan === 'yearly' ? 'year' : 'month';
    return o.trialDays ? copy.startTrial(o.trialDays) : copy.subscribe(o.price, period);
  };

  const priceLine = (o: PremiumOption): string =>
    o.plan === 'lifetime' ? copy.oncePrice(o.price) : o.plan === 'yearly' ? copy.perYear(o.price) : copy.perMonth(o.price);

  const detailLine = (o: PremiumOption): string => {
    if (o.plan === 'lifetime') return copy.once;
    const period = o.plan === 'yearly' ? 'year' : 'month';
    if (o.trialDays) return copy.trialThen(o.trialDays, o.price, period);
    if (o.plan === 'yearly') return [o.perMonth ? copy.perMonth(o.perMonth) : null, o.savePercent ? copy.save(o.savePercent) : null].filter(Boolean).join(' · ');
    return '';
  };

  if (!s.ready) {
    return (
      <View style={[styles.center, { backgroundColor: c.bg }]}>
        <ActivityIndicator color={c.muted} />
      </View>
    );
  }

  const until = dateOf(s.premiumUntil);

  return (
    <View style={styles.page}>
      <Text accessibilityRole="header" style={[styles.title, { color: c.text, fontFamily: f.title }]}>
        {copy.premiumTitle(appName)}
      </Text>

      {s.premium ? (
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.line, borderRadius: ui.radius }]}>
          <View style={styles.receiptHead}>
            <Text style={[styles.strong, styles.flex, { color: c.text, fontFamily: f.bodyStrong }]}>{copy.youHave}</Text>
            <View style={styles.status}>
              <View style={[styles.dot, { backgroundColor: s.billingIssue ? c.danger : c.premium }]} />
              <Text style={[styles.small, { color: s.billingIssue ? c.danger : c.text, fontFamily: f.bodyStrong }]}>
                {s.billingIssue ? copy.paymentProblem : copy.active}
              </Text>
            </View>
          </View>
          {s.premiumKind ? (
            <View style={[styles.receiptRow, styles.rule, { borderTopColor: c.line }]}>
              <Text style={[styles.body, { color: c.muted, fontFamily: f.body }]}>{copy.plan}</Text>
              <Text style={[styles.body, styles.value, { color: c.text, fontFamily: f.bodyStrong }]}>{copy.kinds[s.premiumKind]}</Text>
            </View>
          ) : null}
          {until && (s.premiumKind === 'monthly' || s.premiumKind === 'yearly') ? (
            <View style={[styles.receiptRow, styles.rule, { borderTopColor: c.line }]}>
              <Text style={[styles.body, { color: c.muted, fontFamily: f.body }]}>{s.willRenew ? copy.renews : copy.ends}</Text>
              <Text style={[styles.body, styles.value, { color: c.text, fontFamily: f.bodyStrong }]}>{until}</Text>
            </View>
          ) : null}
          {s.billingIssue ? (
            <View style={[styles.receiptRow, styles.rule, { borderTopColor: c.line }]}>
              {ui.icon('warning', c.danger, 18)}
              <Text style={[styles.small, styles.flex, { color: c.danger, fontFamily: f.body }]}>{copy.billingIssue}</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.letter}>
          <Text style={[styles.lead, { color: c.text, fontFamily: f.body }]}>{copy.premiumNote(appName)}</Text>
          <Text style={[styles.lead, { color: c.text, fontFamily: f.bodyStrong }]}>{copy.staysFree}</Text>
          <Text style={[styles.signature, { color: c.text, fontFamily: f.signature ?? f.bodyStrong }]}>{copy.signedBy}</Text>
        </View>
      )}

      <Text accessibilityRole="header" style={[styles.section, { color: c.text, fontFamily: f.bodyStrong }]}>
        {copy.whatYouGet}
      </Text>
      <View style={styles.extras}>
        {extras.map((x) => (
          <View key={x.key} style={styles.extra}>
            <View style={styles.tick}>{ui.icon('check', c.text, 20)}</View>
            <View style={[styles.flex, styles.extraText]}>
              <Text style={[styles.strong, { color: c.text, fontFamily: f.bodyStrong }]}>{x.title}</Text>
              <Text style={[styles.body, { color: c.muted, fontFamily: f.body }]}>{x.body}</Text>
              {x.soon ? <Text style={[styles.small, { color: c.muted, fontFamily: f.bodyStrong }]}>{copy.soon}</Text> : null}
              {x.preview ? <View style={styles.preview}>{x.preview}</View> : null}
            </View>
          </View>
        ))}
      </View>

      {!s.available ? (
        <Text style={[styles.body, { color: c.muted, fontFamily: f.body }]}>{copy.unavailable(appName)}</Text>
      ) : keeps ? null : options.loading ? (
        <ActivityIndicator style={styles.spinner} color={c.muted} />
      ) : options.error || shown.length === 0 ? (
        <View style={styles.gap}>
          <Text style={[styles.body, { color: c.muted, fontFamily: f.body }]}>{options.error}</Text>
          <Pressable accessibilityRole="button" onPress={options.reload} style={[styles.ghost, { borderColor: c.line, borderRadius: ui.radius }]}>
            <Text style={[styles.strong, { color: c.text, fontFamily: f.bodyStrong }]}>{copy.tryAgain}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.gap}>
          {subscribed ? <Text style={[styles.small, { color: c.muted, fontFamily: f.body }]}>{copy.alreadySubscribed}</Text> : null}
          <View accessibilityRole="radiogroup" style={[styles.plans, { backgroundColor: c.card, borderColor: c.line, borderRadius: ui.radius }]}>
            {shown.map((o, i) => {
              const on = pick?.plan === o.plan;
              const detail = detailLine(o);
              return (
                <Fragment key={o.plan}>
                  {i > 0 ? <View style={[styles.divider, { backgroundColor: c.line }]} /> : null}
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={[copy[o.plan], priceLine(o), detail, o.plan === 'yearly' && !subscribed ? copy.bestValue : ''].filter(Boolean).join(', ')}
                    onPress={() => setChosen(o.plan)}
                    style={({ pressed }) => [styles.option, pressed ? { backgroundColor: c.bg } : null]}>
                    <View style={styles.flex}>
                      {o.plan === 'yearly' && !subscribed ? (
                        <View style={[styles.tag, { backgroundColor: c.premium }]}>
                          <Text style={[styles.tagText, { color: c.premiumInk, fontFamily: f.bodyStrong }]}>{copy.bestValue}</Text>
                        </View>
                      ) : null}
                      <View style={styles.planLine}>
                        <Text style={[styles.planName, { color: c.text, fontFamily: f.bodyStrong }]}>{copy[o.plan]}</Text>
                        <Text style={[styles.planName, { color: c.muted, fontFamily: f.body }]}>·</Text>
                        <Text style={[styles.planName, { color: c.text, fontFamily: f.bodyStrong }]}>{priceLine(o)}</Text>
                      </View>
                      {detail ? <Text style={[styles.small, { color: c.muted, fontFamily: f.body }]}>{detail}</Text> : null}
                    </View>
                    <View style={[styles.radio, on ? { backgroundColor: c.premium, borderColor: c.premium } : { borderColor: c.muted }]}>
                      {on ? ui.icon('check', c.premiumInk, 16) : null}
                    </View>
                  </Pressable>
                </Fragment>
              );
            })}
          </View>
          {pick ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: busy === 'buy', disabled: !!busy }}
              onPress={buy}
              style={[styles.primary, { backgroundColor: c.premium, borderRadius: ui.radius, opacity: busy ? 0.7 : 1 }]}>
              {busy === 'buy' ? <ActivityIndicator color={c.premiumInk} /> : <Text style={[styles.strong, { color: c.premiumInk, fontFamily: f.bodyStrong }]}>{buyLabel(pick)}</Text>}
            </Pressable>
          ) : null}
        </View>
      )}

      {note ? (
        <Text accessibilityLiveRegion="polite" style={[styles.body, { color: note.tone === 'bad' ? c.danger : note.tone === 'good' ? c.text : c.muted, fontFamily: f.body }]}>
          {note.text}
        </Text>
      ) : null}

      {s.available ? (
        <View style={styles.links}>
          <Pressable accessibilityRole="button" onPress={restore} style={styles.link}>
            {busy === 'restore' ? <ActivityIndicator color={c.muted} /> : null}
            <Text style={[styles.body, styles.underline, { color: c.text, fontFamily: f.bodyStrong }]}>{copy.restore}</Text>
          </Pressable>
          {subscribed ? (
            <Pressable accessibilityRole="link" onPress={openManageSubscription} style={styles.link}>
              <Text style={[styles.body, styles.underline, { color: c.text, fontFamily: f.bodyStrong }]}>{copy.manage}</Text>
              {ui.icon('open', c.text, 16)}
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <Text style={[styles.small, { color: c.muted, fontFamily: f.body }]}>{copy.terms}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  title: { fontSize: 28, lineHeight: 34 },
  letter: { gap: 10 },
  lead: { fontSize: 16, lineHeight: 24 },
  signature: { fontSize: 18, lineHeight: 24 },
  section: { fontSize: 17, lineHeight: 22, marginTop: 8 },
  card: { borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16 },
  receiptHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  receiptRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  rule: { borderTopWidth: StyleSheet.hairlineWidth },
  value: { flex: 1, textAlign: 'right' },
  extras: { gap: 16 },
  extra: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  tick: { width: 24, paddingTop: 1, alignItems: 'center' },
  extraText: { gap: 2 },
  preview: { marginTop: 8 },
  flex: { flex: 1 },
  strong: { fontSize: 16, lineHeight: 21 },
  body: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, lineHeight: 18 },
  gap: { gap: 12 },
  spinner: { marginVertical: 20 },
  plans: { borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: 16 },
  option: { minHeight: 72, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 14 },
  planLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8 },
  planName: { fontSize: 17, lineHeight: 23 },
  tag: { alignSelf: 'flex-start', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1, marginBottom: 6 },
  tagText: { fontSize: 12, lineHeight: 16 },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  primary: { minHeight: 54, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  ghost: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, paddingHorizontal: 16 },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 },
  link: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6 },
  underline: { textDecorationLine: 'underline' },
});
