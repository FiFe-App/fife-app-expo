import React, { useCallback, useMemo, useRef } from "react";
import { View, StyleSheet, FlatList } from "react-native";
import { Spacing } from "@/constants/spacing";
import { Divider, ActivityIndicator, Text } from "react-native-paper";
import { ThemedText } from "../ThemedText";
import BuzinessItem from "./BuzinessItem";
import { RootState } from "@/redux/store";
import { useDispatch, useSelector } from "react-redux";
import {
  loadBuzinesses,
} from "@/redux/reducers/buzinessReducer";
import { useMyLocation } from "@/hooks/useMyLocation";
import Measure from "../tutorial/Measure";
import { ThemedView } from "../ThemedView";
import { MODE_SWITCH_CLEARANCE } from "@/constants/layout";

interface BuzinessListProps {
  load: () => void;
  canLoadMore: boolean;
  error: string | null;
  /** Above the first row, e.g. the "new request" button. */
  header?: React.ReactElement;
  /** Under the last row (and under the loading / error line). */
  footer?: React.ReactNode;
}

export const BuzinessList: React.FC<BuzinessListProps> = ({
  load,
  canLoadMore,
  error,
  header,
  footer,
}) => {
  const dispatch = useDispatch();

  const buzinesses = useSelector((state: RootState) => state.buziness.buzinesses);
  const loading = useSelector((state: RootState) => state.buziness.searchParams?.loading ?? false);
  const searchCircle = useSelector((state: RootState) => state.buziness.searchParams?.searchCircle);
  const { myLocation } = useMyLocation();
  const loadNext = useCallback(() => {
    dispatch(
      loadBuzinesses([
        {
          id: -1,
          title: "",
          description: "",
          author: "",
          recommendations: 0,
          radius: 0,
          location: "",
          relevance: 0,
          buzinessRecommendations: [],
        },
      ]),
    );
    load();
  }, [dispatch, load]);

  const buzinessesRef = useRef(buzinesses);
  buzinessesRef.current = buzinesses;

  const renderItem = useCallback(
    ({ item: buzinessItem, index: ind }: { item: (typeof buzinesses)[0]; index: number }) =>
      (<>
      {buzinessItem.relevance > 0.6 && ind + 1 < buzinessesRef.current.length && buzinessesRef.current[ind + 1]?.relevance <= 0.6 && <View><Text>További találatok</Text></View>}  
      
      {buzinessItem.id === -1 ? (
        <Divider style={{ marginVertical: Spacing.lg }} />
      ) : (
        <Measure name={ind === 0 ? "first-biznisz" : null}>
          <View>
            <BuzinessItem data={buzinessItem} />
          </View>
        </Measure>
      )}</>),
    [],
  );

  const onEndReached = useCallback(() => {
    if (canLoadMore && !loading) loadNext();
  }, [canLoadMore, loading, loadNext]);

  const listFooter = useMemo(
    () => (
      <View style={styles.footer}>
        {error ? (
          <ThemedView type="error">
            <ThemedText type="error" style={{ textAlign: "center" }}>
              {error}
            </ThemedText>
          </ThemedView>
        ) : loading ? (
          <ActivityIndicator />
        ) : !buzinesses.length ? (
          <ThemedText style={{ alignSelf: "center" }}>
            Nem található több biznisz
          </ThemedText>
        ) : null}
        {footer}
      </View>
    ),
    [error, loading, buzinesses.length, footer],
  );

  const listEmpty = useMemo(
    () =>
      !loading && !searchCircle && !myLocation ? (
        <ThemedText style={{ alignSelf: "center" }}>
          Válassz környéket a kereséshez
        </ThemedText>
      ) : null,
    [loading, searchCircle, myLocation],
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={buzinesses}
        keyExtractor={(item, index) =>
          item.id === -1 ? `${item.id}-divider-${index}` : String(item.id)
        }
        contentContainerStyle={styles.listContent}
        renderItem={renderItem}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.3}
        ListEmptyComponent={listEmpty}
        ListHeaderComponent={header}
        ListFooterComponent={listFooter}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    gap: Spacing.sm,
    marginVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingBottom: MODE_SWITCH_CLEARANCE,
  },
  footer: {
    padding: Spacing.lg,
  },
});
