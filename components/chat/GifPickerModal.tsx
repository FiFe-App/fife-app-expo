import { KeyboardAwareModal } from "@/components/KeyboardAwareModal";
import { BorderRadius } from "@/constants/borderRadius";
import { Spacing } from "@/constants/spacing";
import { fetchGifs, GifResult, isGifSearchAvailable } from "@/lib/chat/giphy";
import { Image } from "expo-image";
import React, { useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import {
  ActivityIndicator,
  IconButton,
  Portal,
  Searchbar,
  Surface,
  Text,
  useTheme,
} from "react-native-paper";

const COLUMNS = 3;
const SEARCH_DEBOUNCE_MS = 350;

interface GifPickerModalProps {
  visible: boolean;
  onDismiss: () => void;
  onPick: (gif: GifResult) => void;
}

/** Trending GIFs, or GIPHY search results while something is typed. */
export function GifPickerModal({ visible, onDismiss, onPick }: GifPickerModalProps) {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const [query, setQuery] = useState("");
  const [gifs, setGifs] = useState<GifResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const panelWidth = Math.min(width - Spacing.lg * 2, 520);
  const tile = (panelWidth - Spacing.md * 2 - Spacing.xs * (COLUMNS - 1)) / COLUMNS;

  const load = async (q: string, offset: number) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(false);
    try {
      const page = await fetchGifs(q, offset, controller.signal);
      if (controller.signal.aborted) return;
      setGifs((prev) => {
        if (offset === 0) return page.gifs;
        const ids = new Set(prev.map((g) => g.id));
        return [...prev, ...page.gifs.filter((g) => !ids.has(g.id))];
      });
      setHasMore(page.hasMore);
    } catch (e) {
      if (controller.signal.aborted) return;
      console.log("gif search error", e);
      setError(true);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    if (!visible) return;
    const timeout = setTimeout(() => load(query, 0), query ? SEARCH_DEBOUNCE_MS : 0);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, visible]);

  const close = () => {
    abortRef.current?.abort();
    setQuery("");
    onDismiss();
  };

  return (
    <Portal>
      <KeyboardAwareModal
        visible={visible}
        onDismiss={close}
        contentContainerStyle={{ alignSelf: "center" }}
      >
        <Surface
          style={[styles.panel, { width: panelWidth, height: height * 0.7 }]}
          elevation={2}
        >
          <View style={styles.header}>
            <Searchbar
              placeholder="GIF keresése"
              value={query}
              onChangeText={setQuery}
              style={styles.search}
              autoFocus={false}
            />
            <IconButton icon="close" onPress={close} accessibilityLabel="Bezárás" />
          </View>
          <FlatList
            data={gifs}
            numColumns={COLUMNS}
            keyExtractor={(item) => item.id}
            columnWrapperStyle={{ gap: Spacing.xs }}
            contentContainerStyle={{ gap: Spacing.xs, paddingBottom: Spacing.md }}
            keyboardShouldPersistTaps="handled"
            onEndReached={() => {
              if (!loading && hasMore) load(query, gifs.length);
            }}
            onEndReachedThreshold={0.5}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  setQuery("");
                  onPick(item);
                }}
                accessibilityRole="button"
                accessibilityLabel={item.title || "GIF"}
              >
                <Image
                  source={item.previewUrl}
                  style={[
                    styles.tile,
                    { width: tile, height: tile, backgroundColor: theme.colors.surfaceVariant },
                  ]}
                  contentFit="cover"
                  autoplay
                />
              </Pressable>
            )}
            ListEmptyComponent={
              loading ? null : (
                <Text style={styles.empty}>
                  {!isGifSearchAvailable()
                    ? "A GIF-keresés még nincs beállítva ebben az appváltozatban."
                    : error
                      ? "Nem sikerült betölteni a GIF-eket."
                      : "Nincs találat."}
                </Text>
              )
            }
            ListFooterComponent={loading ? <ActivityIndicator style={styles.loader} /> : null}
          />
          <Text variant="labelSmall" style={[styles.attribution, { color: theme.colors.onSurfaceVariant }]}>
            Powered by GIPHY
          </Text>
        </Surface>
      </KeyboardAwareModal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  search: {
    flex: 1,
  },
  tile: {
    borderRadius: BorderRadius.sm,
  },
  empty: {
    textAlign: "center",
    marginTop: Spacing.lg,
  },
  loader: {
    marginVertical: Spacing.md,
  },
  attribution: {
    textAlign: "center",
    paddingVertical: Spacing.xs,
  },
});
