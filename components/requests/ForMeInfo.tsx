import { useAppTheme } from "@/assets/theme";
import { Spacing } from "@/constants/spacing";
import { useHasBuziness } from "@/hooks/useHasBuziness";
import { searchHref } from "@/lib/search/href";
import { openRequestComposer } from "@/redux/reducers/requestsReducer";
import { RootState } from "@/redux/store";
import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { Icon } from "react-native-paper";
import { useDispatch, useSelector } from "react-redux";
import { Button } from "../Button";
import { ThemedText } from "../ThemedText";

const INTERESTS_HREF = "/user/edit?tab=adatok";

/** What the "Neked" slice is made of, in one line: the user should know why they see these. */
export const FOR_ME_HINT = "Az érdeklődési köreid és a bizniszeid alapján válogatjuk.";

/**
 * The line under "Kérések neked" telling the user the list is picked by their interests and
 * bizniszek. A tap opens the profile editor, where the interests are.
 */
export const ForMeHint = () => {
  const theme = useAppTheme();
  return (
    <Pressable
      testID="requests-for-me-hint"
      accessibilityRole="link"
      onPress={() => router.push(INTERESTS_HREF)}
      style={{ flexDirection: "row", alignItems: "center", gap: Spacing.xs }}
    >
      <Icon size={14} color={theme.colors.onSurfaceVariant} source="information-outline" />
      <ThemedText variant="labelSmall" style={{ flex: 1, color: theme.colors.onSurfaceVariant }}>
        {FOR_ME_HINT}
      </ThemedText>
    </Pressable>
  );
};

/**
 * The empty "Neked" slice. With neither interests nor a biznisz there is nothing to match the
 * requests against, so it asks for one of them; otherwise it says nothing fits right now and
 * offers every request or asking for something.
 */
export const ForMeEmpty = () => {
  const theme = useAppTheme();
  const dispatch = useDispatch();
  const interests = useSelector((state: RootState) => state.user.interests) ?? [];
  const { hasBuziness, loading } = useHasBuziness();

  // Don't flash the "nothing to match" copy at someone with a dozen bizniszek.
  if (loading && interests.length === 0) return null;

  const nothingToMatch = interests.length === 0 && !hasBuziness;

  return (
    <View testID="requests-for-me-empty" style={{ alignItems: "center", gap: Spacing.sm, paddingVertical: Spacing.md }}>
      <View style={{height:40}}/>
      {nothingToMatch ? (
        <>
          <ThemedText type="bold" style={{ textAlign: "center" }}>
            Nem tudjuk, mi illik hozzád.
          </ThemedText>
          <ThemedText style={{ textAlign: "center", color: theme.colors.onSurfaceVariant }}>
            Add meg, mi érdekel, vagy mutasd meg a bizniszedet, és ide gyűjtjük a hozzád illő
            kéréseket.
          </ThemedText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: Spacing.sm }}>
            <Button mode="contained-tonal" icon="heart-outline" onPress={() => router.push(INTERESTS_HREF)}>
              Érdeklődési körök
            </Button>
            <Button mode="contained-tonal" icon="store-plus-outline" onPress={() => router.push("/biznisz/new")}>
              Új biznisz
            </Button>
          </View>
        </>
      ) : (
        <>
          <ThemedText type="bold" style={{ textAlign: "center" }}>
            Most nincs hozzád illő kérés a környékeden.
          </ThemedText>
          <ThemedText style={{ textAlign: "center", color: theme.colors.onSurfaceVariant }}>
            Bővítsd az érdeklődési köreidet, nézd meg az összes kérést, vagy kérj te valamit.
          </ThemedText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: Spacing.sm }}>
            <Button mode="contained-tonal" onPress={() => router.push(searchHref("kerelem", { scope: "all" }))}>
              Összes kérés
            </Button>
            <Button mode="contained-tonal" onPress={() => dispatch(openRequestComposer())}>
              Kérj te valamit
            </Button>
          </View>
        </>
      )}
    </View>
  );
};
