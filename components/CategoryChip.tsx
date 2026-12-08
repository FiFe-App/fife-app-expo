import { Spacing } from "@/constants/spacing";
import { StyleProp, TextStyle, View, ViewStyle } from "react-native";
import { Icon } from "react-native-paper";
import { ThemedText } from "./ThemedText";
import { ThemedView } from "./ThemedView";
import { BorderRadius } from "@/constants/borderRadius";
import { useAppTheme } from "@/assets/theme";

interface CategoryChipProps {
  children: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  /** A MaterialCommunityIcons name drawn before the text. */
  icon?: string;
  iconColor?: string;
}

const CategoryChip = ({ children, style, textStyle, icon, iconColor }: CategoryChipProps) => {
  const theme = useAppTheme();
  return (
    <ThemedView
      type="card"
      style={[{ padding: Spacing.xs, margin: Spacing.none, borderRadius: BorderRadius.md }, style]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: Spacing.xs }}>
        {!!icon && <Icon source={icon} size={14} color={iconColor ?? theme.colors.onSurface} />}
        <ThemedText variant="labelMedium" style={textStyle}>{children}</ThemedText>
      </View>
    </ThemedView>
  );
};

export default CategoryChip;
