import { BuzinessList } from "@/components/buziness/BuzinessList";
import { BuzinessMap } from "@/components/buziness/BuzinessMap";
import { RootState } from "@/redux/store";
import { View } from "react-native";
import { Text } from "react-native-paper";
import { useAppTheme } from "@/assets/theme";
import { Spacing } from "@/constants/spacing";
import CategoryGrid from "@/components/buziness/CategoryGrid";
import { useSelector } from "react-redux";
import NewRequestButton from "./NewRequestButton";
import ViewSwitch from "./ViewSwitch";

interface BuzinessResultsProps {
  /** From useBuzinessSearch(), which the search screen runs. */
  canLoadMore: boolean;
  loadNext: () => void;
  error: string | null;
  /** Re-runs the search on screen (the map view reloads with every pin). */
  reload: () => void;
  /** What is in the search box right now, carried into the "Új kérés" buttons. */
  typed: string;
  /** Offer the category tiles above the list: the default search, no category picked yet. */
  showCategories?: boolean;
  onCategoryPick?: (category: string) => void;
}

/**
 * The bizniszek of the search screen: the list (or the map), with the "Új kérés" button above
 * the list (not under it). What is listed is whatever useBuzinessSearch last searched for.
 */
export const BuzinessResults = ({
  canLoadMore,
  loadNext,
  error,
  reload,
  typed,
  showCategories,
  onCategoryPick,
}: BuzinessResultsProps) => {
  const view = useSelector((state: RootState) => state.search.view);
  const theme = useAppTheme();

  return (
    <View style={{ flex: 1 }}>
      {view === "map" ? (
        <BuzinessMap load={reload} viewSwitch={<ViewSwitch inMap />} />
      ) : (
        <BuzinessList
          load={loadNext}
          canLoadMore={canLoadMore}
          error={error}
          header={
            <View>
              <NewRequestButton text={typed} testID="search-new-request-top" />
              {showCategories && onCategoryPick && (
                <View testID="search-category-grid" style={{ paddingTop: Spacing.md, gap: Spacing.xs }}>
                  <Text variant="labelLarge" style={{ color: theme.colors.secondary, paddingHorizontal: Spacing.xs }}>
                    Böngéssz kategóriák szerint
                  </Text>
                  <CategoryGrid onChange={onCategoryPick} />
                </View>
              )}
            </View>
          }
        />
      )}
    </View>
  );
};

export default BuzinessResults;
