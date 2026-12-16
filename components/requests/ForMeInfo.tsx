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

/** How the "Neked" slice is ordered, in one line: the user should know why these come first. */
export const FOR_ME_HINT =
  "Az érdeklődési köreidhez és a megadott bizniszeidhez illő kérések előre kerülnek.";

/** The same line for someone with nothing to order by: it asks for interests instead. */
export const FOR_ME_HINT_NOTHING_TO_MATCH =
  "Add meg, mi érdekel, és a hozzád illő kérések kerülnek előre.";

/**
 * The line under "Kérések neked" telling the user the requests that fit their interests and
 * bizniszek come first. A tap opens the profile editor, where the interests are.
 */
export const ForMeHint = () => {
  const theme = useAppTheme();
  const interests = useSelector((state: RootState) => state.user.interests) ?? [];
  const { hasBuziness, loading } = useHasBuziness();
  const nothingToMatch = !loading && interests.length === 0 && !hasBuziness;

  return (
    <Pressable
      testID="requests-for-me-hint"
      accessibilityRole="link"
      onPress={() => router.push(INTERESTS_HREF)}
      style={{ flexDirection: "row", alignItems: "center", gap: Spacing.xs }}
    >
      <Icon size={14} color={theme.colors.onSurfaceVariant} source="information-outline" />
      <ThemedText variant="labelSmall" style={{ flex: 1, color: theme.colors.onSurfaceVariant }}>
        {nothingToMatch ? FOR_ME_HINT_NOTHING_TO_MATCH : FOR_ME_HINT}
      </ThemedText>
    </Pressable>
  );
};

/**
 * The empty "Neked" slice: the list is only ordered, not filtered, so empty means there is no
 * open request around the user at all. It offers every request or asking for something.
 */
export const ForMeEmpty = () => {
  const theme = useAppTheme();
  const dispatch = useDispatch();

  return (
    <View testID="requests-for-me-empty" style={{ alignItems: "center", gap: Spacing.sm, paddingVertical: Spacing.md }}>
      <View style={{height:40}}/>
      <ThemedText type="bold" style={{ textAlign: "center" }}>
        Most nincs kérés a környékeden.
      </ThemedText>
      <ThemedText style={{ textAlign: "center", color: theme.colors.onSurfaceVariant }}>
        Nézd meg az összes kérést, vagy kérj te valamit.
      </ThemedText>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: Spacing.sm }}>
        <Button mode="contained-tonal" onPress={() => router.push(searchHref("kerelem", { scope: "all" }))}>
          Összes kérés
        </Button>
        <Button mode="contained-tonal" onPress={() => dispatch(openRequestComposer())}>
          Kérj te valamit
        </Button>
      </View>
    </View>
  );
};
