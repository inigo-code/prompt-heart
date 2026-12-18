import Ionicons from "@expo/vector-icons/Ionicons";
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/AppText";
import { PremiumBadge } from "@/components/Premium";
import { openPremium, useExtraAccess } from "@/components/PremiumGate";
import { useToast } from "@/components/Toast";
import { formatStamp, previewText } from "@/lib/format";
import { font, useTheme } from "@/lib/theme";
import { useHistory } from "@/store/HistoryProvider";
import type { Version } from "@/store/HistoryProvider";
import { usePromptStore } from "@/store/PromptStore";

/** Earlier versions of one prompt: tap to preview, then copy or restore. */
export default function HistoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { getPrompt } = usePromptStore();
  const history = useHistory();
  const prompt = getPrompt(id);
  const versions = history.versionsFor(id);
  const [open, setOpen] = useState<number | null>(versions[0]?.at ?? null);
  const access = useExtraAccess();
  const compare = (v: Version) =>
    access === "open"
      ? router.push({
          pathname: "/compare/[id]",
          params: { id, from: String(v.at), to: "now" },
        })
      : openPremium();

  const restore = (v: Version) => {
    history.restore(id, v);
    toast(`Restored the version from ${formatStamp(v.at)}`);
    if (router.canGoBack()) router.back();
  };

  return (
    <FlatList
      style={{ backgroundColor: theme.bg }}
      contentContainerStyle={[
        styles.list,
        { paddingBottom: insets.bottom + 24 },
      ]}
      data={versions}
      keyExtractor={(v) => String(v.at)}
      ListHeaderComponent={
        <View style={styles.current}>
          <Text style={[styles.label, { color: theme.accentInk }]}>
            Current version
          </Text>
          <Text style={[styles.title, { color: theme.text }]}>
            {prompt?.title || "Untitled"}
          </Text>
          <Text style={[styles.meta, { color: theme.textMuted }]}>
            {versions.length
              ? `${versions.length} earlier version${versions.length === 1 ? "" : "s"} saved on this device`
              : "No earlier versions yet"}
          </Text>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons name="time-outline" size={36} color={theme.textMuted} />
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            A version is saved each time you start editing this prompt, so you
            can always go back.
          </Text>
        </View>
      }
      renderItem={({ item }) => {
        const expanded = open === item.at;
        return (
          // The card's text is the button that opens it; its own buttons sit beside it, not inside it.
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.card,
                borderColor: expanded ? theme.accentInk : theme.border,
              },
            ]}
          >
            <Pressable
              onPress={() => setOpen(expanded ? null : item.at)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityHint={
                expanded ? "Hides this version" : "Shows this version"
              }
              style={styles.head}
            >
              <View style={styles.row}>
                <Text
                  style={[styles.time, { color: theme.text }]}
                  numberOfLines={1}
                >
                  {item.name ? (
                    <>
                      <Ionicons
                        name="bookmark"
                        size={13}
                        color={theme.accentInk}
                      />{" "}
                      {item.name}
                      <Text
                        style={{ color: theme.textMuted, fontWeight: "600" }}
                      >{`  ${formatStamp(item.at)}`}</Text>
                    </>
                  ) : (
                    formatStamp(item.at)
                  )}
                </Text>
                <Ionicons
                  name={expanded ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={theme.textMuted}
                />
              </View>
              <Text style={[styles.title, { color: theme.text }]}>
                {item.title || "Untitled"}
              </Text>
              <Text
                style={[styles.body, { color: theme.textMuted }]}
                numberOfLines={expanded ? undefined : 2}
              >
                {expanded ? item.body : previewText(item.body)}
              </Text>
            </Pressable>
            {expanded && access !== "hidden" && (
              <Pressable
                onPress={() => compare(item)}
                accessibilityRole="button"
                accessibilityLabel={
                  access === "locked"
                    ? "Compare with now. Premium"
                    : "Compare with now"
                }
                style={({ pressed }) => [
                  styles.compare,
                  { borderColor: `${theme.textMuted}66` },
                  pressed && { backgroundColor: theme.chip },
                ]}
              >
                <Ionicons
                  name="git-compare-outline"
                  size={16}
                  color={theme.text}
                />
                <Text style={[styles.btnText, { color: theme.text }]}>
                  Compare with now
                </Text>
                {access === "locked" && <PremiumBadge theme={theme} />}
              </Pressable>
            )}
            {expanded && (
              <View style={styles.actions}>
                <Pressable
                  onPress={async () => {
                    try {
                      await Clipboard.setStringAsync(item.body);
                      toast("Copied this version");
                    } catch {
                      toast("Couldn't copy that. Try again.");
                    }
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.btn,
                    {
                      backgroundColor: theme.chip,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <Ionicons name="copy-outline" size={16} color={theme.text} />
                  <Text style={[styles.btnText, { color: theme.text }]}>
                    Copy
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => restore(item)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.btn,
                    styles.primary,
                    {
                      backgroundColor: theme.primary,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <Ionicons
                    name="arrow-undo-outline"
                    size={16}
                    color={theme.primaryText}
                  />
                  <Text style={[styles.btnText, { color: theme.primaryText }]}>
                    Restore this version
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  current: { paddingHorizontal: 4, paddingBottom: 8, gap: 2 },
  label: { fontSize: font.footnote, fontWeight: "700" },
  meta: { fontSize: font.footnote },
  card: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 6,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  time: { flex: 1, fontSize: font.footnote, fontWeight: "700" },
  title: { fontSize: font.body, fontWeight: "700" },
  body: { fontSize: font.body, lineHeight: 22 },
  actions: { flexDirection: "row", gap: 8, marginTop: 6 },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 22,
  },
  primary: { flex: 1, justifyContent: "center" },
  btnText: { fontSize: font.body, fontWeight: "700" },
  head: { gap: 6 },
  compare: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    alignSelf: "flex-start",
    marginTop: 6,
  },
  empty: {
    alignItems: "center",
    gap: 10,
    paddingTop: 50,
    paddingHorizontal: 24,
  },
  emptyText: { fontSize: font.body, textAlign: "center", lineHeight: 22 },
});
