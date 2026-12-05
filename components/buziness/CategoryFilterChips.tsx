import { useAppTheme } from "@/assets/theme";
import { BorderRadius } from "@/constants/borderRadius";
import { CATEGORIES } from "@/constants/categories";
import { Spacing } from "@/constants/spacing";
import { ScrollView } from "react-native";
import { Chip } from "react-native-paper";

interface CategoryFilterChipsProps {
  value?: string | null;
  /** null: every category. */
  onChange: (slug: string | null) => void;
}

/**
 * One row of category chips above the bizniszek, scrolled sideways. Tapping the
 * selected one again lifts the filter, as does "Mind".
 */
export const CategoryFilterChips = ({ value, onChange }: CategoryFilterChipsProps) => {
  const theme = useAppTheme();
  const options = [{ slug: null, name: "Mind", defaultIcon: "view-grid-outline" }, ...CATEGORIES];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.xs }}
    >
      {options.map((c) => {
        const selected = (value ?? null) === c.slug;
        return (
          <Chip
            key={c.slug ?? "all"}
            testID={`category-filter-${c.slug ?? "all"}`}
            icon={c.defaultIcon}
            compact
            selected={selected}
            showSelectedCheck={false}
            mode="outlined"
            accessibilityState={{ selected }}
            onPress={() => onChange(selected || c.slug === null ? null : c.slug)}
            style={{
              borderRadius: BorderRadius.full,
              backgroundColor: selected ? theme.colors.secondaryContainer : theme.colors.elevation.level2,
            }}
            textStyle={{
              fontFamily: selected ? "RedHatText-Bold" : "RedHatText",
              color: selected ? theme.colors.onSecondaryContainer : theme.colors.onSurface,
            }}
          >
            {c.name}
          </Chip>
        );
      })}
    </ScrollView>
  );
};

export default CategoryFilterChips;
