import { useCallback, useEffect, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { ActivityIndicator, HelperText, Text, TextInput } from "react-native-paper";

import { useAppTheme } from "@/assets/theme";
import { Button } from "@/components/Button";
import { Spacing } from "@/constants/spacing";
import { supabase } from "@/lib/supabase/supabase";

type LandingComment = { id: string; author: string; text: string; created_at: string };

const PAGE = 18;

/** One page of visible comments, newest first; null if it could not be read. */
async function fetchPage(offset: number): Promise<LandingComment[] | null> {
  const { data, error } = await supabase
    .from("landing_comments")
    .select("id, author, text, created_at")
    .order("created_at", { ascending: false })
    .range(offset, offset + PAGE - 1);
  return error ? null : data;
}
const MAX_AUTHOR = 40;
const MAX_TEXT = 1000;

/**
 * The landing page's guestbook: anyone can leave a name and a few lines.
 * Reads public.landing_comments and posts through post_landing_comment(),
 * which checks the input and keeps a cooldown (see the migration).
 */
export function LandingComments() {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const columns = width > 900 ? 3 : width > 600 ? 2 : 1;
  const wide = width > 700;
  const align = wide ? "left" : "center";

  const [comments, setComments] = useState<LandingComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // Whether the first page ever arrived; until then a retry starts from the top.
  const [loaded, setLoaded] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [author, setAuthor] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const apply = useCallback((offset: number, data: LandingComment[] | null) => {
    setLoading(false);
    setFailed(!data);
    if (!data) return;
    setLoaded(true);
    setComments((old) => (offset === 0 ? data : [...old, ...data]));
    setHasMore(data.length === PAGE);
  }, []);

  const loadMore = () => {
    const offset = loaded ? comments.length : 0;
    setLoading(true);
    fetchPage(offset).then((data) => apply(offset, data));
  };

  useEffect(() => {
    let alive = true;
    fetchPage(0).then((data) => alive && apply(0, data));
    return () => {
      alive = false;
    };
  }, [apply]);

  const canSend = author.trim().length > 0 && text.trim().length > 0 && !sending;

  const send = async () => {
    if (!canSend) return;
    setSending(true);
    setError(null);
    const { data, error: sendError } = await supabase.rpc("post_landing_comment", {
      p_author: author.trim(),
      p_text: text.trim(),
    });
    setSending(false);
    if (sendError || !data?.length) {
      setError(sendError?.message || "Nem sikerült elküldeni, próbáld újra.");
      return;
    }
    setComments((old) => [data[0], ...old]);
    setText("");
    setSent(true);
  };

  const inputStyle = { backgroundColor: theme.colors.background, fontSize: 15 };
  const outline = { borderRadius: 999 };

  return (
    <View style={{ gap: Spacing.lg }}>
      <View style={{ gap: 2 }}>
        <Text variant="headlineSmall" style={{ fontWeight: "700", textAlign: align }}>
          Fifék így nyilatkoztak...
        </Text>
      </View>


      {comments.length > 0 ? (
        // Round-robin into columns, so notes of different heights pack neatly.
        <View style={{ flexDirection: "row", flexWrap:"wrap", gap: Spacing.sm }}>
          {Array.from({ length: columns }, (_, col) => (
            <View key={col} style={{ flex: 1, gap: Spacing.sm }}>
              {comments
                .filter((_, i) => i % columns === col)
                .map((c) => (
                  <View
                    key={c.id}
                    style={{
                      gap: 2,
                      paddingVertical: Spacing.sm,
                      paddingHorizontal: Spacing.md,
                      borderRadius: 16,
                      backgroundColor: theme.colors.surfaceVariant
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "baseline", gap: Spacing.sm }}>
                      <Text variant="labelLarge" style={{ fontWeight: "700", flexShrink: 1 }} numberOfLines={1}>
                        {c.author}
                      </Text>
                      <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        {new Date(c.created_at).toLocaleDateString("hu-HU")}
                      </Text>
                    </View>
                    <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                      {c.text}
                    </Text>
                  </View>
                ))}
            </View>
          ))}
        </View>
      ) : (
        !loading && !failed && (
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: align }}>
            Még nem érkezett üzenet. Legyél te az első!
          </Text>
        )
      )}

      {loading ? (
        <ActivityIndicator size="small" />
      ) : failed ? (
        <View style={{ alignItems: wide ? "flex-start" : "center", gap: Spacing.sm }}>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: align }}>
            Nem sikerült betölteni az üzeneteket.
          </Text>
          <Button mode="outlined" compact onPress={loadMore} style={{ borderRadius: 999 }}>
            Újra
          </Button>
        </View>
      ) : (
        hasMore && (
          <Button mode="text" compact onPress={loadMore} style={{ alignSelf: "center" }}>
            Továbbiak
          </Button>
        )
      )}

        <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: align }}>
          Hagyd itt a gondolataid!
        </Text>
      <View style={{ gap: 2 }}>
        <View
          style={{
            flexDirection: wide ? "row" : "column",
            alignItems: wide ? "center" : "stretch",
            gap: Spacing.sm,
          }}
        >
          <TextInput
            mode="outlined"
            dense
            placeholder="Neved"
            value={author}
            onChangeText={(v) => {
              setAuthor(v);
              setError(null);
            }}
            maxLength={MAX_AUTHOR}
            autoComplete="name"
            outlineStyle={outline}
            style={[inputStyle, wide && { width: 180 }]}
          />
          <TextInput
            mode="outlined"
            dense
            placeholder="Üzeneted"
            value={text}
            onChangeText={(v) => {
              setText(v);
              setError(null);
              setSent(false);
            }}
            onSubmitEditing={send}
            maxLength={MAX_TEXT}
            outlineStyle={outline}
            style={[inputStyle, wide && { flex: 1 }]}
          />
          <Button
            mode="contained"
            icon="send"
            onPress={send}
            loading={sending}
            disabled={!canSend}
            compact
            style={{ borderRadius: 999, alignSelf: "center" }}
          >
            Küldés
          </Button>
        </View>
        <HelperText
          type={error ? "error" : "info"}
          visible={!!error || sent}
          style={{ paddingHorizontal: Spacing.md }}
        >
          {error ?? "Köszönjük az üzeneted!"}
        </HelperText>
      </View>
    </View>
  );
}
