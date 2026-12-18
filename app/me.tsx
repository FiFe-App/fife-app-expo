import { ThemedView } from "@/components/ThemedView";
import Stitch from "@/components/Stitch";
import Mantra from "@/components/Mantra";
import EmotionCheckCard from "@/components/EmotionCheckCard";
import NotificationPrompts from "@/components/notifications/NotificationPrompts";
import ToDoList from "@/components/ToDoList";
import { Spacing } from "@/constants/spacing";
import { BorderRadius } from "@/constants/borderRadius";
import { RootState } from "@/redux/store";
import { ScrollView, View } from "react-native";
import { Icon, Surface, TouchableRipple } from "react-native-paper";
import { useDispatch, useSelector } from "react-redux";
import { ThemedText } from "@/components/ThemedText";
import { emotionAvailable } from "@/constants/emotionTiming";
import { clearOptions, setInAppMessageVisible, setOptions } from "@/redux/reducers/infoReducer";
import { Link, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { useKeyboardScrollIntoView } from "@/hooks/useKeyboardScrollIntoView";
import { useAppTheme } from "@/assets/theme";
import { MODE_SWITCH_CLEARANCE } from "@/constants/layout";

/** Until the newest in_app_messages row has loaded, or when it sets none. */
const DEFAULT_OPEN_ICON = "help-circle-outline";

export default function MeScreen() {
  const { uid } = useSelector((state: RootState) => state.user);
  const savedCount = useSelector((state: RootState) => state.user.savedBuzinesses?.length ?? 0);
  const dispatch = useDispatch();
  const theme = useAppTheme();
  const { scrollRef, keyboardHeight, handleScroll, registerFocusedInput } = useKeyboardScrollIntoView();
  const openIcon = useSelector((state: RootState) => state.info.inAppMessageOpenIcon) ?? DEFAULT_OPEN_ICON;

  useFocusEffect(
    useCallback(() => {
      dispatch(
        setOptions([
          {
            icon: openIcon,
            onPress: () => dispatch(setInAppMessageVisible(true)),
            title: "Visszajelzés",
          },
        ]),
      );
      return () => {
        dispatch(clearOptions());
      };
    }, [dispatch]),
  );

  if (!uid) return null;
  return (
    <ThemedView style={{ flex: 1 }} type="default">
      <ScrollView
        ref={scrollRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingTop: Spacing.md, paddingBottom: keyboardHeight + MODE_SWITCH_CLEARANCE }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Mantra />
        <View style={{ gap: Spacing.sm }}>
          <NotificationPrompts />
          {emotionAvailable && <EmotionCheckCard onNoteFocus={registerFocusedInput} />}
          <ToDoList onInputFocus={registerFocusedInput} />
          {/* A Mi page, linked from home because people keep coming back to it. */}
          <Link asChild href="/user/saved-buzinesses">
            <TouchableRipple accessibilityRole="link" style={{ borderRadius: BorderRadius.lg }}>
              <Surface
                elevation={1}
                style={{
                  borderRadius: BorderRadius.lg,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: Spacing.md,
                  paddingVertical: Spacing.md,
                  paddingHorizontal: Spacing.lg,
                }}
              >
                <Icon source="archive-outline" size={24} color={theme.colors.tertiary} />
                <ThemedText style={{ flex: 1 }} type="defaultSemiBold">Elmentett bizniszek</ThemedText>
                <ThemedText
                  accessibilityLabel={`${savedCount} elmentett biznisz`}
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  {savedCount} db
                </ThemedText>
                <Icon source="chevron-right" size={20} color={theme.colors.outline} />
                <Stitch />
              </Surface>
            </TouchableRipple>
          </Link>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

