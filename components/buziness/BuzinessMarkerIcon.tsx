import { useAppTheme } from "@/assets/theme";
import NewMarkerIcon from "@/assets/images/newMarkerIcon";
import { getCategory } from "@/constants/categories";
import { Pressable } from "react-native";
import { Icon } from "react-native-paper";

interface BuzinessMarkerIconProps {
  buziness: { icon?: string | null; category?: string | null };
  selected?: boolean;
  onPress?: () => void;
}

/**
 * A biznisz on the map: its icon in a round badge, or the plain dot when it has
 * neither an icon nor a category (older listings).
 */
export const BuzinessMarkerIcon = ({ buziness, selected, onPress }: BuzinessMarkerIconProps) => {
  const theme = useAppTheme();
  const icon = buziness.icon || getCategory(buziness.category)?.defaultIcon;
  if (!icon) return <NewMarkerIcon onPress={onPress} />;

  const size = selected ? 36 : 28;
  return (
    <Pressable
      testID="buziness-marker-icon"
      onPress={onPress}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: selected ? theme.colors.primary : theme.colors.secondaryContainer,
        borderWidth: 2,
        borderColor: theme.colors.surface,
      }}
    >
      <Icon
        source={icon}
        size={selected ? 20 : 16}
        color={selected ? theme.colors.onPrimary : theme.colors.onSecondaryContainer}
      />
    </Pressable>
  );
};

export default BuzinessMarkerIcon;
