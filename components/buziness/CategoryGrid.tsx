import { useAppTheme } from "@/assets/theme";
import { BorderRadius } from "@/constants/borderRadius";
import { CATEGORIES, CategorySlug } from "@/constants/categories";
import { Spacing } from "@/constants/spacing";
import { Pressable, View } from "react-native";
import { Icon, Text } from "react-native-paper";

interface CategoryGridProps {
  value?: string | null;
  onChange: (slug: CategorySlug) => void;
}

/**
 * Every category as an icon tile, four to a row. The editor uses it to pick the
 * biznisz's category; the search screen to browse by category.
 */
export const CategoryGrid = ({ value, onChange }: CategoryGridProps) => {
  const theme = useAppTheme();

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
      {CATEGORIES.map((c) => {
        const selected = value === c.slug;
        return (
          <View key={c.slug} style={{ width: "25%", padding: Spacing.xs }}>
            <Pressable
              testID={`category-${c.slug}`}
              onPress={() => onChange(c.slug)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={c.name}
              style={({ pressed }) => ({
                alignItems: "center",
                gap: Spacing.xs,
                paddingVertical: Spacing.sm,
                paddingHorizontal: Spacing.xs,
                borderRadius: BorderRadius.md,
                borderWidth: 1,
                borderColor: selected ? theme.colors.primary : "transparent",
                backgroundColor: selected
                  ? theme.colors.secondaryContainer
                  : pressed
                    ? theme.colors.surfaceVariant
                    : "transparent",
              })}
            >
              <Icon
                source={c.defaultIcon}
                size={28}
                color={selected ? theme.colors.onSecondaryContainer : theme.colors.primary}
              />
              <Text
                variant="labelSmall"
                numberOfLines={2}
                style={{
                  textAlign: "center",
                  color: selected ? theme.colors.onSecondaryContainer : theme.colors.onSurface,
                }}
              >
                {c.name}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
};

export default CategoryGrid;
